import {
  CloseOutlined,
  DisconnectOutlined,
  MinusOutlined,
  PlayCircleOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons';
import { Button } from 'antd';
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { SessionState } from '@/features/web-client/core/session';
import type { hbb } from '@/features/web-client/protocol';
import type { SessionCommand } from '@/features/web-client/worker/contract';
import type { SessionLifecycleBridge } from '../hooks/session-control-feedback';
import { useSessionDisplayMedia } from '../hooks/useSessionDisplayMedia';
import {
  type EnabledWebClientConfig,
  useSessionLifecycle,
} from '../hooks/useSessionLifecycle';
import { LegacyEncryptionNotice } from '../legacy-notice';
import windowStyles from '../session-tools.less';
import styles from '../styles/floating-camera.less';
import type { FloatingCameraStatus, TextFn } from '../types';
import { useToolWindow } from '../use-tool-window';
import { CameraViewportOverlay } from './FloatingCameraOverlay';

export interface FloatingCameraDialogHandle {
  disconnect(): void;
}

interface CameraHeaderSnapshot {
  state: SessionState;
  connected: boolean;
  status: FloatingCameraStatus;
  kxVersion?: 0 | 1;
  displays: hbb.IDisplayInfo[];
  selectedDisplay: number;
}

const IDLE_SNAPSHOT: CameraHeaderSnapshot = {
  state: 'idle',
  connected: false,
  status: 'idle',
  displays: [],
  selectedDisplay: 0,
};

const WINDOW_DEFAULT_SIZE = { width: 480, height: 340 };
const WINDOW_MIN_SIZE = { width: 320, height: 240 };
const RESIZE_EDGES = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
const NOOP = () => {};

function useCameraStageFocus(
  panelRef: React.RefObject<HTMLElement | null>,
  stage: string,
  enabled: boolean,
  focusPrompt = false,
) {
  const committedStageRef = useRef(stage);
  const pendingStageRef = useRef<string | undefined>(undefined);

  if (
    stage !== committedStageRef.current &&
    enabled &&
    panelRef.current?.contains(document.activeElement)
  ) {
    pendingStageRef.current = stage;
  }

  useLayoutEffect(() => {
    const previous = committedStageRef.current;
    committedStageRef.current = stage;
    if (previous === stage || pendingStageRef.current !== stage) return;
    pendingStageRef.current = undefined;
    if (!enabled || !panelRef.current) return;
    const activeEl = document.activeElement;
    const focusLost =
      !activeEl ||
      activeEl === document.body ||
      activeEl === document.documentElement;
    if (!focusLost && !focusPrompt) return;
    const target =
      panelRef.current.querySelector<HTMLElement>(
        '[data-camera-overlay] input:not([type="checkbox"]):not(:disabled), [data-camera-overlay] [data-camera-autofocus]:not(:disabled)',
      ) ??
      panelRef.current.querySelector<HTMLElement>('[data-camera-minimize]');
    if (target && target !== activeEl) target.focus({ preventScroll: true });
  }, [panelRef, stage, enabled, focusPrompt]);
}

function useEscapeMinimizeGuard(
  panelRef: React.RefObject<HTMLElement | null>,
  open: boolean,
  onMinimize: (ownedFocus: boolean) => void,
  onRestoreFocus?: () => void,
) {
  const openRef = useRef(open);
  openRef.current = open;
  const onRestoreFocusRef = useRef(onRestoreFocus);
  onRestoreFocusRef.current = onRestoreFocus;
  const cleanupRef = useRef<(() => void) | undefined>(undefined);

  const clear = useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current = undefined;
  }, []);

  useEffect(() => clear, [clear]);

  return useCallback(
    (event: React.KeyboardEvent) => {
      event.stopPropagation();
      if (
        !openRef.current ||
        event.key !== 'Escape' ||
        event.nativeEvent.isComposing
      )
        return;
      event.preventDefault();
      if (event.repeat) return;

      const owned = Boolean(panelRef.current?.contains(document.activeElement));
      if (owned && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      clear();

      const swallowEscape = (nativeEvent: KeyboardEvent) => {
        if (nativeEvent.key !== 'Escape' && nativeEvent.code !== 'Escape')
          return false;
        nativeEvent.preventDefault();
        nativeEvent.stopImmediatePropagation();
        nativeEvent.stopPropagation();
        return true;
      };
      const onWindowKeyDown = (nativeEvent: KeyboardEvent) => {
        swallowEscape(nativeEvent);
      };
      const onWindowKeyUp = (nativeEvent: KeyboardEvent) => {
        if (!swallowEscape(nativeEvent)) return;
        clear();
        if (!owned || openRef.current) return;
        const activeEl = document.activeElement;
        if (
          !activeEl ||
          activeEl === document.body ||
          activeEl === document.documentElement ||
          panelRef.current?.contains(activeEl)
        ) {
          onRestoreFocusRef.current?.();
        }
      };
      const onVisibilityChange = () => {
        if (document.hidden) clear();
      };

      window.addEventListener('keydown', onWindowKeyDown, true);
      window.addEventListener('keyup', onWindowKeyUp, true);
      window.addEventListener('blur', clear);
      document.addEventListener('visibilitychange', onVisibilityChange);
      cleanupRef.current = () => {
        window.removeEventListener('keydown', onWindowKeyDown, true);
        window.removeEventListener('keyup', onWindowKeyUp, true);
        window.removeEventListener('blur', clear);
        document.removeEventListener('visibilitychange', onVisibilityChange);
      };

      onMinimize(false);
    },
    [panelRef, onMinimize, clear],
  );
}

