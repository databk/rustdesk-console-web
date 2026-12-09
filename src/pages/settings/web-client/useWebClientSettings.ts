import { useIntl, useModel } from '@umijs/max';
import { message as messageApi } from 'antd';
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import createAccess from '@/access';
import {
  type GatewayProbeResult,
  probeGatewaySocket,
} from '@/features/web-client/core/gateway';
import { parseIceServersText } from '@/features/web-client/core/ice-config';
import {
  type IceProbeResult,
  probeIceServers,
} from '@/features/web-client/core/ice-probe';
import {
  type P2pHandshakeProbeResult,
  probeWebRtcHandshake,
} from '@/features/web-client/core/p2p-probe';
import {
  getAdminDeviceList,
  getWebClientSettings,
  probeWebClientSettings,
  updateWebClientSettings,
} from '@/services/rustdesk-console';
import {
  buildInitialOrigins,
  evaluateTargetDevice,
  isSecureOriginForWebClient,
  isValidServerPublicKey,
  isValidWsUrl,
  MAX_ALLOWED_ORIGINS,
  normalizeOriginEntry,
  resolveEffectiveOrigins,
  validateIceServersText,
} from './helpers';
import { deriveRouteState } from './statusDerived';
import { type EffectiveServers, EMPTY_DRAFT, type FormDraft } from './types';
import { useDevicePicker } from './useDevicePicker';

export function resolveEffectiveServers(
  targetDraft: FormDraft,
  localInfo?: API.WebClientLocalServerDiscovery,
): EffectiveServers {
  // Never silently replace already-accepted URLs or public keys when a later
  // local discovery returns different values; discovery only fills empty slots
  // until the administrator explicitly adopts the newly discovered fingerprint.
  const localAvailable =
    targetDraft.serverMode === 'local' && Boolean(localInfo?.available);
  return {
    idServerUrl:
      targetDraft.idServerUrl ||
      (localAvailable ? localInfo?.idServerUrl || '' : ''),
    relayServerUrl:
      targetDraft.relayServerUrl ||
      (localAvailable ? localInfo?.relayServerUrl || '' : ''),
    serverPublicKey:
      targetDraft.serverPublicKey ||
      (localAvailable && localInfo?.publicKeyReadable
        ? localInfo.serverPublicKey || ''
        : ''),
  };
}

function buildPersistedSignature(
  targetDraft: FormDraft,
  localInfo: API.WebClientLocalServerDiscovery | undefined,
): string {
  const eff = resolveEffectiveServers(targetDraft, localInfo);
  return JSON.stringify({
    enabled: targetDraft.enabled,
    webrtcEnabled: targetDraft.webrtcEnabled,
    iceServers: targetDraft.iceServers.trim(),
    allowedOrigin: targetDraft.customOrigins.join('\n'),
    idServerUrl: eff.idServerUrl.trim(),
    relayServerUrl: eff.relayServerUrl.trim(),
    serverPublicKey: eff.serverPublicKey.trim(),
  });
}

