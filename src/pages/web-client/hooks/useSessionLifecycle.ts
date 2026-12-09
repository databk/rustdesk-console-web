import { useCallback, useEffect, useRef, useState } from 'react';
import type { KxVersion } from '@/features/web-client/core/crypto';
import { GrantLifecycle } from '@/features/web-client/core/grant-lifecycle';
import { DEFAULT_ICE_SERVERS } from '@/features/web-client/core/ice-config';
import { normalizeTargetId } from '@/features/web-client/core/profile';
import type { CredentialStatus } from '@/features/web-client/core/remembered-credentials';
import type {
  SessionState,
  WebRtcFallbackReason,
  WindowsSessionsInfo,
} from '@/features/web-client/core/session';
import type {
  SessionCommand,
  WorkerEvent,
} from '@/features/web-client/worker/contract';
import { createSessionWorker } from '@/features/web-client/worker/create-worker';
import { shutdownSessionWorker } from '@/features/web-client/worker/shutdown-worker';
import {
  isRtcBridgeMessage,
  MainThreadRtcHost,
  type RtcToWorkerMessage,
  type WebRtcRouteInfo,
} from '@/features/web-client/worker/webrtc-bridge';
import {
  createWebClientSession,
  endWebClientSession,
  handleWebClientAuthError,
  reportWebClientEvent,
  type WebClientConfiguration,
  webClientHttpStatus,
} from '@/services/rustdesk-console/webClient';
import type { TextFn } from '../types';
import { WebRtcSessionLifecycle } from '../webrtc-lifecycle';
import {
  type AutoReconnectState,
  evaluateAutoReconnect,
  FIRST_FRAME_TIMEOUT_MS,
  IDLE_AUTO_RECONNECT_STATE,
  isRecoverableReconnectError,
  MAX_AUTO_RECONNECT_ATTEMPTS,
} from './auto-reconnect';
import {
  resolveBlockInputReceipt,
  resolvePrivacyModeReceipt,
  type SessionLifecycleBridge,
} from './session-control-feedback';

export type { SessionLifecycleBridge };

export type EnabledWebClientConfig = Extract<
  WebClientConfiguration,
  { enabled: true }
>;

const DEFAULT_PERMISSIONS = {
  keyboard: true,
  clipboard: true,
  audio: true,
  file: true,
  recording: true,
  restart: true,
  blockInput: true,
  privacyMode: true,
};

