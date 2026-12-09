import { PageContainer } from '@ant-design/pro-components';
import { useIntl, useLocation, useModel } from '@umijs/max';
import { Alert, Button, Spin, theme } from 'antd';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import createAccess from '@/access';
import { normalizeTargetId } from '@/features/web-client/core/profile';
import { LobbyView } from './components/LobbyView';
import {
  RemoteSessionPane,
  type RemoteSessionPaneHandle,
} from './components/RemoteSessionPane';
import { WorkspaceTabBar } from './components/WorkspaceTabBar';
import tokenStyles from './styles/tokens.less';
import workspaceStyles from './styles/workspace.less';
import { readPreferWebRtc, writePreferWebRtc } from './transport-display';
import {
  isSessionSummaryActive,
  MAX_CONCURRENT_TABS,
  type SessionMode,
  type SessionTab,
  type SessionTabSummary,
} from './types';
import { useRecentDevices } from './use-recent-devices';

export default function WebClientPage() {
  const intl = useIntl();
  const { token } = theme.useToken();
  const text = useCallback(
    (key: string, fallback: string, values?: Record<string, string | number>) =>
      intl.formatMessage(
        { id: `webClient.${key}`, defaultMessage: fallback },
        values,
      ),
    [intl],
  );

  const location = useLocation();
  const { configuration, loading, unavailable, forbidden, reload } =
    useModel('webClient');
  const { initialState } = useModel('@@initialState');
  const account = initialState?.currentUser?.guid;
  const access = createAccess(initialState);
  const canConnect = !!account && access.canWebClientConnect;
  const canViewCamera = Boolean(
    account &&
      configuration?.enabled &&
      configuration.cameraSupported &&
      access.canWebClientViewCamera,
  );

  const isDark =
    initialState?.settings?.navTheme === 'realDark' ||
    (typeof token.colorBgContainer === 'string' &&
      /^#(?:0|1|2)[0-9a-f]{5}$/i.test(token.colorBgContainer));

  const queryParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );

  const [id, setId] = useState(() => queryParams.get('id') || '');
  const [connectMode, setConnectMode] = useState<SessionMode>(() =>
    canViewCamera && queryParams.get('mode') === 'camera'
      ? 'camera'
      : 'desktop',
  );
  const [preferWebRtc, setPreferWebRtc] = useState<boolean>(() =>
    readPreferWebRtc(),
  );
  const [fullscreen, setFullscreen] = useState(false);

  const surface = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<RemoteSessionPaneHandle>(null);
  const paneRefs = useRef<Map<string, RemoteSessionPaneHandle>>(new Map());
  const primaryGeneration = useRef(0);
  const tabSeq = useRef(0);
  const prevSearchRef = useRef(location.search);
  const modeSyncedSearchRef = useRef<string | undefined>(
    canViewCamera ? location.search : undefined,
  );
  const prevAccountRef = useRef(account);

  const [primaryReady, setPrimaryReady] = useState(false);
  const [primaryError, setPrimaryError] = useState('');
  const [primaryTab, setPrimaryTab] = useState<SessionTab>();
  const [extraTabs, setExtraTabs] = useState<SessionTab[]>([]);
  const [drainingTabKeys, setDrainingTabKeys] = useState<string[]>([]);
  const drainingTabKeysRef = useRef<Set<string>>(new Set());
  const [activeTabKey, setActiveTabKey] = useState<string>('lobby');
  const [summaries, setSummaries] = useState<
    Record<string, SessionTabSummary | undefined>
  >({});

  const recent = useRecentDevices(account);
  const automaticConnection = useRef({
    search: location.search,
    account,
    attempted: false,
  });

  const visibleExtraTabs = useMemo(
    () => extraTabs.filter((tab) => !drainingTabKeys.includes(tab.key)),
    [extraTabs, drainingTabKeys],
  );

  const allTabs = useMemo(
    () => (primaryTab ? [primaryTab, ...visibleExtraTabs] : visibleExtraTabs),
    [primaryTab, visibleExtraTabs],
  );

  const primarySummary = summaries.primary;
  const primaryActive = !!primaryTab && isSessionSummaryActive(primarySummary);

  const tabsStateRef = useRef({
    primaryTab,
    extraTabs: visibleExtraTabs,
    summaries,
    primaryBusy: false,
  });
  tabsStateRef.current = {
    primaryTab,
    extraTabs: visibleExtraTabs,
    summaries,
    primaryBusy:
      !!primaryTab &&
      (!primarySummary || isSessionSummaryActive(primarySummary)),
  };

  const effectiveActiveKey = useMemo(() => {
    if (activeTabKey === 'lobby') {
      if (!primaryTab && isSessionSummaryActive(primarySummary)) {
        return 'primary';
      }
      return 'lobby';
    }
    if (activeTabKey === 'primary') {
      if (!primaryTab) return visibleExtraTabs[0]?.key ?? 'lobby';
      if (
        visibleExtraTabs.length === 0 &&
        primarySummary?.state === 'closed' &&
        !primarySummary.reconnecting
      ) {
        return 'lobby';
      }
      return 'primary';
    }
    if (visibleExtraTabs.some((t) => t.key === activeTabKey))
      return activeTabKey;
    return primaryActive ? 'primary' : (visibleExtraTabs[0]?.key ?? 'lobby');
  }, [
    activeTabKey,
    primaryTab,
    visibleExtraTabs,
    primarySummary,
    primaryActive,
  ]);

  const viewingSession = effectiveActiveKey !== 'lobby';
  const showTabBar = viewingSession && allTabs.length >= 2;
  const topInset = 0;

  const updateSummary = useCallback(
    (key: string, summary: SessionTabSummary) => {
      if (drainingTabKeysRef.current.has(key)) return;
      setSummaries((prev) => {
        const prevItem = prev[key];
        if (
          prevItem &&
          prevItem.state === summary.state &&
          prevItem.connected === summary.connected &&
          prevItem.displayReady === summary.displayReady &&
          prevItem.deviceName === summary.deviceName &&
          prevItem.transport === summary.transport &&
          prevItem.rttMs === summary.rttMs &&
          prevItem.fps === summary.fps &&
          prevItem.unread === summary.unread &&
          prevItem.recording === summary.recording &&
          prevItem.recordSeconds === summary.recordSeconds &&
          prevItem.callActive === summary.callActive &&
          prevItem.readOnly === summary.readOnly &&
          prevItem.privacyMode === summary.privacyMode &&
          prevItem.hasError === summary.hasError &&
          prevItem.reconnecting === summary.reconnecting &&
          prevItem.cameraStatus === summary.cameraStatus
        ) {
          return prev;
        }
        return { ...prev, [key]: summary };
      });
    },
    [],
  );

  const resetAllSessions = useCallback(() => {
    if (tabsStateRef.current.primaryTab) {
      primaryRef.current?.disconnect();
    }
    drainingTabKeysRef.current.clear();
    paneRefs.current.clear();
    tabsStateRef.current = {
      primaryTab: undefined,
      extraTabs: [],
      summaries: {},
      primaryBusy: false,
    };
    setDrainingTabKeys([]);
    setPrimaryTab(undefined);
    setExtraTabs([]);
    setActiveTabKey('lobby');
    setSummaries({});
    setPrimaryError('');
  }, []);

  useEffect(() => {
    if (prevAccountRef.current === account) return;
    const hadAccount = prevAccountRef.current !== undefined;
    prevAccountRef.current = account;
    if (hadAccount) {
      resetAllSessions();
    }
  }, [account, resetAllSessions]);

  useEffect(() => {
    if (prevSearchRef.current === location.search) return;
    prevSearchRef.current = location.search;
    automaticConnection.current = {
      search: location.search,
      account,
      attempted: false,
    };
    const nextParams = new URLSearchParams(location.search);
    setId(nextParams.get('id') || '');
    modeSyncedSearchRef.current = canViewCamera ? location.search : undefined;
    setConnectMode(
      canViewCamera && nextParams.get('mode') === 'camera'
        ? 'camera'
        : 'desktop',
    );
    resetAllSessions();
  }, [location.search, account, canViewCamera, resetAllSessions]);

  useEffect(() => {
    if (!canViewCamera) {
      if (connectMode === 'camera') setConnectMode('desktop');
      return;
    }
    if (modeSyncedSearchRef.current !== location.search) {
      modeSyncedSearchRef.current = location.search;
      if (new URLSearchParams(location.search).get('mode') === 'camera') {
        setConnectMode('camera');
      }
    }
  }, [canViewCamera, connectMode, location.search]);

  useEffect(() => {
    if (!configuration?.enabled || !canConnect) {
      drainingTabKeysRef.current.clear();
      paneRefs.current.clear();
      setDrainingTabKeys([]);
      setPrimaryTab(undefined);
      setExtraTabs([]);
      setActiveTabKey('lobby');
      setSummaries({});
    }
  }, [configuration?.enabled, canConnect]);

  useEffect(() => {
    const expired = () => resetAllSessions();
    window.addEventListener('auth:session-expired', expired);
    return () => window.removeEventListener('auth:session-expired', expired);
  }, [account, configuration, resetAllSessions]);

  useEffect(() => {
    if (!viewingSession) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [viewingSession]);

  useEffect(() => {
    const update = () =>
      setFullscreen(document.fullscreenElement === surface.current);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  const effectiveActiveKeyRef = useRef(effectiveActiveKey);
  effectiveActiveKeyRef.current = effectiveActiveKey;

  useEffect(() => {
    if (allTabs.length < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.ctrlKey &&
        event.altKey &&
        !event.shiftKey &&
        !event.metaKey &&
        !event.getModifierState?.('AltGraph')
      ) {
        const digit = /^[1-8]$/.test(event.key)
          ? Number(event.key)
          : /^Digit([1-8])$/.test(event.code)
            ? Number(event.code.slice(5))
            : 0;
        if (digit >= 1 && digit <= allTabs.length) {
          event.preventDefault();
          event.stopImmediatePropagation();
          event.stopPropagation();
          if (event.repeat) return;
          const currentKey = effectiveActiveKeyRef.current;
          const activePane =
            currentKey === 'primary'
              ? primaryRef.current
              : paneRefs.current.get(currentKey);
          activePane?.releaseInput();
          setActiveTabKey(allTabs[digit - 1].key);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [allTabs]);

  const toggleFullscreen = useCallback(() => {
    const action =
      document.fullscreenElement === surface.current
        ? document.exitFullscreen?.()
        : surface.current?.requestFullscreen?.();
    if (!action) {
      setPrimaryError('fullscreen');
      return;
    }
    void action.catch(() => setPrimaryError('fullscreen'));
  }, []);

  const launchSession = useCallback(
    (
      targetId: string,
      meta?: {
        name?: string;
        os?: string;
        group?: string;
        forceRelay?: boolean;
        mode?: 'desktop' | 'camera';
        canViewCamera?: boolean;
      },
    ) => {
      if (!configuration?.enabled || !canConnect) return;
      const trimmed = targetId.trim();
      if (!trimmed) return;
      const desiredMode: SessionMode = meta?.mode ?? connectMode;
      automaticConnection.current.attempted = true;
      setId(trimmed);
      if (desiredMode === 'camera' && !canViewCamera) {
        setPrimaryError(
          configuration.cameraSupported
            ? 'authorization'
            : 'cameraServerUnsupported',
        );
        return;
      }

      const currentTabsState = tabsStateRef.current;
      const currentAllTabs = currentTabsState.primaryTab
        ? [currentTabsState.primaryTab, ...currentTabsState.extraTabs]
        : currentTabsState.extraTabs;

      const existing = currentAllTabs.find((tab) => {
        const sum = currentTabsState.summaries[tab.key];
        const alive =
          !sum || sum.state === 'idle' || isSessionSummaryActive(sum);
        return (
          alive &&
          (tab.mode ?? 'desktop') === desiredMode &&
          tab.targetId.replace(/\s+/g, '') === trimmed.replace(/\s+/g, '')
        );
      });
      if (existing) {
        if (
          typeof meta?.canViewCamera === 'boolean' &&
          existing.canViewCamera !== meta.canViewCamera
        ) {
          const updated: SessionTab = {
            ...existing,
            canViewCamera: meta.canViewCamera,
          };
          if (existing.key === 'primary') {
            tabsStateRef.current = {
              ...currentTabsState,
              primaryTab: updated,
            };
            setPrimaryTab(updated);
          } else {
            tabsStateRef.current = {
              ...currentTabsState,
              extraTabs: currentTabsState.extraTabs.map((item) =>
                item.key === existing.key ? updated : item,
              ),
            };
            setExtraTabs((prev) =>
              prev.map((item) => (item.key === existing.key ? updated : item)),
            );
          }
        }
        setActiveTabKey(existing.key);
        return;
      }

      if (currentAllTabs.length >= MAX_CONCURRENT_TABS) return;

      try {
        const canonicalId = normalizeTargetId(trimmed);
        recent.recordConnection({
          id: canonicalId,
          name: meta?.name,
          os: meta?.os,
          group: meta?.group,
        });
      } catch {
        // Invalid IDs are surfaced by the session pane without polluting Recent Devices.
      }

      if (!currentTabsState.primaryBusy) {
        if (!primaryReady) return;
        const tab: SessionTab = {
          key: 'primary',
          targetId: trimmed,
          deviceName: meta?.name,
          os: meta?.os,
          createdAt: Date.now(),
          forceRelay: meta?.forceRelay,
          mode: desiredMode,
          canViewCamera: meta?.canViewCamera,
          isPrimary: true,
        };
        const nextSummaries = { ...currentTabsState.summaries };
        delete nextSummaries.primary;
        tabsStateRef.current = {
          ...currentTabsState,
          primaryTab: tab,
          summaries: nextSummaries,
          primaryBusy: true,
        };
        setSummaries(nextSummaries);
        setPrimaryTab(tab);
        setActiveTabKey('primary');
        void primaryRef.current?.connect(trimmed, {
          deviceName: meta?.name,
          forceRelay: meta?.forceRelay,
          mode: desiredMode,
        });
        return;
      }

      const key = `tab-${++tabSeq.current}`;
      const nextTab: SessionTab = {
        key,
        targetId: trimmed,
        deviceName: meta?.name,
        os: meta?.os,
        createdAt: Date.now(),
        forceRelay: meta?.forceRelay,
        mode: desiredMode,
        canViewCamera: meta?.canViewCamera,
      };
      tabsStateRef.current = {
        ...currentTabsState,
        extraTabs: [...currentTabsState.extraTabs, nextTab],
      };
      setExtraTabs((prev) => [...prev, nextTab]);
      setActiveTabKey(key);
    },
    [
      configuration,
      canConnect,
      canViewCamera,
      connectMode,
      recent,
      primaryReady,
    ],
  );

  useEffect(() => {
    const request = automaticConnection.current;
    if (!request.account && account && !request.attempted)
      request.account = account;
    if (request.account !== account) request.attempted = true;
    const query = new URLSearchParams(location.search);
    const target = query.get('id');
    if (
      query.get('connect') !== '1' ||
      !target?.trim() ||
      request.attempted ||
      !primaryReady ||
      !configuration?.enabled ||
      !canConnect ||
      primaryActive
    )
      return;
    request.attempted = true;
    const requestedMode: SessionMode =
      query.get('mode') === 'camera' ? 'camera' : 'desktop';
    launchSession(target, { mode: requestedMode });
  }, [
    location.search,
    account,
    primaryReady,
    configuration,
    canConnect,
    primaryActive,
    launchSession,
  ]);

  const finalizeExtraTabRemoval = useCallback((key: string) => {
    drainingTabKeysRef.current.delete(key);
    paneRefs.current.delete(key);
    setDrainingTabKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : prev,
    );
    setExtraTabs((prev) => prev.filter((item) => item.key !== key));
    setSummaries((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const closeTab = useCallback(
    (key: string, options?: { alreadyDisconnected?: boolean }) => {
      if (key === 'primary') {
        if (!options?.alreadyDisconnected) {
          primaryRef.current?.disconnect();
        }
        const nextSummaries = { ...tabsStateRef.current.summaries };
        delete nextSummaries.primary;
        tabsStateRef.current = {
          ...tabsStateRef.current,
          primaryTab: undefined,
          summaries: nextSummaries,
          primaryBusy: false,
        };
        setPrimaryTab(undefined);
        setSummaries(nextSummaries);
        setActiveTabKey((curr) =>
          curr === 'primary' ? (visibleExtraTabs[0]?.key ?? 'lobby') : curr,
        );
        return;
      }
      if (drainingTabKeysRef.current.has(key)) return;
      const pane = paneRefs.current.get(key);
      if (!options?.alreadyDisconnected) {
        pane?.disconnect();
      }
      const nextRemaining = tabsStateRef.current.extraTabs.filter(
        (item) => item.key !== key,
      );
      const nextSummaries = { ...tabsStateRef.current.summaries };
      delete nextSummaries[key];
      tabsStateRef.current = {
        ...tabsStateRef.current,
        extraTabs: nextRemaining,
        summaries: nextSummaries,
      };
      setActiveTabKey((curr) => {
        if (curr !== key) return curr;
        if (nextRemaining.length)
          return nextRemaining[nextRemaining.length - 1].key;
        return primaryActive ? 'primary' : 'lobby';
      });
      setSummaries((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      if (pane?.hasPendingRecording()) {
        drainingTabKeysRef.current.add(key);
        setDrainingTabKeys((prev) =>
          prev.includes(key) ? prev : [...prev, key],
        );
        void pane
          .waitForRecordingSettled()
          .finally(() => finalizeExtraTabRemoval(key));
        return;
      }
      finalizeExtraTabRemoval(key);
    },
    [visibleExtraTabs, primaryActive, finalizeExtraTabRemoval],
  );

  const lobbyStateLabel = primarySummary?.state ?? 'idle';

  return (
    <PageContainer title={false}>
      {loading ? (
        <div className={workspaceStyles.loading}>
          <Spin />
        </div>
      ) : !configuration?.enabled || !canConnect ? (
        <Alert
          type="info"
          showIcon
          message={text(
            forbidden || !canConnect
              ? 'permissionRequired'
              : unavailable
                ? 'unavailable'
                : 'disabled',
            forbidden || !canConnect
              ? 'Ask an administrator for Web Client permission.'
              : unavailable
                ? 'Web Client is unavailable on this backend.'
                : 'Web Client is disabled by the administrator.',
          )}
          action={
            <Button onClick={() => void reload()}>
              {text('retry', 'Retry')}
            </Button>
          }
        />
      ) : (
        <section
          ref={surface}
          className={`${tokenStyles.themeScope} ${workspaceStyles.workbench}`}
          data-wc-theme={isDark ? 'dark' : 'light'}
          style={
            {
              '--wc-accent': token.colorPrimary,
            } as React.CSSProperties
          }
          aria-label={text('title', 'Web Client')}
          data-session-state={
            summaries[effectiveActiveKey]?.state ?? lobbyStateLabel
          }
          data-active-session={viewingSession}
        >
          {showTabBar && (
            <WorkspaceTabBar
              tabs={allTabs}
              activeTabKey={effectiveActiveKey}
              summaries={summaries}
              onSelect={setActiveTabKey}
              onClose={closeTab}
              onOpenLobby={() => setActiveTabKey('lobby')}
              text={text}
            />
          )}

          <div
            className={workspaceStyles.sessionStack}
            hidden={!viewingSession}
          >
            <RemoteSessionPane
              ref={primaryRef}
              visible={effectiveActiveKey === 'primary'}
              generationRef={primaryGeneration}
              initialTargetId={primaryTab?.targetId ?? id}
              initialDeviceName={primaryTab?.deviceName}
              forceRelay={primaryTab?.forceRelay}
              sessionMode={primaryTab?.mode}
              topInset={topInset}
              configuration={configuration}
              account={account}
              canConnect={canConnect}
              canFileTransfer={access.canWebClientFileTransfer}
              canViewCamera={canViewCamera}
              deviceCanViewCamera={primaryTab?.canViewCamera}
              preferWebRtc={preferWebRtc}
              surfaceRef={surface}
              fullscreen={fullscreen}
              onNewSession={
                allTabs.length < MAX_CONCURRENT_TABS
                  ? () => setActiveTabKey('lobby')
                  : undefined
              }
              onBackToLobby={() => {
                setPrimaryTab(undefined);
                setPrimaryError('');
                setActiveTabKey('lobby');
              }}
              onDisconnected={() =>
                closeTab('primary', { alreadyDisconnected: true })
              }
              onReadyChange={setPrimaryReady}
              onErrorChange={setPrimaryError}
              onSummaryChange={(sum) => updateSummary('primary', sum)}
              text={text}
            />

            {extraTabs.map((tab) => {
              const isDraining = drainingTabKeys.includes(tab.key);
              return (
                <RemoteSessionPane
                  key={tab.key}
                  ref={(handle) => {
                    if (handle) paneRefs.current.set(tab.key, handle);
                    else paneRefs.current.delete(tab.key);
                  }}
                  visible={!isDraining && effectiveActiveKey === tab.key}
                  initialTargetId={tab.targetId}
                  initialDeviceName={tab.deviceName}
                  autoStart
                  forceRelay={tab.forceRelay}
                  sessionMode={tab.mode}
                  topInset={topInset}
                  configuration={configuration}
                  account={account}
                  canConnect={canConnect}
                  canFileTransfer={access.canWebClientFileTransfer}
                  canViewCamera={canViewCamera}
                  deviceCanViewCamera={tab.canViewCamera}
                  preferWebRtc={preferWebRtc}
                  surfaceRef={surface}
                  fullscreen={fullscreen}
                  onNewSession={
                    allTabs.length < MAX_CONCURRENT_TABS
                      ? () => setActiveTabKey('lobby')
                      : undefined
                  }
                  onBackToLobby={() => setActiveTabKey('lobby')}
                  onDisconnected={() =>
                    closeTab(tab.key, { alreadyDisconnected: true })
                  }
                  onSummaryChange={(sum) => updateSummary(tab.key, sum)}
                  text={text}
                />
              );
            })}
          </div>

          {fullscreen && !viewingSession && (
            <Button
              className={workspaceStyles.exitFullscreen}
              onClick={toggleFullscreen}
            >
              {text('exitFullscreen', 'Exit fullscreen')}
            </Button>
          )}

          <LobbyView
            hidden={viewingSession}
            ready={primaryReady}
            activeSession={viewingSession}
            connectDisabled={allTabs.length >= MAX_CONCURRENT_TABS}
            state={lobbyStateLabel}
            connected={!!primarySummary?.connected}
            targetId={id}
            onTargetIdChange={setId}
            canViewCamera={canViewCamera}
            connectMode={connectMode}
            onConnectModeChange={setConnectMode}
            webrtcEnabled={!!configuration.webrtcEnabled}
            preferWebRtc={preferWebRtc}
            onPreferWebRtcChange={(checked) => {
              setPreferWebRtc(checked);
              writePreferWebRtc(checked);
            }}
            recentEntries={recent.entries}
            onToggleFavorite={recent.toggleFavorite}
            onRemoveRecent={recent.removeRecent}
            isFavorite={recent.isFavorite}
            onConnect={(targetId) => launchSession(targetId ?? id)}
            onConnectWithMeta={(device) =>
              launchSession(device.id, {
                name: device.name,
                os: device.os,
                group: device.group,
                ...(device.mode ? { mode: device.mode } : {}),
                ...(typeof device.canViewCamera === 'boolean'
                  ? { canViewCamera: device.canViewCamera }
                  : {}),
              })
            }
            activeTabs={allTabs}
            tabSummaries={summaries}
            onSelectTab={setActiveTabKey}
            onCloseTab={closeTab}
            errorCode={primaryError}
            onDismissError={() => setPrimaryError('')}
            text={text}
          />
        </section>
      )}
    </PageContainer>
  );
}