export function useWebClientSettings() {
  const intl = useIntl();
  const { initialState } = useModel('@@initialState');
  const access = useMemo(() => createAccess(initialState), [initialState]);

  const browserOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const secureContext = isSecureOriginForWebClient(browserOrigin);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [probing, setProbing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const [siteFrontendOrigin, setSiteFrontendOrigin] = useState<string>('');
  const [draft, setDraftState] = useState<FormDraft>(EMPTY_DRAFT);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    buildPersistedSignature(EMPTY_DRAFT, undefined),
  );

  const [newOriginInput, setNewOriginInput] = useState('');
  const [originError, setOriginError] = useState('');
  const [editingKey, setEditingKey] = useState(false);
  const [keyDraftInput, setKeyDraftInput] = useState('');
  const [nginxOpen, setNginxOpen] = useState(false);
  const [probeFailed, setProbeFailed] = useState(false);

  const devicePicker = useDevicePicker();
  const [localServer, setLocalServer] = useState<
    API.WebClientLocalServerDiscovery | undefined
  >(undefined);
  const [probeResult, setProbeResult] = useState<
    API.WebClientProbeResult | undefined
  >(undefined);
  const [gatewayProbe, setGatewayProbe] = useState<
    GatewayProbeResult | undefined
  >(undefined);
  const [iceProbe, setIceProbe] = useState<IceProbeResult | undefined>(
    undefined,
  );
  const [iceProbing, setIceProbing] = useState(false);
  const [p2pProbe, setP2pProbe] = useState<P2pHandshakeProbeResult | undefined>(
    undefined,
  );
  const [p2pProbing, setP2pProbing] = useState(false);

  const mountedRef = useRef(true);
  const probeSeqRef = useRef(0);
  const iceProbeSeqRef = useRef(0);
  const iceAbortRef = useRef<AbortController | null>(null);
  const p2pProbeSeqRef = useRef(0);
  const p2pAbortRef = useRef<AbortController | null>(null);
  const originsTouchedRef = useRef(false);
  const serverModeTouchedRef = useRef(false);
  const draftVersionRef = useRef(0);
  const baselineDraftRef = useRef<FormDraft>(EMPTY_DRAFT);

  const markServerModeTouched = useCallback(() => {
    serverModeTouchedRef.current = true;
  }, []);

  const clearP2pProbe = useCallback(() => {
    p2pProbeSeqRef.current += 1;
    p2pAbortRef.current?.abort();
    p2pAbortRef.current = null;
    setP2pProbing(false);
    setP2pProbe(undefined);
  }, []);

  const setDraft = useCallback<Dispatch<SetStateAction<FormDraft>>>(
    (updater) => {
      draftVersionRef.current += 1;
      clearP2pProbe();
      setDraftState(updater);
    },
    [clearP2pProbe],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      probeSeqRef.current += 1;
      iceProbeSeqRef.current += 1;
      iceAbortRef.current?.abort();
      iceAbortRef.current = null;
      p2pProbeSeqRef.current += 1;
      p2pAbortRef.current?.abort();
      p2pAbortRef.current = null;
    };
  }, []);

  const clearIceProbe = useCallback(() => {
    iceProbeSeqRef.current += 1;
    iceAbortRef.current?.abort();
    iceAbortRef.current = null;
    setIceProbing(false);
    setIceProbe(undefined);
  }, []);

  const runIceProbe = useCallback(
    async (iceServersText: string) => {
      const validation = validateIceServersText(iceServersText);
      if (!validation.valid) {
        clearIceProbe();
        return;
      }
      const seq = ++iceProbeSeqRef.current;
      iceAbortRef.current?.abort();
      const controller = new AbortController();
      iceAbortRef.current = controller;
      setIceProbing(true);
      try {
        const parsed = parseIceServersText(iceServersText);
        const result = await probeIceServers(parsed, {
          signal: controller.signal,
        });
        if (!mountedRef.current || seq !== iceProbeSeqRef.current) return;
        setIceProbe(result);
      } finally {
        if (mountedRef.current && seq === iceProbeSeqRef.current) {
          setIceProbing(false);
        }
      }
    },
    [clearIceProbe],
  );

  const runProbe = useCallback(
    async (options?: {
      targetDraft?: FormDraft;
      discoverLocal?: boolean;
      deviceUuid?: string;
      localInfo?: API.WebClientLocalServerDiscovery;
      autoAdoptLocal?: boolean;
      applyInitialOriginsOn404?: boolean;
      userInitiated?: boolean;
      notifyOnError?: boolean;
    }) => {
      const seq = ++probeSeqRef.current;
      const activeDraft = options?.targetDraft ?? draft;
      const activeLocal = options?.localInfo ?? localServer;
      const eff = resolveEffectiveServers(activeDraft, activeLocal);

      setProbing(true);
      const shouldProbeIce =
        activeDraft.webrtcEnabled &&
        validateIceServersText(activeDraft.iceServers).valid;
      let icePromise: Promise<void> = Promise.resolve();
      if (shouldProbeIce) {
        icePromise = runIceProbe(activeDraft.iceServers);
      } else {
        clearIceProbe();
      }
      try {
        const res = await probeWebClientSettings({
          allowedOrigin: activeDraft.customOrigins.join('\n'),
          idServerUrl: eff.idServerUrl.trim(),
          relayServerUrl: eff.relayServerUrl.trim(),
          serverPublicKey: eff.serverPublicKey.trim(),
          discoverLocal: options?.discoverLocal ?? true,
          ...(options?.deviceUuid ? { deviceUuid: options.deviceUuid } : {}),
        });
        if (!mountedRef.current || seq !== probeSeqRef.current) return;

        setProbeFailed(false);
        setProbeResult(res);
        const discoveredSiteOrigin = res.origin?.siteFrontendOrigin ?? '';
        if (typeof res.origin?.siteFrontendOrigin === 'string') {
          setSiteFrontendOrigin(discoveredSiteOrigin);
        }

        if (options?.applyInitialOriginsOn404 && !originsTouchedRef.current) {
          const resolvedInitialOrigins = buildInitialOrigins(
            false,
            '',
            discoveredSiteOrigin,
            browserOrigin,
          );
          const rebasedBaseline: FormDraft = {
            ...baselineDraftRef.current,
            customOrigins: resolvedInitialOrigins,
          };
          baselineDraftRef.current = rebasedBaseline;
          setSavedSnapshot(
            buildPersistedSignature(
              rebasedBaseline,
              res.localServer ?? activeLocal,
            ),
          );
          setDraftState((prev) => {
            if (originsTouchedRef.current) return prev;
            if (
              prev.customOrigins.length === resolvedInitialOrigins.length &&
              prev.customOrigins.every(
                (v, i) => v === resolvedInitialOrigins[i],
              )
            ) {
              return prev;
            }
            return { ...prev, customOrigins: resolvedInitialOrigins };
          });
        }

        if (res.localServer) {
          const detected = res.localServer;
          setLocalServer(detected);
          if (
            options?.autoAdoptLocal &&
            detected.available &&
            !serverModeTouchedRef.current
          ) {
            const hasEmptyServers =
              !activeDraft.idServerUrl && !activeDraft.relayServerUrl;
            const urlsMatch =
              activeDraft.idServerUrl.trim() === detected.idServerUrl &&
              activeDraft.relayServerUrl.trim() === detected.relayServerUrl;
            const matchesLocal = hasEmptyServers || urlsMatch;
            if (matchesLocal) {
              setDraftState((prev) => {
                if (serverModeTouchedRef.current) return prev;
                const serversUntouched =
                  prev.idServerUrl === activeDraft.idServerUrl &&
                  prev.relayServerUrl === activeDraft.relayServerUrl &&
                  prev.serverPublicKey === activeDraft.serverPublicKey;
                if (!serversUntouched) return prev;
                return {
                  ...prev,
                  serverMode: 'local',
                  idServerUrl: detected.idServerUrl,
                  relayServerUrl: detected.relayServerUrl,
                  serverPublicKey:
                    !prev.serverPublicKey.trim() &&
                    detected.publicKeyReadable &&
                    detected.serverPublicKey
                      ? detected.serverPublicKey
                      : prev.serverPublicKey,
                };
              });
              if (
                hasEmptyServers &&
                detected.idLatencyMs !== null &&
                detected.relayLatencyMs !== null
              ) {
                setProbeResult((prev) =>
                  prev
                    ? {
                        ...prev,
                        idServer: {
                          status: 'ok',
                          code: 'ok',
                          url: detected.idServerUrl,
                          latencyMs: detected.idLatencyMs,
                        },
                        relayServer: {
                          status: 'ok',
                          code: 'ok',
                          url: detected.relayServerUrl,
                          latencyMs: detected.relayLatencyMs,
                        },
                        publicKey:
                          detected.publicKeyReadable && detected.serverPublicKey
                            ? { status: 'ok' }
                            : prev.publicKey,
                      }
                    : prev,
                );
              }
            }
          }
        }

        if (res.gatewayProbe && browserOrigin) {
          const gw = await probeGatewaySocket(res.gatewayProbe, browserOrigin);
          if (!mountedRef.current || seq !== probeSeqRef.current) return;
          setGatewayProbe(gw);
          if (gw.status === 'error' && gw.code !== 'insecure_origin') {
            setNginxOpen(true);
          }
        } else {
          setGatewayProbe(undefined);
        }
        await icePromise;
      } catch {
        if (mountedRef.current && seq === probeSeqRef.current) {
          setProbeFailed(true);
          setGatewayProbe(undefined);
          if (options?.userInitiated || options?.notifyOnError) {
            messageApi.error(
              intl.formatMessage({
                id: 'pages.webClientSettings.probeFailed',
                defaultMessage:
                  'Connectivity probe request failed. Check network or Console service status.',
              }),
            );
          }
        }
      } finally {
        if (mountedRef.current && seq === probeSeqRef.current) {
          setProbing(false);
        }
      }
    },
    [browserOrigin, clearIceProbe, draft, intl, localServer, runIceProbe],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    originsTouchedRef.current = false;
    serverModeTouchedRef.current = false;
    let configExists = false;
    let initialDraft: FormDraft = EMPTY_DRAFT;
    let initialSiteOrigin = '';

    try {
      const [settingsRes, devicesRes] = await Promise.all([
        getWebClientSettings().catch((err: unknown) => {
          const status = (err as { response?: { status?: number } })?.response
            ?.status;
          if (status === 404) return null;
          throw err;
        }),
        getAdminDeviceList(
          { current: 1, pageSize: 50 },
          { skipErrorHandler: true },
        ).catch(() => ({ data: [] as API.DeviceItem[], total: 0 })),
      ]);
      if (!mountedRef.current) return;

      setLoadFailed(false);

      const nextSelectedUuid = devicePicker.hydrateInitialDevices(
        devicesRes?.data ?? [],
        devicesRes?.total,
      );

      if (settingsRes) {
        configExists = true;
        initialSiteOrigin = settingsRes.siteFrontendOrigin || '';
        initialDraft = {
          enabled: Boolean(settingsRes.enabled),
          webrtcEnabled: Boolean(settingsRes.webrtcEnabled),
          iceServers: settingsRes.iceServers || '',
          serverMode: 'external',
          customOrigins: buildInitialOrigins(
            true,
            settingsRes.allowedOrigin,
            initialSiteOrigin,
            browserOrigin,
          ),
          idServerUrl: settingsRes.idServerUrl || '',
          relayServerUrl: settingsRes.relayServerUrl || '',
          serverPublicKey: settingsRes.serverPublicKey || '',
        };
      } else {
        initialDraft = {
          ...EMPTY_DRAFT,
          customOrigins: buildInitialOrigins(
            false,
            '',
            initialSiteOrigin,
            browserOrigin,
          ),
        };
      }

      setSiteFrontendOrigin(initialSiteOrigin);
      baselineDraftRef.current = initialDraft;
      clearP2pProbe();
      setDraftState(initialDraft);
      setSavedSnapshot(buildPersistedSignature(initialDraft, undefined));
      setEditingKey(false);
      setKeyDraftInput('');

      void runProbe({
        targetDraft: initialDraft,
        discoverLocal: true,
        deviceUuid: nextSelectedUuid,
        autoAdoptLocal: !configExists || Boolean(initialDraft.idServerUrl),
        applyInitialOriginsOn404: !configExists,
      });
    } catch {
      if (mountedRef.current) setLoadFailed(true);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [browserOrigin, clearP2pProbe]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSelectDevice = (uuid: string | undefined) => {
    clearP2pProbe();
    devicePicker.selectDevice(uuid);
    void runProbe({ discoverLocal: false, deviceUuid: uuid });
  };

  const handleAddOrigin = (raw: string) => {
    const normalized = normalizeOriginEntry(raw, false);
    if (!normalized) {
      setOriginError(
        intl.formatMessage({
          id: 'pages.webClientSettings.originAddInvalid',
          defaultMessage:
            'Must be https:// or loopback http://localhost / 127.0.0.1 (include non-default port, no path).',
        }),
      );
      return;
    }

    const next = [...draft.customOrigins];
    if (next.length === 0 && siteFrontendOrigin) {
      const siteNorm = normalizeOriginEntry(siteFrontendOrigin, true);
      if (siteNorm && siteNorm !== normalized) next.push(siteNorm);
    }
    if (!next.includes(normalized)) {
      if (next.length >= MAX_ALLOWED_ORIGINS) {
        setOriginError(
          intl.formatMessage(
            {
              id: 'pages.webClientSettings.originMaxReached',
              defaultMessage:
                'At most {max} allowed origins can be configured.',
            },
            { max: MAX_ALLOWED_ORIGINS },
          ),
        );
        return;
      }
      next.push(normalized);
    }

    originsTouchedRef.current = true;
    probeSeqRef.current += 1;
    setProbing(false);
    setGatewayProbe(undefined);
    setOriginError('');
    setDraft((prev) => ({ ...prev, customOrigins: next }));
    setNewOriginInput('');
  };

  const handleRemoveOrigin = (index: number) => {
    originsTouchedRef.current = true;
    probeSeqRef.current += 1;
    setProbing(false);
    setGatewayProbe(undefined);
    setOriginError('');
    setDraft((prev) => ({
      ...prev,
      customOrigins: prev.customOrigins.filter((_, idx) => idx !== index),
    }));
  };

  const handleRestoreSiteDefault = () => {
    originsTouchedRef.current = true;
    probeSeqRef.current += 1;
    setProbing(false);
    setGatewayProbe(undefined);
    setOriginError('');
    setDraft((prev) => ({ ...prev, customOrigins: [] }));
  };

  const handleStartEditKey = () => {
    draftVersionRef.current += 1;
    setEditingKey(true);
    setKeyDraftInput('');
  };

  const handleKeyChange = (value: string) => {
    draftVersionRef.current += 1;
    clearP2pProbe();
    if (!editingKey) setEditingKey(true);
    setKeyDraftInput(value);
  };

  const handleKeyBlur = () => {
    if (!editingKey) return;
    const trimmed = keyDraftInput.trim();
    if (trimmed) {
      setDraft((prev) => ({ ...prev, serverPublicKey: trimmed }));
    }
    setEditingKey(false);
    setKeyDraftInput('');
  };

  const handleAdoptDiscoveredKey = () => {
    const discovered = localServer?.publicKeyReadable
      ? localServer.serverPublicKey?.trim()
      : '';
    if (!discovered) return;
    setEditingKey(false);
    setKeyDraftInput('');
    setDraft((prev) => ({ ...prev, serverPublicKey: discovered }));
  };

  const handleSave = async () => {
    const stagedKey = editingKey ? keyDraftInput.trim() : '';
    const effectiveDraft: FormDraft = stagedKey
      ? { ...draft, serverPublicKey: stagedKey }
      : draft;
    const eff = resolveEffectiveServers(effectiveDraft, localServer);
    const originRes = resolveEffectiveOrigins(
      effectiveDraft.customOrigins,
      siteFrontendOrigin,
    );

    const missing: string[] = [];
    if (effectiveDraft.enabled) {
      if (!originRes.valid || originRes.origins.length === 0) {
        missing.push(
          intl.formatMessage({
            id: 'pages.webClientSettings.section.entry',
            defaultMessage: 'Allowed Origins',
          }),
        );
      }
      if (!isValidWsUrl(eff.idServerUrl)) {
        missing.push(
          intl.formatMessage({
            id: 'pages.webClientSettings.idServerUrl',
            defaultMessage: 'ID Server (hbbs)',
          }),
        );
      }
      if (!isValidWsUrl(eff.relayServerUrl)) {
        missing.push(
          intl.formatMessage({
            id: 'pages.webClientSettings.relayServerUrl',
            defaultMessage: 'Relay Server (hbbr)',
          }),
        );
      }
      if (!isValidServerPublicKey(eff.serverPublicKey)) {
        missing.push(
          intl.formatMessage({
            id: 'pages.webClientSettings.serverPublicKey',
            defaultMessage: 'Server Public Key',
          }),
        );
      }
    }
    if (!validateIceServersText(effectiveDraft.iceServers).valid) {
      missing.push(
        intl.formatMessage({
          id: 'pages.webClientSettings.rtc.iceField',
          defaultMessage: 'ICE Server List (Optional)',
        }),
      );
    }
    if (missing.length > 0) {
      messageApi.error(
        intl.formatMessage(
          {
            id: 'pages.webClientSettings.saveIncomplete',
            defaultMessage: 'Please complete valid values for: {fields}',
          },
          { fields: missing.join(' / ') },
        ),
      );
      return;
    }

    const saveStartVersion = draftVersionRef.current;
    setSaving(true);
    try {
      const updated = await updateWebClientSettings({
        enabled: effectiveDraft.enabled,
        webrtcEnabled: effectiveDraft.webrtcEnabled,
        iceServers: effectiveDraft.iceServers.trim(),
        allowedOrigin: effectiveDraft.customOrigins.join('\n'),
        idServerUrl: eff.idServerUrl.trim(),
        relayServerUrl: eff.relayServerUrl.trim(),
        serverPublicKey: eff.serverPublicKey.trim(),
      });

      const nextDraft: FormDraft = {
        ...effectiveDraft,
        enabled: Boolean(updated.enabled),
        webrtcEnabled: Boolean(updated.webrtcEnabled),
        iceServers: updated.iceServers ?? effectiveDraft.iceServers.trim(),
        idServerUrl: updated.idServerUrl || eff.idServerUrl.trim(),
        relayServerUrl: updated.relayServerUrl || eff.relayServerUrl.trim(),
        serverPublicKey: updated.serverPublicKey || eff.serverPublicKey.trim(),
      };
      baselineDraftRef.current = nextDraft;
      clearP2pProbe();
      setSavedSnapshot(buildPersistedSignature(nextDraft, localServer));
      const draftUnchanged = draftVersionRef.current === saveStartVersion;
      if (draftUnchanged) {
        setDraftState(nextDraft);
        setEditingKey(false);
        setKeyDraftInput('');
      }
      messageApi.success(
        intl.formatMessage({
          id: 'pages.webClientSettings.saveSuccess',
          defaultMessage: 'Web client configuration saved successfully',
        }),
      );
      if (draftUnchanged) {
        void runProbe({
          targetDraft: nextDraft,
          discoverLocal: true,
          deviceUuid: devicePicker.selectedDeviceUuidRef.current,
          notifyOnError: true,
        });
      }
    } catch (error: unknown) {
      const issues = (
        error as {
          response?: { data?: { issues?: API.WebClientSettingsIssue[] } };
        }
      )?.response?.data?.issues;
      if (Array.isArray(issues) && issues.length > 0) {
        messageApi.error(
          issues
            .map((item) =>
              intl.formatMessage({
                id: `pages.webClientSettings.validation.${item.field}`,
                defaultMessage: item.message,
              }),
            )
            .join('; '),
        );
      } else {
        messageApi.error(
          intl.formatMessage({
            id: 'pages.webClientSettings.saveFailed',
            defaultMessage: 'Failed to save web client configuration',
          }),
        );
      }
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  const effServers = resolveEffectiveServers(draft, localServer);
  const fallbackViewer: API.WebClientViewerPermissions = {
    canConnect: access.canWebClientConnect,
    canFileTransfer: access.canWebClientFileTransfer,
    canViewCamera: access.canWebClientViewCamera,
    canManageRoles: access.isSuperAdmin,
  };
  const viewer: API.WebClientViewerPermissions =
    !probeFailed && probeResult?.viewer ? probeResult.viewer : fallbackViewer;
  const trimmedIdUrl = effServers.idServerUrl.trim();
  const deviceMatchesDraftServer =
    Boolean(trimmedIdUrl) && probeResult?.idServer?.url === trimmedIdUrl;
  const matchedDeviceProbe =
    !probeFailed &&
    deviceMatchesDraftServer &&
    devicePicker.selectedDeviceUuid &&
    probeResult?.device?.uuid === devicePicker.selectedDeviceUuid
      ? probeResult.device
      : undefined;
  const deviceEval = useMemo(
    () =>
      evaluateTargetDevice(
        matchedDeviceProbe,
        devicePicker.selectedDeviceItem,
        viewer.canConnect,
      ),
    [matchedDeviceProbe, devicePicker.selectedDeviceItem, viewer.canConnect],
  );
  const derived = useMemo(
    () =>
      deriveRouteState({
        draft,
        effServers,
        siteFrontendOrigin,
        browserOrigin,
        secureContext,
        probing,
        probeFailed,
        probeResult,
        gatewayProbe,
        deviceEval,
      }),
    [
      draft,
      effServers,
      siteFrontendOrigin,
      browserOrigin,
      secureContext,
      probing,
      probeFailed,
      probeResult,
      gatewayProbe,
      deviceEval,
    ],
  );

  const iceValidation = useMemo(
    () => validateIceServersText(draft.iceServers),
    [draft.iceServers],
  );
  const currentSignature = buildPersistedSignature(
    editingKey && keyDraftInput.trim()
      ? { ...draft, serverPublicKey: keyDraftInput.trim() }
      : draft,
    localServer,
  );
  const isDirty = currentSignature !== savedSnapshot;
  const isLocalMode =
    draft.serverMode === 'local' && Boolean(localServer?.available);
  const discoveredKeyTrimmed = localServer?.publicKeyReadable
    ? localServer.serverPublicKey?.trim() || ''
    : '';
  const discoveredKeyMismatch = Boolean(
    isLocalMode &&
      discoveredKeyTrimmed &&
      draft.serverPublicKey.trim() &&
      discoveredKeyTrimmed !== draft.serverPublicKey.trim(),
  );
  const keyLocked = Boolean(
    isLocalMode &&
      discoveredKeyTrimmed &&
      (!draft.serverPublicKey.trim() ||
        discoveredKeyTrimmed === draft.serverPublicKey.trim()),
  );
  const viewerDisplayName =
    initialState?.currentUser?.display_name ||
    initialState?.currentUser?.name ||
    '';

  const runP2pProbe = useCallback(async () => {
    const targetId = devicePicker.selectedDeviceItem?.id?.trim();
    const serverKey = effServers.serverPublicKey.trim();
    if (!targetId || !serverKey || !draft.enabled || !draft.webrtcEnabled) {
      return;
    }
    const seq = ++p2pProbeSeqRef.current;
    p2pAbortRef.current?.abort();
    const controller = new AbortController();
    p2pAbortRef.current = controller;
    setP2pProbing(true);
    try {
      const parsedIce = validateIceServersText(draft.iceServers).valid
        ? parseIceServersText(draft.iceServers)
        : undefined;
      const result = await probeWebRtcHandshake({
        targetId,
        serverPublicKey: serverKey,
        iceServers: parsedIce,
        origin: browserOrigin,
        signal: controller.signal,
      });
      if (!mountedRef.current || seq !== p2pProbeSeqRef.current) return;
      if (result.code !== 'aborted') {
        setP2pProbe(result);
      }
    } catch {
      if (!mountedRef.current || seq !== p2pProbeSeqRef.current) return;
      setP2pProbe({
        status: 'error',
        code: 'gateway_error',
        totalLatencyMs: null,
        answerLatencyMs: null,
        localIceCount: 0,
        remoteIceCount: 0,
      });
    } finally {
      if (mountedRef.current && seq === p2pProbeSeqRef.current) {
        setP2pProbing(false);
      }
    }
  }, [
    browserOrigin,
    devicePicker.selectedDeviceItem,
    draft.enabled,
    draft.iceServers,
    draft.webrtcEnabled,
    effServers.serverPublicKey,
  ]);

  return {
    browserOrigin,
    secureContext,
    loading,
    saving,
    probing,
    loadFailed,
    siteFrontendOrigin,
    draft,
    setDraft,
    iceValidation,
    newOriginInput,
    setNewOriginInput,
    originError,
    setOriginError,
    editingKey,
    setEditingKey,
    keyDraftInput,
    setKeyDraftInput,
    nginxOpen,
    setNginxOpen,
    devices: devicePicker.devices,
    devicesLoading: devicePicker.devicesLoading,
    selectedDeviceUuid: devicePicker.selectedDeviceUuid,
    selectedDeviceItem: devicePicker.selectedDeviceItem,
    localServer,
    probeResult,
    gatewayProbe,
    iceProbe,
    iceProbing,
    p2pProbe,
    p2pProbing,
    effServers,
    viewer,
    viewerDisplayName,
    deviceEval,
    derived,
    isDirty,
    isLocalMode,
    keyLocked,
    discoveredKeyMismatch,
    loadAll,
    runProbe,
    runIceProbe,
    clearIceProbe,
    runP2pProbe,
    clearP2pProbe,
    handleSearchDevices: devicePicker.handleSearchDevices,
    handleDevicePopupScroll: devicePicker.handleDevicePopupScroll,
    handleSelectDevice,
    handleAddOrigin,
    handleRemoveOrigin,
    handleRestoreSiteDefault,
    handleStartEditKey,
    handleKeyChange,
    handleKeyBlur,
    handleAdoptDiscoveredKey,
    markServerModeTouched,
    handleSave,
  };
}
