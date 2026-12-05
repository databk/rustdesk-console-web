import {
  DesktopOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  SaveOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Alert, Button, Spin, theme } from 'antd';
import classNames from 'classnames';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AccessSection } from './AccessSection';
import type { RouteTab } from './helpers';
import styles from './index.less';
import { OriginSection, ProxySection } from './OriginProxySections';
import { ServerSection } from './ServerSection';
import {
  buildAvailablePresets,
  buildOverallBadge,
  buildProxyDiagText,
  buildTopologyStatuses,
  formatDeviceOptions,
} from './statusDerived';
import { TopologyCanvas } from './TopologyCanvas';
import { useWebClientSettings } from './useWebClientSettings';
import { WebRtcPreviewSections } from './WebRtcPreviewSections';

const WebClientSettings: React.FC = () => {
  const intl = useIntl();
  const { token } = theme.useToken();
  const state = useWebClientSettings();

  const [activeTab, setActiveTab] = useState<RouteTab>('relay');
  const [activeGroup, setActiveGroup] = useState<string>('grp-entry');
  const [focusedGroup, setFocusedGroup] = useState<string | null>(null);

  const headerRef = useRef<HTMLElement>(null);
  const scrollPaneRef = useRef<HTMLDivElement>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, []);

  const cssVars = useMemo(
    () =>
      ({
        '--wcs-bg': token.colorBgLayout,
        '--wcs-card': token.colorBgContainer,
        '--wcs-content': token.colorFillAlter,
        '--wcs-border': token.colorBorderSecondary,
        '--wcs-border-soft': token.colorSplit,
        '--wcs-fg': token.colorText,
        '--wcs-muted': token.colorTextSecondary,
        '--wcs-primary': token.colorPrimary,
        '--wcs-success': token.colorSuccess,
        '--wcs-warning': token.colorWarning,
        '--wcs-error': token.colorError,
        '--wcs-info': token.colorInfo,
        '--wcs-purple': token.purple || '#722ed1',
        '--wcs-cyan': token.cyan || '#13c2c2',
        '--wcs-orange': token.orange || '#fa8c16',
      }) as React.CSSProperties,
    [token],
  );

  const scrollPaneToTop = useCallback(() => {
    const pane = scrollPaneRef.current;
    const header = headerRef.current;
    if (!pane || typeof window.scrollTo !== 'function') return;
    const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
    const paneTop = pane.getBoundingClientRect().top;
    if (headerBottom > 0 && paneTop < headerBottom) {
      window.scrollTo({
        top: Math.max(0, window.scrollY + paneTop - headerBottom),
        behavior: 'auto',
      });
    }
  }, []);

  const handleJump = useCallback(
    (groupId: string, focusId?: string) => {
      const targetTab: RouteTab = groupId.startsWith('grp-rtc-')
        ? 'webrtc'
        : 'relay';
      setActiveTab(targetTab);
      setActiveGroup(groupId);
      setFocusedGroup(groupId);
      const scrollToTarget = () => {
        const target = document.getElementById(groupId);
        if (!target) return;
        const header = headerRef.current;
        const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
        const reservedTop =
          header && window.getComputedStyle(header).position === 'sticky'
            ? headerBottom
            : 0;
        if (headerBottom > 0 && typeof window.scrollTo === 'function') {
          const top =
            window.scrollY +
            target.getBoundingClientRect().top -
            reservedTop -
            12;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        } else if (typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (focusId) {
          if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
          focusTimerRef.current = setTimeout(() => {
            const inp = document.getElementById(focusId) as
              | HTMLInputElement
              | undefined;
            if (inp && !inp.disabled && typeof inp.focus === 'function') {
              inp.focus({ preventScroll: true });
            }
          }, 240);
        }
      };
      if (targetTab !== activeTab) {
        requestAnimationFrame(scrollToTarget);
      } else {
        scrollToTarget();
      }
    },
    [activeTab],
  );

  const peerName = state.selectedDeviceItem
    ? state.selectedDeviceItem.info?.device_name ||
      state.selectedDeviceItem.note ||
      state.selectedDeviceItem.id
    : intl.formatMessage({
        id: 'pages.webClientSettings.topo.peerDefault',
        defaultMessage: 'Target Device',
      });

  const topoStatuses = useMemo(
    () =>
      buildTopologyStatuses({
        intl,
        derived: state.derived,
        draftEnabled: state.draft.enabled,
        isLocalMode: state.isLocalMode,
        browserOrigin: state.browserOrigin,
        peerName,
        deviceEval: state.deviceEval,
        localServer: state.localServer,
        gatewayProbe: state.gatewayProbe,
      }),
    [
      intl,
      state.derived,
      state.draft.enabled,
      state.isLocalMode,
      state.browserOrigin,
      peerName,
      state.deviceEval,
      state.localServer,
      state.gatewayProbe,
    ],
  );

  const overallBadge = useMemo(
    () => buildOverallBadge(intl, state.derived.overallTone, state.deviceEval),
    [intl, state.derived.overallTone, state.deviceEval],
  );

  const existingOriginList =
    state.draft.customOrigins.length > 0
      ? state.draft.customOrigins
      : state.derived.originRes.origins;

  const availablePresets = useMemo(
    () =>
      buildAvailablePresets(
        intl,
        state.siteFrontendOrigin,
        state.browserOrigin,
        existingOriginList,
      ),
    [intl, state.siteFrontendOrigin, state.browserOrigin, existingOriginList],
  );

  const proxyDiagText = useMemo(
    () =>
      buildProxyDiagText({
        intl,
        probing: state.probing,
        secureContext: state.secureContext,
        gatewayProbe: state.gatewayProbe,
      }),
    [intl, state.probing, state.secureContext, state.gatewayProbe],
  );

  const deviceOptions = useMemo(
    () => formatDeviceOptions(state.devices),
    [state.devices],
  );

  const webrtcTopo = useMemo(
    () => ({
      enabled: state.draft.webrtcEnabled,
      iceValid: state.iceValidation.valid,
      planned: false,
      viewerCanConnect: state.viewer.canConnect,
      iceProbing: state.iceProbing,
      iceProbe: state.iceProbe,
      p2pProbing: state.p2pProbing,
      p2pProbe: state.p2pProbe,
    }),
    [
      state.draft.webrtcEnabled,
      state.iceValidation.valid,
      state.viewer.canConnect,
      state.iceProbing,
      state.iceProbe,
      state.p2pProbing,
      state.p2pProbe,
    ],
  );

  const lastCheckedLabel = state.probeResult?.checkedAt
    ? intl.formatMessage(
        {
          id: 'pages.webClientSettings.topo.lastChecked',
          defaultMessage: 'Last probed {time}',
        },
        { time: new Date(state.probeResult.checkedAt).toLocaleTimeString() },
      )
    : intl.formatMessage({
        id: 'pages.webClientSettings.topo.neverChecked',
        defaultMessage: 'Not probed yet',
      });

  return (
    <div className={styles.shell} style={cssVars}>
      <header ref={headerRef} className={styles.pinnedHeader}>
        <div className={styles.actionBar}>
          <div className={styles.titleGroup}>
            <span className={styles.emblem}>
              <DesktopOutlined />
            </span>
            <h1 className={styles.pageTitle}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.title',
                defaultMessage: 'Web Client',
              })}
            </h1>
            <span className={classNames(styles.pill, overallBadge.pillCls)}>
              <span className={styles.pingWrap}>
                {overallBadge.ping && (
                  <span
                    className={classNames(styles.pingHalo, overallBadge.dotCls)}
                  />
                )}
                <span
                  className={classNames(styles.pingCore, overallBadge.dotCls)}
                />
              </span>
              <span>{overallBadge.label}</span>
            </span>
            {state.isDirty && (
              <span className={styles.dirtyIndicator}>
                ·{' '}
                {intl.formatMessage({
                  id: 'pages.webClientSettings.unsaved',
                  defaultMessage: 'Unsaved',
                })}
              </span>
            )}
          </div>

          <div className={styles.actionControls}>
            <Button
              size="small"
              icon={<ReloadOutlined spin={state.probing} />}
              loading={state.probing}
              disabled={state.loading || state.loadFailed}
              onClick={() =>
                void state.runProbe({
                  discoverLocal: true,
                  deviceUuid: state.selectedDeviceUuid,
                  userInitiated: true,
                })
              }
            >
              {intl.formatMessage({
                id: 'pages.webClientSettings.probeButton',
                defaultMessage: 'Test Connectivity',
              })}
            </Button>

            <Button
              size="small"
              type="primary"
              icon={<SaveOutlined />}
              loading={state.saving}
              disabled={state.loading || state.loadFailed}
              onClick={state.handleSave}
            >
              {intl.formatMessage({
                id: 'pages.common.save',
                defaultMessage: 'Save',
              })}
            </Button>
          </div>
        </div>

        <TopologyCanvas
          activeTab={activeTab}
          activeGroup={activeGroup}
          statuses={topoStatuses}
          draftEnabled={state.draft.enabled}
          switchDisabled={state.loading || state.loadFailed}
          onToggleEnabled={(checked) =>
            state.setDraft((prev) => ({ ...prev, enabled: checked }))
          }
          webrtc={webrtcTopo}
          deviceOptions={deviceOptions}
          devicesLoading={state.devicesLoading}
          selectedDeviceUuid={state.selectedDeviceUuid}
          onSelectDevice={state.handleSelectDevice}
          onSearchDevices={state.handleSearchDevices}
          onDevicePopupScroll={state.handleDevicePopupScroll}
          lastCheckedLabel={lastCheckedLabel}
          deviceEval={state.deviceEval}
          onJump={handleJump}
        />

        <nav
          className={styles.tabBar}
          aria-label={intl.formatMessage({
            id: 'pages.webClientSettings.tab.transportAria',
            defaultMessage: 'Transport Mode',
          })}
        >
          <div className={styles.tabBarInner} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'relay'}
              className={classNames(
                styles.routeTab,
                activeTab === 'relay' && styles.routeTabSelected,
              )}
              onClick={() => {
                setActiveTab('relay');
                setActiveGroup('grp-entry');
                scrollPaneToTop();
              }}
            >
              <SafetyCertificateOutlined
                style={{ color: 'var(--wcs-success)' }}
              />
              <span>
                {intl.formatMessage({
                  id: 'pages.webClientSettings.tab.relay',
                  defaultMessage: 'Controlled Relay',
                })}
              </span>
              <span className={classNames(styles.pill, styles.pillOk)}>
                {intl.formatMessage({
                  id: 'pages.webClientSettings.tab.defaultTag',
                  defaultMessage: 'Default',
                })}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'webrtc'}
              className={classNames(
                styles.routeTab,
                activeTab === 'webrtc' && styles.routeTabSelected,
              )}
              onClick={() => {
                setActiveTab('webrtc');
                setActiveGroup('grp-rtc-policy');
                scrollPaneToTop();
              }}
            >
              <ThunderboltOutlined style={{ color: 'var(--wcs-primary)' }} />
              <span>
                {intl.formatMessage({
                  id: 'pages.webClientSettings.tab.webrtc',
                  defaultMessage: 'WebRTC P2P Acceleration',
                })}
              </span>
              <span
                className={classNames(
                  styles.pill,
                  state.draft.webrtcEnabled ? styles.pillOk : styles.pillIdle,
                )}
              >
                {state.draft.webrtcEnabled
                  ? intl.formatMessage({
                      id: 'pages.webClientSettings.tab.enabledTag',
                      defaultMessage: 'Enabled',
                    })
                  : intl.formatMessage({
                      id: 'pages.webClientSettings.tab.disabledTag',
                      defaultMessage: 'Off',
                    })}
              </span>
            </button>
          </div>
        </nav>
      </header>

      <main ref={scrollPaneRef} className={styles.scrollPane}>
        <div className={styles.scrollInner}>
          <Spin spinning={state.loading}>
            {state.loadFailed && (
              <Alert
                type="error"
                showIcon
                style={{ margin: '16px 24px 0' }}
                title={intl.formatMessage({
                  id: 'pages.webClientSettings.loadFailed',
                  defaultMessage: 'Failed to load web client configuration',
                })}
                action={
                  <Button size="small" onClick={() => void state.loadAll()}>
                    {intl.formatMessage({
                      id: 'pages.common.retry',
                      defaultMessage: 'Retry',
                    })}
                  </Button>
                }
              />
            )}

            {activeTab === 'relay' ? (
              <div className={styles.formSurface}>
                <OriginSection
                  focused={focusedGroup === 'grp-entry'}
                  loadFailed={state.loadFailed}
                  secureContext={state.secureContext}
                  browserOrigin={state.browserOrigin}
                  siteFrontendOrigin={state.siteFrontendOrigin}
                  browserTone={state.derived.browserTone}
                  customOrigins={state.draft.customOrigins}
                  originRes={state.derived.originRes}
                  currentOriginAllowed={state.derived.currentOriginAllowed}
                  newOriginInput={state.newOriginInput}
                  originError={state.originError}
                  availablePresets={availablePresets}
                  onNewOriginChange={(value) => {
                    state.setNewOriginInput(value);
                    if (state.originError) state.setOriginError('');
                  }}
                  onAddOrigin={state.handleAddOrigin}
                  onRemoveOrigin={state.handleRemoveOrigin}
                  onRestoreSiteDefault={state.handleRestoreSiteDefault}
                />

                <ProxySection
                  focused={focusedGroup === 'grp-proxy'}
                  gwTone={state.derived.gwTone}
                  proxyDiagText={proxyDiagText}
                  nginxOpen={state.nginxOpen}
                  onToggleNginx={() => state.setNginxOpen((v) => !v)}
                />

                <ServerSection
                  focused={focusedGroup === 'grp-servers'}
                  loadFailed={state.loadFailed}
                  localServer={state.localServer}
                  isLocalMode={state.isLocalMode}
                  keyLocked={state.keyLocked}
                  discoveredKeyMismatch={state.discoveredKeyMismatch}
                  editingKey={state.editingKey}
                  keyDraftInput={state.keyDraftInput}
                  effServers={state.effServers}
                  hbbsEdgeTone={state.derived.hbbsEdgeTone}
                  hbbrTone={state.derived.hbbrTone}
                  keyTone={state.derived.keyTone}
                  keyTrimmed={state.derived.keyTrimmed}
                  idSyntaxOk={state.derived.idSyntaxOk}
                  relaySyntaxOk={state.derived.relaySyntaxOk}
                  matchedIdProbe={state.derived.matchedIdProbe}
                  matchedRelayProbe={state.derived.matchedRelayProbe}
                  onPickLocalMode={() => {
                    const local = state.localServer;
                    if (!local?.available) return;
                    state.markServerModeTouched();
                    state.setEditingKey(false);
                    state.setKeyDraftInput('');
                    state.setDraft((prev) => ({
                      ...prev,
                      serverMode: 'local',
                      idServerUrl: local.idServerUrl,
                      relayServerUrl: local.relayServerUrl,
                      serverPublicKey:
                        !prev.serverPublicKey.trim() &&
                        local.publicKeyReadable &&
                        local.serverPublicKey
                          ? local.serverPublicKey
                          : prev.serverPublicKey,
                    }));
                  }}
                  onPickExternalMode={() => {
                    state.markServerModeTouched();
                    state.setEditingKey(false);
                    state.setKeyDraftInput('');
                    state.setDraft((prev) => ({
                      ...prev,
                      serverMode: 'external',
                    }));
                  }}
                  onIdServerChange={(value) =>
                    state.setDraft((prev) => ({ ...prev, idServerUrl: value }))
                  }
                  onRelayServerChange={(value) =>
                    state.setDraft((prev) => ({
                      ...prev,
                      relayServerUrl: value,
                    }))
                  }
                  onStartEditKey={state.handleStartEditKey}
                  onKeyChange={state.handleKeyChange}
                  onKeyBlur={state.handleKeyBlur}
                  onAdoptDiscoveredKey={state.handleAdoptDiscoveredKey}
                />

                <AccessSection
                  focused={focusedGroup === 'grp-access'}
                  viewerDisplayName={state.viewerDisplayName}
                  viewer={state.viewer}
                  deviceOptions={deviceOptions}
                  devicesLoading={state.devicesLoading}
                  selectedDeviceUuid={state.selectedDeviceUuid}
                  deviceEval={state.deviceEval}
                  onSelectDevice={state.handleSelectDevice}
                  onSearchDevices={state.handleSearchDevices}
                  onDevicePopupScroll={state.handleDevicePopupScroll}
                />
              </div>
            ) : (
              <WebRtcPreviewSections
                focusedGroup={focusedGroup}
                loadFailed={state.loadFailed}
                masterEnabled={state.draft.enabled}
                isDirty={state.isDirty}
                webrtcEnabled={state.draft.webrtcEnabled}
                onWebRtcEnabledChange={(checked) => {
                  state.clearP2pProbe();
                  state.setDraft((prev) => ({
                    ...prev,
                    webrtcEnabled: checked,
                  }));
                  if (checked) {
                    void state.runIceProbe(state.draft.iceServers);
                  } else {
                    state.clearIceProbe();
                  }
                }}
                viewerDisplayName={state.viewerDisplayName}
                viewer={state.viewer}
                deviceOptions={deviceOptions}
                devicesLoading={state.devicesLoading}
                selectedDeviceUuid={state.selectedDeviceUuid}
                deviceEval={state.deviceEval}
                onSelectDevice={state.handleSelectDevice}
                onSearchDevices={state.handleSearchDevices}
                onDevicePopupScroll={state.handleDevicePopupScroll}
                iceServersText={state.draft.iceServers}
                iceValid={state.iceValidation.valid}
                iceReason={state.iceValidation.reason}
                iceCount={state.iceValidation.count}
                iceProbing={state.iceProbing}
                iceProbe={state.iceProbe}
                p2pProbing={state.p2pProbing}
                p2pProbe={state.p2pProbe}
                onRunP2pProbe={() => void state.runP2pProbe()}
                onIceServersChange={(value) => {
                  state.clearIceProbe();
                  state.clearP2pProbe();
                  state.setDraft((prev) => ({ ...prev, iceServers: value }));
                }}
              />
            )}
          </Spin>
        </div>
      </main>
    </div>
  );
};

export default WebClientSettings;