function buildCameraOptions(displays: hbb.IDisplayInfo[], text: TextFn) {
  const seen = new Map<string, number>();
  return displays.map((item, value) => {
    const base =
      item.name || [item.x, item.y, item.width, item.height].join(':');
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return {
      key: count === 1 ? base : `${base}#${count}`,
      value,
      label: item.name || `${text('modeCamera', 'Camera')} ${value + 1}`,
    };
  });
}

function FloatingCameraSession({
  targetId,
  deviceName,
  visible,
  panelRef,
  configuration,
  account,
  onSnapshot,
  onStop,
  onCloseDialog,
  onRestart,
  actionsRef,
  text,
}: {
  targetId: string;
  deviceName?: string;
  visible: boolean;
  panelRef: React.RefObject<HTMLElement | null>;
  configuration: EnabledWebClientConfig;
  account?: string;
  onSnapshot: (snapshot: CameraHeaderSnapshot) => void;
  onStop: () => void;
  onCloseDialog: () => void;
  onRestart: () => void;
  actionsRef: React.MutableRefObject<{
    retry: () => void;
    selectDisplay: (index: number) => void;
  }>;
  text: TextFn;
}) {
  const workerRef = useRef<Worker | undefined>(undefined);
  const generation = useRef(0);
  const displayEpoch = useRef(0);
  const sessionModeRef = useRef<'desktop' | 'camera' | undefined>('camera');
  const bridgeRef = useRef<SessionLifecycleBridge>(
    {} as SessionLifecycleBridge,
  );

  const post = useCallback((message: SessionCommand, owner?: number) => {
    if (
      message.type === 'input' ||
      message.type === 'text' ||
      message.type === 'raw-input'
    )
      return;
    workerRef.current?.postMessage({
      ...message,
      generation: owner ?? generation.current,
      displayGeneration: displayEpoch.current,
    });
  }, []);

  const lifecycle = useSessionLifecycle({
    workerRef,
    generation,
    post,
    bridgeRef,
    initialTargetId: targetId,
    initialDeviceName: deviceName,
    autoStart: true,
    forceRelay: true,
    sessionModeRef,
    configuration,
    account,
    canConnect: true,
    canViewCamera: true,
    preferWebRtc: false,
    text,
  });

  const displayMedia = useSessionDisplayMedia({
    post,
    generation,
    displayEpoch,
    connected: lifecycle.connected,
    visible,
    inputAllowed: false,
    configurationEnabled: true,
    id: lifecycle.id,
    setError: lifecycle.setError,
    onBeforeDisplayAction: NOOP,
    onReleaseInputForSwitch: NOOP,
    onFrameRendered: lifecycle.onFrameRendered,
    pollMetrics: false,
    skipHiddenDraw: true,
  });

  bridgeRef.current = {
    handleMediaEvent: (message, acceptsFrames, instance) =>
      displayMedia.handleMediaWorkerEvent(
        message,
        acceptsFrames,
        instance,
        NOOP,
      ),
    applyPeerDisplay: displayMedia.applyPeerDisplay,
    enterDisplayTransition: displayMedia.enterDisplayTransition,
    resetMediaOnConnect: displayMedia.resetOnConnect,
    resetMediaOnDisconnect: displayMedia.resetOnDisconnect,
    resetMediaOnStateNotConnected: displayMedia.resetOnStateNotConnected,
    resetMediaOnSessionEnded: displayMedia.resetOnSessionEnded,
    clearDisplayStateOnUnmount: displayMedia.clearDisplayStateOnUnmount,
  };

  const retry = () => {
    if (!lifecycle.readyRef.current) {
      onRestart();
      return;
    }
    void lifecycle.connect(targetId, {
      deviceName,
      forceRelay: true,
      mode: 'camera',
    });
  };

  actionsRef.current = {
    retry,
    selectDisplay: displayMedia.selectDisplay,
  };

  const choosingWindowsSession =
    lifecycle.connected &&
    !!lifecycle.windowsSessions &&
    lifecycle.windowsSessions.sessions.length > 1;
  const showVideo =
    lifecycle.connected &&
    displayMedia.displayReady &&
    !lifecycle.displayTransitioning &&
    !choosingWindowsSession;

  const viewStage = showVideo
    ? 'video'
    : lifecycle.reconnectState.active
      ? 'reconnecting'
      : choosingWindowsSession
        ? 'windowsSession'
        : lifecycle.state === 'twoFactor'
          ? 'twoFactor'
          : lifecycle.state === 'authenticating' ||
              lifecycle.state === 'awaitingApproval'
            ? 'password'
            : lifecycle.state === 'failed' ||
                lifecycle.state === 'closed' ||
                (lifecycle.error && !lifecycle.connected)
              ? 'error'
              : 'connecting';

  const sessionStatus: FloatingCameraStatus =
    viewStage === 'error'
      ? 'idle'
      : viewStage === 'video'
        ? 'live'
        : viewStage === 'password' ||
            viewStage === 'twoFactor' ||
            viewStage === 'windowsSession'
          ? 'awaitingAuth'
          : 'connecting';

  useCameraStageFocus(
    panelRef,
    viewStage,
    visible,
    sessionStatus === 'awaitingAuth',
  );

  useEffect(() => {
    onSnapshot({
      state: lifecycle.state,
      connected: lifecycle.connected,
      status: sessionStatus,
      kxVersion: lifecycle.kxVersion,
      displays: displayMedia.displays,
      selectedDisplay: displayMedia.selectedDisplay,
    });
  }, [
    lifecycle.state,
    lifecycle.connected,
    sessionStatus,
    lifecycle.kxVersion,
    displayMedia.displays,
    displayMedia.selectedDisplay,
    onSnapshot,
  ]);

  return (
    <>
      <canvas
        ref={displayMedia.canvas}
        className={styles.canvas}
        hidden={!showVideo}
        aria-label={text('floatingCamera', 'Remote camera')}
      />
      {!showVideo && (
        <CameraViewportOverlay
          lifecycle={lifecycle}
          account={account}
          onStop={onStop}
          onCloseDialog={onCloseDialog}
          onRetry={retry}
          text={text}
        />
      )}
    </>
  );
}