export function useSessionLifecycle({
  workerRef,
  generation,
  post,
  bridgeRef,
  initialTargetId,
  initialDeviceName,
  autoStart,
  forceRelay,
  sessionModeRef,
  configuration,
  account,
  canConnect,
  canViewCamera = false,
  preferWebRtc,
  onDisconnected,
  text,
}: {
  workerRef: React.MutableRefObject<Worker | undefined>;
  generation: React.MutableRefObject<number>;
  post: (command: SessionCommand, owner?: number) => void;
  bridgeRef: React.MutableRefObject<SessionLifecycleBridge>;
  initialTargetId: string;
  initialDeviceName?: string;
  autoStart: boolean;
  forceRelay: boolean;
  sessionModeRef: React.MutableRefObject<'desktop' | 'camera' | undefined>;
  configuration: EnabledWebClientConfig;
  account?: string;
  canConnect: boolean;
  canViewCamera?: boolean;
  preferWebRtc: boolean;
  onDisconnected?: () => void;
  text: TextFn;
}) {
  const grant = useRef(new GrantLifecycle(endWebClientSession));
  const grantPending = useRef(false);
  const authCtx = useRef({ account, configuration, canConnect, canViewCamera });
  authCtx.current = { account, configuration, canConnect, canViewCamera };
  const textRef = useRef(text);
  textRef.current = text;
  const preferWebRtcRef = useRef(preferWebRtc);
  preferWebRtcRef.current = preferWebRtc;

  const [id, setId] = useState(initialTargetId);
  const [deviceName, setDeviceName] = useState(initialDeviceName);
  const [state, setState] = useState<SessionState>('idle');
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  readyRef.current = ready;
  const [error, setError] = useState('');

  const [kxVersion, setKxVersion] = useState<KxVersion>();
  const [activeTransport, setActiveTransport] = useState<'webrtc' | 'relay'>();
  const [transportFallback, setTransportFallback] =
    useState<WebRtcFallbackReason>();
  const [webrtcRoute, setWebRtcRoute] = useState<WebRtcRouteInfo>();
  const [attemptingWebRtc, setAttemptingWebRtc] = useState(false);

  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [rememberPassword, setRememberPassword] = useState(false);
  const [credentialStatus, setCredentialStatus] =
    useState<CredentialStatus>('none');

  const [peerVersion, setPeerVersion] = useState<string>();
  const [peerHostname, setPeerHostname] = useState<string>();
  const [peerPlatform, setPeerPlatform] = useState<string>();
  const [privacySupported, setPrivacySupported] = useState(false);
  const [sasEnabled, setSasEnabled] = useState(false);

  const [permissions, setPermissions] = useState(DEFAULT_PERMISSIONS);
  const [readOnly, setReadOnly] = useState(false);

  const [privacyMode, setPrivacyMode] = useState(false);
  const [privacyPending, setPrivacyPending] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState('');
  const [privacyFeedbackIsError, setPrivacyFeedbackIsError] = useState(false);
  const [blockInput, setBlockInput] = useState(false);
  const [blockInputFeedback, setBlockInputFeedback] = useState('');
  const [lockAfterEnd, setLockAfterEnd] = useState(false);
  const [restartModalOpen, setRestartModalOpen] = useState(false);
  const [displayTransitioning, setDisplayTransitioning] = useState(false);
  const [windowsSessions, setWindowsSessions] = useState<WindowsSessionsInfo>();
  const [windowsSessionMismatch, setWindowsSessionMismatch] = useState<{
    expected: number;
    current: number;
  }>();
  const [reconnectState, setReconnectState] = useState<AutoReconnectState>(
    IDLE_AUTO_RECONNECT_STATE,
  );

  const idRef = useRef(id);
  idRef.current = id;
  const deviceNameRef = useRef(deviceName);
  deviceNameRef.current = deviceName;
  const peerPlatformRef = useRef(peerPlatform);
  peerPlatformRef.current = peerPlatform;
  const readOnlyRef = useRef(readOnly);
  readOnlyRef.current = readOnly;
  const lastForceRelayRef = useRef(forceRelay);
  const wasConnectedRef = useRef(false);
  const userDisconnectedRef = useRef(false);
  const pendingWindowsSidRef = useRef<number | undefined>(undefined);
  const pendingWindowsSwitchGenRef = useRef(-1);
  const autoConfirmedWindowsGenRef = useRef(-1);
  const ignoredCloseGenRef = useRef(-1);
  const hasPendingWindowsPromptRef = useRef(false);
  const wasDisplayTransitioningRef = useRef(false);
  const pendingFailureEvalRef = useRef(false);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined,
  );
  const firstFrameTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const onFirstFrameTimeoutRef = useRef<(ownerGen: number) => void>(() => {});
  const connectRef = useRef<
    (
      targetId?: string,
      options?: {
        deviceName?: string;
        forceRelay?: boolean;
        mode?: 'desktop' | 'camera';
        isAutoReconnect?: boolean;
      },
    ) => Promise<void>
  >(async () => {});

  const rtcHost = useRef<MainThreadRtcHost | undefined>(undefined);
  const webrtcLifecycle = useRef<WebRtcSessionLifecycle | undefined>(undefined);
  if (!webrtcLifecycle.current) {
    webrtcLifecycle.current = new WebRtcSessionLifecycle();
  }
  const acceptsWebRtcRoute = useRef(false);
  const autoStarted = useRef(false);

  const connected = state === 'connected';
  const activeSession = !['idle', 'closed', 'failed'].includes(state);
  const activeSessionRef = useRef(activeSession);
  activeSessionRef.current = activeSession;
  const inputAllowed = permissions.keyboard && !readOnly;

  const clearFirstFrameTimer = useCallback(() => {
    clearTimeout(firstFrameTimerRef.current);
    firstFrameTimerRef.current = undefined;
  }, []);

  const armFirstFrameTimer = useCallback((ownerGen: number) => {
    if (firstFrameTimerRef.current !== undefined) return;
    firstFrameTimerRef.current = setTimeout(() => {
      firstFrameTimerRef.current = undefined;
      onFirstFrameTimeoutRef.current(ownerGen);
    }, FIRST_FRAME_TIMEOUT_MS);
  }, []);

  const clearWindowsSwitchState = useCallback(() => {
    pendingWindowsSidRef.current = undefined;
    pendingWindowsSwitchGenRef.current = -1;
    autoConfirmedWindowsGenRef.current = -1;
    hasPendingWindowsPromptRef.current = false;
    setWindowsSessionMismatch(undefined);
  }, []);

  const onFrameRendered = useCallback(() => {
    if (pendingWindowsSwitchGenRef.current === generation.current) return;
    clearFirstFrameTimer();
    reconnectAttemptRef.current = 0;
    wasDisplayTransitioningRef.current = false;
    clearWindowsSwitchState();
  }, [clearFirstFrameTimer, clearWindowsSwitchState, generation]);

  const clearAutoReconnect = useCallback((resetAttempts = true) => {
    clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = undefined;
    clearInterval(countdownTimerRef.current);
    countdownTimerRef.current = undefined;
    if (resetAttempts) reconnectAttemptRef.current = 0;
    setReconnectState(IDLE_AUTO_RECONNECT_STATE);
  }, []);

  const abortAutoReconnect = useCallback(() => {
    ignoredCloseGenRef.current = -1;
    clearFirstFrameTimer();
    clearAutoReconnect(true);
    wasConnectedRef.current = false;
    clearWindowsSwitchState();
    wasDisplayTransitioningRef.current = false;
  }, [clearAutoReconnect, clearFirstFrameTimer, clearWindowsSwitchState]);

  const scheduleAutoReconnect = useCallback(
    (errorCode: string) => {
      const decision = evaluateAutoReconnect({
        wasConnected: wasConnectedRef.current,
        switchingWindowsSession: pendingWindowsSidRef.current !== undefined,
        wasDisplayTransitioning: wasDisplayTransitioningRef.current,
        userDisconnected: userDisconnectedRef.current,
        canConnect: authCtx.current.canConnect,
        errorCode,
        attemptCount: reconnectAttemptRef.current,
        peerPlatform: peerPlatformRef.current,
      });
      if (!decision.shouldRetry) {
        abortAutoReconnect();
        return;
      }
      clearTimeout(reconnectTimerRef.current);
      clearInterval(countdownTimerRef.current);
      const nextAttempt = reconnectAttemptRef.current + 1;
      reconnectAttemptRef.current = nextAttempt;
      const deadline = Date.now() + decision.delayMs;
      setReconnectState({
        active: true,
        attempt: nextAttempt,
        maxAttempts: MAX_AUTO_RECONNECT_ATTEMPTS,
        remainingSeconds: Math.max(1, Math.ceil(decision.delayMs / 1000)),
        reason: decision.reason,
      });
      countdownTimerRef.current = setInterval(() => {
        const remainingMs = deadline - Date.now();
        setReconnectState((prev) =>
          prev.active
            ? {
                ...prev,
                remainingSeconds: Math.max(0, Math.ceil(remainingMs / 1000)),
              }
            : prev,
        );
      }, 250);
      reconnectTimerRef.current = setTimeout(() => {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = undefined;
        reconnectTimerRef.current = undefined;
        setReconnectState(IDLE_AUTO_RECONNECT_STATE);
        void connectRef.current(idRef.current, {
          deviceName: deviceNameRef.current,
          forceRelay: lastForceRelayRef.current,
          mode: sessionModeRef.current,
          isAutoReconnect: true,
        });
      }, decision.delayMs);
    },
    [abortAutoReconnect, sessionModeRef],
  );

  const cancelAutoReconnect = useCallback(() => {
    abortAutoReconnect();
  }, [abortAutoReconnect]);

  const reconnectNow = useCallback(() => {
    clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = undefined;
    clearInterval(countdownTimerRef.current);
    countdownTimerRef.current = undefined;
    setReconnectState(IDLE_AUTO_RECONNECT_STATE);
    void connectRef.current(idRef.current, {
      deviceName: deviceNameRef.current,
      forceRelay: lastForceRelayRef.current,
      mode: sessionModeRef.current,
      isAutoReconnect: true,
    });
  }, [sessionModeRef]);

  const selectWindowsSession = useCallback(
    (sid: number) => {
      hasPendingWindowsPromptRef.current = false;
      setWindowsSessionMismatch(undefined);
      post({ type: 'select-windows-session', sid });
    },
    [post],
  );

  const releaseGrant = useCallback(() => {
    grantPending.current = false;
    grant.current.cancel();
  }, []);

  const stopWebRtcStatusPoll = useCallback(() => {
    webrtcLifecycle.current?.stop();
  }, []);

  const clearTransportState = useCallback(() => {
    acceptsWebRtcRoute.current = false;
    setActiveTransport(undefined);
    setTransportFallback(undefined);
    setWebRtcRoute(undefined);
    setAttemptingWebRtc(false);
  }, []);

  const resetSecurityControls = useCallback(() => {
    setPrivacySupported(false);
    setPrivacyMode(false);
    setPrivacyPending(false);
    setPrivacyFeedback('');
    setPrivacyFeedbackIsError(false);
    setBlockInput(false);
    setBlockInputFeedback('');
    setLockAfterEnd(false);
  }, []);

  useEffect(() => {
    if (!connected) setRestartModalOpen(false);
  }, [connected]);

  const disconnectInternal = useCallback(
    (notify = false) => {
      userDisconnectedRef.current = true;
      pendingFailureEvalRef.current = false;
      abortAutoReconnect();
      setDisplayTransitioning(false);
      setWindowsSessions(undefined);
      const bridge = bridgeRef.current;
      stopWebRtcStatusPoll();
      bridge.setKeyboardOpen?.(false);
      bridge.releaseKeyboardCapture?.();
      bridge.closeShortcutGuide?.();
      resetSecurityControls();
      bridge.resetAdvanced?.();
      bridge.resetMediaOnDisconnect();
      bridge.cancelPaste?.();
      bridge.disposeFiles?.();
      bridge.releaseModifiers?.();
      bridge.clearUiOnDisconnect?.();
      bridge.setClipboardConnected?.(false);
      bridge.resetClipboard?.();
      bridge.releaseInput?.();
      ++generation.current;
      post({ type: 'disconnect' });
      setState('closed');
      setError('');
      setKxVersion(undefined);
      clearTransportState();
      setPassword('');
      setTwoFactorCode('');
      readOnlyRef.current = false;
      setReadOnly(false);
      releaseGrant();
      if (notify) onDisconnected?.();
    },
    [
      abortAutoReconnect,
      bridgeRef,
      clearTransportState,
      generation,
      onDisconnected,
      post,
      releaseGrant,
      resetSecurityControls,
      stopWebRtcStatusPoll,
    ],
  );

  const disconnect = useCallback(
    () => disconnectInternal(true),
    [disconnectInternal],
  );

  const connect = useCallback(
    async (
      targetId = id,
      options?: {
        deviceName?: string;
        forceRelay?: boolean;
        mode?: 'desktop' | 'camera';
        isAutoReconnect?: boolean;
      },
    ) => {
      if (
        !configuration?.enabled ||
        !readyRef.current ||
        !canConnect ||
        grantPending.current ||
        activeSessionRef.current
      )
        return;
      const isAutoReconnect = !!options?.isAutoReconnect;
      const preserveReadOnly = isAutoReconnect && readOnlyRef.current;
      ignoredCloseGenRef.current = -1;
      clearFirstFrameTimer();
      if (!isAutoReconnect) {
        clearAutoReconnect(true);
        userDisconnectedRef.current = false;
        wasConnectedRef.current = false;
        clearWindowsSwitchState();
        wasDisplayTransitioningRef.current = false;
      } else {
        clearAutoReconnect(false);
        hasPendingWindowsPromptRef.current = false;
        setWindowsSessionMismatch(undefined);
      }
      pendingFailureEvalRef.current = false;
      setDisplayTransitioning(false);
      setWindowsSessions(undefined);
      const bridge = bridgeRef.current;
      const context = authCtx.current;
      const nextForceRelay = options?.forceRelay ?? forceRelay;
      lastForceRelayRef.current = nextForceRelay;
      const nextMode =
        options && 'mode' in options ? options.mode : sessionModeRef.current;
      sessionModeRef.current = nextMode;
      if (nextMode === 'camera' && !context.canViewCamera) {
        setState('failed');
        setError('authorization');
        return;
      }
      let attempt = 0;
      try {
        setId(targetId.trim());
        setDeviceName(options?.deviceName);
        setPeerVersion(undefined);
        setPeerHostname(undefined);
        if (!isAutoReconnect) setPeerPlatform(undefined);
        const target = normalizeTargetId(targetId);
        grantPending.current = true;
        setId(target);
        bridge.cancelPaste?.();
        bridge.resetClipboard?.();
        ++generation.current;
        attempt = generation.current;
        bridge.resetShortcutGuideForConnect?.();
        bridge.resetMediaOnConnect();
        bridge.syncTouchViewport?.({ scale: 1, x: 0, y: 0 });
        setState('connecting');
        bridge.clearUiOnConnect?.();
        resetSecurityControls();
        setSasEnabled(false);
        readOnlyRef.current = preserveReadOnly;
        setReadOnly(preserveReadOnly);
        setKxVersion(undefined);
        clearTransportState();
        const willTryWebRtc = Boolean(
          nextMode !== 'camera' &&
            configuration.webrtcEnabled &&
            preferWebRtcRef.current &&
            !nextForceRelay,
        );
        acceptsWebRtcRoute.current = willTryWebRtc;
        setAttemptingWebRtc(willTryWebRtc);
        setError('');
        setPassword('');
        setTwoFactorCode('');
        setRememberPassword(false);
        setCredentialStatus('none');
        const authorized = await grant.current.acquire(() =>
          nextMode === 'camera'
            ? createWebClientSession(target, 'camera')
            : createWebClientSession(target),
        );
        const contextChanged =
          attempt !== generation.current ||
          context.account !== authCtx.current.account ||
          context.configuration !== authCtx.current.configuration ||
          !authCtx.current.canConnect;
        if (contextChanged) {
          if (authorized) grant.current.cancel();
          if (attempt === generation.current) grantPending.current = false;
          return;
        }
        const resolvedMode: 'desktop' | 'camera' =
          authorized?.kind === 'camera'
            ? 'camera'
            : authorized?.kind === 'desktop'
              ? 'desktop'
              : (nextMode ?? 'desktop');
        if (
          !authorized ||
          authorized.kind === 'file' ||
          (nextMode === 'camera' && !authCtx.current.canViewCamera) ||
          (resolvedMode === 'camera' && !authCtx.current.canViewCamera)
        ) {
          releaseGrant();
          clearTransportState();
          setState('failed');
          setError('authorization');
          return;
        }
        grantPending.current = false;
        sessionModeRef.current = resolvedMode;
        const effectiveTryWebRtc = willTryWebRtc && resolvedMode !== 'camera';
        if (!effectiveTryWebRtc) {
          acceptsWebRtcRoute.current = false;
          setAttemptingWebRtc(false);
        }
        const iceServers = effectiveTryWebRtc
          ? configuration.iceServers?.length
            ? configuration.iceServers
            : DEFAULT_ICE_SERVERS
          : undefined;
        post({
          type: 'connect',
          grant: authorized,
          origin: window.location.origin,
          profile: {
            ...(configuration.idServerUrl
              ? { idServerUrl: configuration.idServerUrl }
              : {}),
            ...(configuration.relayServerUrl
              ? { relayServerUrl: configuration.relayServerUrl }
              : {}),
            serverPublicKey: configuration.serverPublicKey,
            ...(iceServers ? { iceServers } : {}),
          },
          id: target,
          ...(account ? { account } : {}),
          ...(resolvedMode === 'camera' ? { mode: 'camera' as const } : {}),
          ...(preserveReadOnly ? { readOnly: true } : {}),
        });
        const clip = bridge.getClipboardGenerationAndEnabled?.();
        if (clip) {
          post({
            type: 'clipboard-context',
            clipboardGeneration: clip.clipboardGeneration,
            enabled: clip.enabled,
          });
        }
      } catch (cause) {
        if (attempt && attempt !== generation.current) return;
        grantPending.current = false;
        const status = webClientHttpStatus(cause);
        const code =
          status === 403
            ? 'authorization'
            : status === 401
              ? 'sessionExpired'
              : status === 429
                ? 'sessionLimit'
                : attempt
                  ? 'transport'
                  : 'configuration';
        setState('failed');
        setError(code);
        releaseGrant();
        if (attempt && code === 'transport') {
          scheduleAutoReconnect(code);
        } else {
          clearAutoReconnect(true);
        }
      }
    },
    [
      account,
      bridgeRef,
      canConnect,
      clearAutoReconnect,
      clearFirstFrameTimer,
      clearTransportState,
      clearWindowsSwitchState,
      configuration,
      forceRelay,
      generation,
      id,
      post,
      releaseGrant,
      resetSecurityControls,
      scheduleAutoReconnect,
      sessionModeRef,
    ],
  );
  connectRef.current = connect;

  useEffect(() => {
    if (autoStart && ready && !autoStarted.current && initialTargetId) {
      autoStarted.current = true;
      void connect(initialTargetId, {
        deviceName: initialDeviceName,
        forceRelay,
      });
    }
  }, [
    autoStart,
    ready,
    initialTargetId,
    initialDeviceName,
    forceRelay,
    connect,
  ]);

  useEffect(() => {
    if (!configuration?.enabled || !canConnect) return;
    bridgeRef.current.initCursorRenderer?.();
    let active = true;
    let acceptsFrames = false;
    setReady(false);
    setError('');
    setState('idle');
    setKxVersion(undefined);
    clearTransportState();
    const teardownEndedSession = (
      bridge: SessionLifecycleBridge,
      mediaEnded = true,
    ) => {
      stopWebRtcStatusPoll();
      bridge.closeShortcutGuide?.();
      bridge.resetAdvanced?.();
      if (mediaEnded) bridge.resetMediaOnSessionEnded();
      bridge.disposeFiles?.();
      bridge.releaseModifiers?.();
      bridge.setKeyboardOpen?.(false);
      resetSecurityControls();
      setKxVersion(undefined);
      clearTransportState();
      setPassword('');
      setTwoFactorCode('');
      releaseGrant();
    };
    onFirstFrameTimeoutRef.current = (ownerGen: number) => {
      if (!active || ownerGen !== generation.current) return;
      const bridge = bridgeRef.current;
      acceptsFrames = false;
      pendingFailureEvalRef.current = false;
      hasPendingWindowsPromptRef.current = false;
      setDisplayTransitioning(false);
      setWindowsSessions(undefined);
      bridge.setClipboardConnected?.(false);
      bridge.resetMediaOnStateNotConnected();
      bridge.resetClipboard?.();
      ++generation.current;
      ignoredCloseGenRef.current = generation.current;
      post({ type: 'disconnect' });
      setState('failed');
      setError('timeout');
      teardownEndedSession(bridge);
      scheduleAutoReconnect('timeout');
    };
    const pending = new AbortController();
    let created: Worker | undefined;
    void createSessionWorker(pending.signal)
      .then((instance) => {
        if (!active) {
          instance.terminate();
          return;
        }
        created = instance;
        workerRef.current = instance;
        const host = new MainThreadRtcHost(
          (msg: RtcToWorkerMessage, transfer?: Transferable[]) => {
            if (transfer?.length) instance.postMessage(msg, transfer);
            else instance.postMessage(msg);
          },
          undefined,
          (route) => {
            if (active && acceptsWebRtcRoute.current) setWebRtcRoute(route);
          },
        );
        rtcHost.current?.dispose();
        rtcHost.current = host;
        instance.onerror = () => {
          if (!active) return;
          ignoredCloseGenRef.current = -1;
          clearFirstFrameTimer();
          clearAutoReconnect(true);
          clearWindowsSwitchState();
          const bridge = bridgeRef.current;
          host.dispose();
          if (rtcHost.current === host) rtcHost.current = undefined;
          bridge.setClipboardConnected?.(false);
          setError('worker');
          setState('failed');
          setReady(false);
          bridge.resetClipboard?.();
          ++generation.current;
          bridge.disposeInput?.();
          instance.terminate();
          teardownEndedSession(bridge);
        };
        instance.onmessage = (event: MessageEvent<WorkerEvent>) => {
          if (active && isRtcBridgeMessage(event.data)) {
            host.handleMessage(event.data);
            return;
          }
          const message = event.data;
          const bridge = bridgeRef.current;
          if (
            active &&
            (message.type === 'record-chunk' || message.type === 'record-done')
          ) {
            bridge.handleAdvancedEvent?.(message);
            return;
          }
          if (
            !active ||
            (message.type !== 'ready' &&
              message.generation !== generation.current)
          ) {
            if (message.type === 'frame') message.frame.close();
            return;
          }
          if ('fileGeneration' in message) {
            bridge.handleFileEvent?.(message);
            return;
          }
          if (bridge.handleAdvancedEvent?.(message)) return;
          if (bridge.handleMediaEvent(message, acceptsFrames, instance)) return;
          if (bridge.handleClipboardEvent?.(message)) return;

          if (message.type === 'ready') {
            bridge.setAudioSupported?.(!!message.audioDecoder);
            setReady(message.secureContext && message.videoDecoder);
            if (!message.secureContext || !message.videoDecoder)
              setError('unsupported');
          } else if (message.type === 'transport-selected') {
            if (message.transport === 'webrtc') {
              const req = message.req;
              const ownerGen = message.generation;
              const guid = grant.current.current()?.sessionGuid;
              if (!guid) {
                if (req !== undefined) {
                  post(
                    {
                      type: 'transport-ack',
                      req,
                      ok: false,
                      code: 'authorization',
                    },
                    ownerGen,
                  );
                }
                return;
              }
              webrtcLifecycle.current?.startTakeover({
                guid,
                req,
                ownerGen,
                isCurrent: () =>
                  active &&
                  ownerGen === generation.current &&
                  grant.current.current()?.sessionGuid === guid,
                onConfirmed: () => {
                  setActiveTransport('webrtc');
                  setTransportFallback(undefined);
                },
                onAck: (ackReq, ackGen, ok, code) => {
                  post(
                    ok
                      ? { type: 'transport-ack', req: ackReq, ok: true }
                      : {
                          type: 'transport-ack',
                          req: ackReq,
                          ok: false,
                          code: code ?? 'transport',
                        },
                    ackGen,
                  );
                },
                onRevoked: (code) => {
                  disconnectInternal(false);
                  setState('failed');
                  setError(code);
                },
              });
            } else {
              acceptsWebRtcRoute.current = false;
              setActiveTransport('relay');
              setTransportFallback(message.fallbackReason);
              setWebRtcRoute(undefined);
              stopWebRtcStatusPoll();
            }
          } else if (message.type === 'native-auth') {
            const guid = grant.current.current()?.sessionGuid;
            if (guid)
              void reportWebClientEvent(guid, {
                event: message.succeeded
                  ? 'remote_auth_succeeded'
                  : 'remote_auth_failed',
              }).catch(() => {});
          } else if (message.type === 'state') {
            if (
              message.state === 'closed' &&
              message.generation === ignoredCloseGenRef.current
            ) {
              ignoredCloseGenRef.current = -1;
              return;
            }
            acceptsFrames = message.state === 'connected';
            bridge.setClipboardConnected?.(message.state === 'connected');
            if (message.state === 'connected') {
              wasConnectedRef.current = true;
            }
            if (message.state !== 'connected') {
              clearFirstFrameTimer();
              hasPendingWindowsPromptRef.current = false;
              bridge.resetMediaOnStateNotConnected();
              bridge.resetClipboard?.();
              setDisplayTransitioning(false);
              setWindowsSessions(undefined);
            }
            setState(message.state);
            if (message.state === 'failed') {
              pendingFailureEvalRef.current = true;
              bridge.resetClipboard?.();
              teardownEndedSession(bridge);
            } else if (message.state === 'closed') {
              pendingFailureEvalRef.current = false;
              bridge.resetClipboard?.();
              teardownEndedSession(bridge);
              if (
                pendingWindowsSidRef.current !== undefined &&
                !userDisconnectedRef.current
              ) {
                scheduleAutoReconnect('transport');
              }
            }
          } else if (message.type === 'display-transition') {
            setDisplayTransitioning(message.active);
            if (message.active) {
              clearFirstFrameTimer();
              wasDisplayTransitioningRef.current = true;
              bridge.releaseInput?.();
              bridge.releaseModifiers?.();
              bridge.cancelPaste?.();
              bridge.enterDisplayTransition();
            }
          } else if (message.type === 'windows-sessions') {
            const info = message.info;
            const targetSid = pendingWindowsSidRef.current;
            if (info && info.sessions.length > 1 && targetSid !== undefined) {
              const matched =
                info.currentSid === targetSid &&
                info.sessions.some((item) => item.sid === targetSid);
              if (matched) {
                pendingWindowsSwitchGenRef.current = -1;
                hasPendingWindowsPromptRef.current = false;
                setWindowsSessionMismatch(undefined);
                setWindowsSessions(undefined);
                if (autoConfirmedWindowsGenRef.current !== message.generation) {
                  autoConfirmedWindowsGenRef.current = message.generation;
                  post(
                    { type: 'select-windows-session', sid: targetSid },
                    message.generation,
                  );
                }
                armFirstFrameTimer(message.generation);
              } else {
                clearWindowsSwitchState();
                clearFirstFrameTimer();
                hasPendingWindowsPromptRef.current = true;
                setWindowsSessionMismatch({
                  expected: targetSid,
                  current: info.currentSid,
                });
                setWindowsSessions(info);
              }
            } else {
              const showsPrompt = Boolean(info && info.sessions.length > 1);
              hasPendingWindowsPromptRef.current = showsPrompt;
              if (showsPrompt) clearFirstFrameTimer();
              setWindowsSessions(info);
            }
          } else if (message.type === 'windows-session-switching') {
            clearFirstFrameTimer();
            pendingWindowsSidRef.current = message.sid;
            pendingWindowsSwitchGenRef.current = message.generation;
            autoConfirmedWindowsGenRef.current = -1;
            hasPendingWindowsPromptRef.current = false;
            setWindowsSessionMismatch(undefined);
            setWindowsSessions(undefined);
            armFirstFrameTimer(message.generation);
          } else if (message.type === 'credential-status') {
            setCredentialStatus(message.status);
          } else if (message.type === 'security') {
            setKxVersion(
              message.kxVersion === 0 || message.kxVersion === 1
                ? message.kxVersion
                : undefined,
            );
          } else if (message.type === 'error' || message.type === 'warning') {
            if (
              message.code === 'authorization' ||
              message.code === 'sessionExpired'
            ) {
              handleWebClientAuthError({
                response: {
                  status: message.code === 'sessionExpired' ? 401 : 403,
                },
              });
            }
            if (message.code === 'audio') bridge.stopAudio?.();
            setError(message.code);
            if (message.type === 'error' && pendingFailureEvalRef.current) {
              pendingFailureEvalRef.current = false;
              scheduleAutoReconnect(message.code);
            } else if (
              message.type === 'error' &&
              reconnectTimerRef.current !== undefined &&
              !isRecoverableReconnectError(message.code)
            ) {
              abortAutoReconnect();
            }
          } else if (message.type === 'permissions') {
            bridge.setClipboardAllowedFromPermissions?.(
              message.permissions.clipboard,
            );
            setPermissions({
              ...message.permissions,
              recording: message.permissions.recording !== false,
              restart: message.permissions.restart !== false,
              blockInput: message.permissions.blockInput !== false,
              privacyMode: message.permissions.privacyMode !== false,
            });
            if (!message.permissions.keyboard || !message.permissions.clipboard)
              bridge.cancelPaste?.();
            if (!message.permissions.keyboard) {
              bridge.releaseKeyboardCapture?.();
              bridge.closeShortcutGuide?.();
              bridge.releaseModifiers?.();
            }
            if (!message.permissions.audio) {
              bridge.stopAudio?.();
              bridge.endCall?.();
            }
            if (!message.permissions.clipboard) bridge.resetClipboard?.();
          } else if (message.type === 'privacy-mode-state') {
            const next = resolvePrivacyModeReceipt(message, textRef.current);
            if (next.privacyMode !== undefined)
              setPrivacyMode(next.privacyMode);
            setPrivacyPending(next.privacyPending);
            setPrivacyFeedback(next.feedback);
            setPrivacyFeedbackIsError(Boolean(next.feedbackIsError));
            if (next.openNotices) bridge.openNotices?.();
          } else if (message.type === 'block-input-state') {
            const next = resolveBlockInputReceipt(message, textRef.current);
            if (next.blockInput !== undefined) setBlockInput(next.blockInput);
            setBlockInputFeedback(next.feedback);
            if (next.openNotices) bridge.openNotices?.();
          } else if (message.type === 'peer') {
            setPeerVersion(message.peer.version || undefined);
            setPeerHostname(message.peer.hostname || undefined);
            setPeerPlatform(message.peer.platform || undefined);
            setPrivacySupported(Boolean(message.peer.features?.privacyMode));
            if (Object.hasOwn(message.peer, 'sasEnabled'))
              setSasEnabled(!!message.peer.sasEnabled);
            if (!bridge.applyPeerDisplay(message.peer)) return;
            if ((message.peer.displays?.length || 0) > 0) {
              setDisplayTransitioning(false);
              if (
                !hasPendingWindowsPromptRef.current &&
                (reconnectAttemptRef.current > 0 ||
                  pendingWindowsSidRef.current !== undefined)
              ) {
                armFirstFrameTimer(message.generation);
              }
            }
            setPassword('');
            setTwoFactorCode('');
            setError('');
          }
        };
      })
      .catch(() => {
        if (active) {
          bridgeRef.current.closeShortcutGuide?.();
          setError('worker');
          setState('failed');
        }
      });
    return () => {
      active = false;
      onFirstFrameTimeoutRef.current = () => {};
      ignoredCloseGenRef.current = -1;
      clearFirstFrameTimer();
      clearAutoReconnect(true);
      clearWindowsSwitchState();
      const bridge = bridgeRef.current;
      const hostToDispose = rtcHost.current;
      rtcHost.current = undefined;
      bridge.setClipboardConnected?.(false);
      bridge.resetClipboard?.();
      bridge.clearUiOnDisconnect?.();
      pending.abort();
      bridge.disposeInput?.();
      ++generation.current;
      if (created)
        shutdownSessionWorker(created, generation.current, hostToDispose);
      else hostToDispose?.dispose();
      workerRef.current = undefined;
      bridge.setClipboardFallback?.(false);
      bridge.clearDisplayStateOnUnmount();
      teardownEndedSession(bridge, false);
    };
  }, [configuration, account, canConnect]);

  const submitPassword = () => {
    if (!password) return;
    post({ type: 'password', password, remember: rememberPassword });
    setPassword('');
    setError('');
  };

  const submitTwoFactor = () => {
    const code = twoFactorCode.trim();
    if (!code) return;
    post({ type: '2fa', code });
    setTwoFactorCode('');
    setError('');
  };

  const forgetPassword = () => {
    setRememberPassword(false);
    post({ type: 'forget-password' });
  };

  const toggleReadOnly = (enabled: boolean) => {
    const bridge = bridgeRef.current;
    if (enabled) bridge.releaseKeyboardCapture?.();
    bridge.cancelPaste?.();
    bridge.releaseInput?.();
    bridge.releaseModifiers?.();
    bridge.setKeyboardOpen?.(false);
    post({ type: 'read-only', enabled });
    readOnlyRef.current = enabled;
    setReadOnly(enabled);
  };

  const togglePrivacyMode = (enabled: boolean) => {
    setPrivacyPending(true);
    setPrivacyFeedback('');
    setPrivacyFeedbackIsError(false);
    post({ type: 'privacy-mode', enabled });
  };

  const toggleBlockInput = (enabled: boolean) => {
    setBlockInputFeedback('');
    post({ type: 'block-input', enabled });
  };

  const toggleLockAfterEnd = (enabled: boolean) => {
    setLockAfterEnd(enabled);
    post({ type: 'lock-after-session-end', enabled });
  };

  const confirmRestartRemote = () => {
    setRestartModalOpen(false);
    post({ type: 'restart-remote' });
  };

  return {
    grant,
    id,
    deviceName,
    state,
    connected,
    activeSession,
    ready,
    readyRef,
    error,
    setError,
    kxVersion,
    activeTransport,
    transportFallback,
    webrtcRoute,
    attemptingWebRtc,
    password,
    setPassword,
    twoFactorCode,
    setTwoFactorCode,
    rememberPassword,
    setRememberPassword,
    credentialStatus,
    peerVersion,
    peerHostname,
    peerPlatform,
    privacySupported,
    sasEnabled,
    permissions,
    readOnly,
    inputAllowed,
    privacyMode,
    privacyPending,
    privacyFeedback,
    privacyFeedbackIsError,
    blockInput,
    blockInputFeedback,
    lockAfterEnd,
    restartModalOpen,
    setRestartModalOpen,
    displayTransitioning,
    windowsSessions,
    windowsSessionMismatch,
    reconnectState,
    onFrameRendered,
    selectWindowsSession,
    cancelAutoReconnect,
    reconnectNow,
    connect,
    disconnect,
    disconnectInternal,
    submitPassword,
    submitTwoFactor,
    forgetPassword,
    toggleReadOnly,
    togglePrivacyMode,
    toggleBlockInput,
    toggleLockAfterEnd,
    confirmRestartRemote,
  };
}