function stopFileDrop(event: React.DragEvent) {
  const hasFiles =
    Array.from(event.dataTransfer?.types || []).includes('Files') ||
    (event.dataTransfer?.files?.length ?? 0) > 0;
  if (!hasFiles) return;
  event.preventDefault();
  if (event.type === 'dragover' && event.dataTransfer) {
    event.dataTransfer.dropEffect = 'none';
  }
}

function CameraDialogChrome({
  titleId,
  targetLabel,
  targetId,
  active,
  snapshot,
  dragControl,
  onToggleConnection,
  onMinimize,
  onClose,
  onSelectDisplay,
  text,
}: {
  titleId: string;
  targetLabel: string;
  targetId: string;
  active: boolean;
  snapshot: CameraHeaderSnapshot;
  dragControl: Record<string, unknown>;
  onToggleConnection: () => void;
  onMinimize: () => void;
  onClose: () => void;
  onSelectDisplay: (index: number) => void;
  text: TextFn;
}) {
  const connectToggleLabel = active
    ? text('floatingCameraDisconnect', 'Disconnect camera')
    : text('floatingCameraConnect', 'Connect camera');
  const cameraOptions = buildCameraOptions(snapshot.displays, text);
  const showSubbar =
    snapshot.state !== 'idle' ||
    (snapshot.connected && cameraOptions.length > 1) ||
    snapshot.kxVersion === 0;
  return (
    <>
      <header className={styles.header}>
        <button
          type="button"
          className={`${windowStyles.toolDrag} ${styles.dragHandle}`}
          aria-label={text('floatingCameraMove', 'Move camera window')}
          {...dragControl}
        >
          <VideoCameraOutlined aria-hidden="true" />
          <strong id={titleId}>{text('modeCamera', 'Camera')}</strong>
          <small title={targetLabel}>{targetLabel}</small>
        </button>
        <button
          type="button"
          title={connectToggleLabel}
          aria-label={connectToggleLabel}
          disabled={!active && !targetId}
          onClick={onToggleConnection}
        >
          {active ? <DisconnectOutlined /> : <PlayCircleOutlined />}
        </button>
        <button
          type="button"
          data-camera-minimize
          title={text('floatingCameraMinimize', 'Minimize camera window')}
          aria-label={text('floatingCameraMinimize', 'Minimize camera window')}
          onClick={onMinimize}
        >
          <MinusOutlined />
        </button>
        <button
          type="button"
          data-camera-close
          title={text('floatingCameraClose', 'Close camera window')}
          aria-label={text('floatingCameraClose', 'Close camera window')}
          onClick={onClose}
        >
          <CloseOutlined />
        </button>
      </header>
      {showSubbar && (
        <div className={styles.subbar}>
          {snapshot.state !== 'idle' && (
            <span
              className={styles.statusChip}
              data-connected={snapshot.connected}
              role="status"
            >
              {text(`state.${snapshot.state}`, snapshot.state)}
            </span>
          )}
          {snapshot.connected && cameraOptions.length > 1 && (
            <select
              className={styles.cameraSelect}
              aria-label={text('floatingCameraSelect', 'Select camera')}
              value={snapshot.selectedDisplay}
              onChange={(event) => onSelectDisplay(Number(event.target.value))}
            >
              {cameraOptions.map((item) => (
                <option key={item.key} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          )}
          {snapshot.kxVersion === 0 && <LegacyEncryptionNotice text={text} />}
        </div>
      )}
    </>
  );
}

export const FloatingCameraDialog = forwardRef<
  FloatingCameraDialogHandle,
  {
    open: boolean;
    visible: boolean;
    targetId: string;
    deviceName?: string;
    configuration: EnabledWebClientConfig;
    account?: string;
    onMinimize: (ownedFocus: boolean) => void;
    onClose: (ownedFocus: boolean) => void;
    onRestoreFocus?: () => void;
    onStatusChange?: (status: FloatingCameraStatus) => void;
    text: TextFn;
  }
>(function FloatingCameraDialog(
  {
    open,
    visible,
    targetId,
    deviceName,
    configuration,
    account,
    onMinimize,
    onClose,
    onRestoreFocus,
    onStatusChange,
    text,
  },
  ref,
) {
  const titleId = useId();
  const [sessionArmed, setSessionArmed] = useState(false);
  const [sessionNonce, setSessionNonce] = useState(0);
  const [snapshot, setSnapshot] = useState<CameraHeaderSnapshot>(IDLE_SNAPSHOT);
  const actionsRef = useRef({
    retry: NOOP,
    selectDisplay: (_index: number) => {},
  });
  const toolWindow = useToolWindow(
    open,
    WINDOW_DEFAULT_SIZE,
    WINDOW_MIN_SIZE,
    false,
    'right',
  );

  const cameraStatus: FloatingCameraStatus = sessionArmed
    ? snapshot.status
    : 'idle';
  const active = cameraStatus !== 'idle';

  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  useEffect(() => {
    onStatusChangeRef.current?.(cameraStatus);
  }, [cameraStatus]);

  useEffect(() => () => onStatusChangeRef.current?.('idle'), []);

  useEffect(() => {
    if (open) {
      toolWindow.panel.current
        ?.querySelector<HTMLButtonElement>('[data-camera-minimize]')
        ?.focus({ preventScroll: true });
    }
  }, [open, toolWindow.panel]);

  const stopSession = useCallback(() => {
    setSessionArmed(false);
    setSnapshot(IDLE_SNAPSHOT);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      disconnect: stopSession,
    }),
    [stopSession],
  );

  useCameraStageFocus(
    toolWindow.panel,
    sessionArmed ? 'armed' : 'idle',
    open && visible,
  );

  const handleKeyDown = useEscapeMinimizeGuard(
    toolWindow.panel,
    open,
    onMinimize,
    onRestoreFocus,
  );

  const restartSession = useCallback(() => {
    setSnapshot(IDLE_SNAPSHOT);
    setSessionNonce((nonce) => nonce + 1);
  }, []);

  const ownsFocus = () =>
    !!toolWindow.panel.current?.contains(document.activeElement);

  const handleMinimize = () => onMinimize(ownsFocus());
  const handleClose = () => {
    const owned = ownsFocus();
    stopSession();
    onClose(owned);
  };
  const handleToggleConnection = () => {
    if (active) {
      stopSession();
    } else if (sessionArmed) {
      actionsRef.current.retry();
    } else {
      setSessionArmed(true);
    }
  };

  return (
    <section
      ref={toolWindow.panel}
      className={`${windowStyles.toolDialog} ${styles.cameraDialog}`}
      style={toolWindow.style}
      {...toolWindow.events}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      data-camera-dialog
      hidden={!open}
      onKeyDown={handleKeyDown}
      onKeyUp={(event) => event.stopPropagation()}
      onDragOver={stopFileDrop}
      onDrop={stopFileDrop}
    >
      <CameraDialogChrome
        titleId={titleId}
        targetLabel={deviceName || targetId}
        targetId={targetId}
        active={active}
        snapshot={snapshot}
        dragControl={toolWindow.control()}
        onToggleConnection={handleToggleConnection}
        onMinimize={handleMinimize}
        onClose={handleClose}
        onSelectDisplay={(index) => actionsRef.current.selectDisplay(index)}
        text={text}
      />
      <div className={styles.viewport}>
        {sessionArmed ? (
          <FloatingCameraSession
            key={sessionNonce}
            targetId={targetId}
            deviceName={deviceName}
            visible={visible && open}
            panelRef={toolWindow.panel}
            configuration={configuration}
            account={account}
            onSnapshot={setSnapshot}
            onStop={stopSession}
            onCloseDialog={handleClose}
            onRestart={restartSession}
            actionsRef={actionsRef}
            text={text}
          />
        ) : (
          <div className={styles.overlay} data-camera-overlay>
            <div className={styles.overlayInner}>
              <span className={styles.idleIcon} aria-hidden="true">
                <VideoCameraOutlined />
              </span>
              <p className={styles.hintText}>
                {text(
                  'floatingCameraIdleHint',
                  'Connect over an independent encrypted relay channel to preview the remote camera without interrupting desktop control.',
                )}
              </p>
              <Button
                size="small"
                type="primary"
                data-camera-autofocus=""
                icon={<PlayCircleOutlined aria-hidden="true" />}
                disabled={!targetId}
                onClick={() => setSessionArmed(true)}
              >
                {text('floatingCameraConnect', 'Connect camera')}
              </Button>
            </div>
          </div>
        )}
      </div>
      {RESIZE_EDGES.map((edge) => (
        <button
          key={edge}
          type="button"
          className={windowStyles.toolResize}
          data-tool-resize={edge}
          aria-label={text('floatingCameraResize', 'Resize camera window')}
          tabIndex={edge === 'se' ? 0 : -1}
          {...toolWindow.control(edge)}
        />
      ))}
    </section>
  );
});
