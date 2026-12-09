import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_INPUT_MAPPING,
  type InputMapping,
  mapInput,
} from '@/features/web-client/input/mapping';
import type { SessionCommand } from '@/features/web-client/worker/contract';
import { AdvancedDialogs, useAdvancedTools } from '../advanced-tools';
import {
  FilePanel,
  type FilePanelHandle,
  type FilePanelStatus,
} from '../files';
import { deriveSessionNoticeSummary } from '../hooks/session-control-feedback';
import { useSessionDisplayMedia } from '../hooks/useSessionDisplayMedia';
import { useSessionInputClipboard } from '../hooks/useSessionInputClipboard';
import {
  type EnabledWebClientConfig,
  type SessionLifecycleBridge,
  useSessionLifecycle,
} from '../hooks/useSessionLifecycle';
import { QualityMonitor } from '../quality-monitor';
import { ScreenKeyboard, type ScreenKeyboardHandle } from '../screen-keyboard';
import styles from '../styles/workspace.less';
import { FileDialog } from '../toolbar';
import type {
  FloatingCameraStatus,
  IslandDockEdge,
  SessionTabSummary,
  TextFn,
  ToolName,
} from '../types';
import { readIslandDock } from '../use-island-dock';
import { ConnectionStage } from './ConnectionStage';
import {
  FloatingCameraDialog,
  type FloatingCameraDialogHandle,
} from './FloatingCameraDialog';
import { RestartConfirmModal } from './RestartConfirmModal';
import { SessionDockTools } from './SessionDockTools';
import { SessionOverlays } from './SessionOverlays';

export interface RemoteSessionPaneHandle {
  connect(
    targetId: string,
    options?: {
      deviceName?: string;
      forceRelay?: boolean;
      mode?: 'desktop' | 'camera';
    },
  ): Promise<void>;
  disconnect(): void;
  isReady(): boolean;
  releaseInput(): void;
  hasPendingRecording(): boolean;
  waitForRecordingSettled(): Promise<void>;
}

export const RemoteSessionPane = forwardRef<
  RemoteSessionPaneHandle,
  {
    visible: boolean;
    initialTargetId?: string;
    initialDeviceName?: string;
    autoStart?: boolean;
    forceRelay?: boolean;
    sessionMode?: 'desktop' | 'camera';
    topInset?: number;
    generationRef?: React.MutableRefObject<number>;
    configuration: EnabledWebClientConfig;
    account?: string;
    canConnect: boolean;
    canFileTransfer: boolean;
    canViewCamera?: boolean;
    deviceCanViewCamera?: boolean;
    preferWebRtc: boolean;
    surfaceRef: React.RefObject<HTMLElement | null>;
    fullscreen: boolean;
    onNewSession?: () => void;
    onBackToLobby?: () => void;
    onDisconnected?: () => void;
    onReadyChange?: (ready: boolean) => void;
    onErrorChange?: (error: string) => void;
    onSummaryChange?: (summary: SessionTabSummary) => void;
    text: TextFn;
  }
>(function RemoteSessionPane(
  {
    visible,
    initialTargetId = '',
    initialDeviceName,
    autoStart = false,
    forceRelay = false,
    sessionMode,
    topInset = 0,
    generationRef,
    configuration,
    account,
    canConnect,
    canFileTransfer,
    canViewCamera = false,
    deviceCanViewCamera,
    preferWebRtc,
    surfaceRef,
    fullscreen,
    onNewSession,
    onBackToLobby,
    onDisconnected,
    onReadyChange,
    onErrorChange,
    onSummaryChange,
    text,
  },
  ref,
) {
  const noticesId = `${useId()}-notices`;
  const [tool, setTool] = useState<ToolName>();
  const [dockEdge, setDockEdge] = useState<IslandDockEdge>(
    () => readIslandDock().edge,
  );
  const [fileOpen, setFileOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStatus, setCameraStatus] =
    useState<FloatingCameraStatus>('idle');
  const [noticesOpen, setNoticesOpen] = useState(false);
  const [fileStatus, setFileStatus] = useState<FilePanelStatus>({
    state: 'idle',
    legacy: false,
    error: '',
    busy: false,
  });

  const noticesElement = useRef<HTMLDivElement>(null);
  const files = useRef<FilePanelHandle>(null);
  const cameraDialogRef = useRef<FloatingCameraDialogHandle>(null);
  const screenKeyboard = useRef<ScreenKeyboardHandle>(null);
  const workerRef = useRef<Worker | undefined>(undefined);
  const internalGeneration = useRef(0);
  const generation = generationRef ?? internalGeneration;
  const sessionModeRef = useRef<'desktop' | 'camera' | undefined>(sessionMode);
  const displayEpoch = useRef(0);
  const inputMappingRef = useRef<InputMapping>(DEFAULT_INPUT_MAPPING);
  const bridgeRef = useRef<SessionLifecycleBridge>(
    {} as SessionLifecycleBridge,
  );
  const displayActionBridge = useRef({
    beforeAction: () => {},
    releaseForSwitch: () => {},
  });

  const post = useCallback(
    (message: SessionCommand, owner?: number) => {
      if (
        sessionModeRef.current === 'camera' &&
        (message.type === 'input' ||
          message.type === 'text' ||
          message.type === 'raw-input')
      )
        return;
      workerRef.current?.postMessage({
        ...message,
        ...(message.type === 'input'
          ? { input: mapInput(message.input, inputMappingRef.current) }
          : {}),
        generation: owner ?? generation.current,
        displayGeneration: displayEpoch.current,
      });
    },
    [generation],
  );

  const lifecycle = useSessionLifecycle({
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
    canViewCamera,
    preferWebRtc,
    onDisconnected,
    text,
  });

  const displayMedia = useSessionDisplayMedia({
    post,
    generation,
    displayEpoch,
    connected: lifecycle.connected,
    visible,
    inputAllowed: lifecycle.inputAllowed,
    configurationEnabled: !!configuration?.enabled,
    id: lifecycle.id,
    setError: lifecycle.setError,
    onBeforeDisplayAction: () => displayActionBridge.current.beforeAction(),
    onReleaseInputForSwitch: () =>
      displayActionBridge.current.releaseForSwitch(),
    onFrameRendered: lifecycle.onFrameRendered,
  });

  const advanced = useAdvancedTools(post, () => generation.current, {
    recording: () =>
      lifecycle.connected &&
      lifecycle.permissions.recording &&
      displayMedia.displayReady &&
      !!configuration?.enabled,
    audio: () =>
      lifecycle.connected &&
      lifecycle.permissions.audio &&
      !!configuration?.enabled,
    connected: () => lifecycle.connected && !!configuration?.enabled,
    display: () => displayEpoch.current,
  });

  const closeTool = useCallback(() => setTool(undefined), []);

  const inputClipboard = useSessionInputClipboard({
    post,
    generation,
    displayEpoch,
    inputMappingRef,
    screenKeyboardRef: screenKeyboard,
    surfaceRef,
    canvas: displayMedia.canvas,
    cursorRenderer: displayMedia.cursorRenderer,
    display: displayMedia.display,
    displayReady: displayMedia.displayReady,
    connected: lifecycle.connected,
    visible,
    inputAllowed: lifecycle.inputAllowed,
    readOnly: lifecycle.readOnly,
    permissions: lifecycle.permissions,
    configurationEnabled: !!configuration?.enabled,
    setError: lifecycle.setError,
    onCloseTool: closeTool,
    onStopAudio: displayMedia.stopAudio,
    onEndCall: advanced.endCall,
    setViewport: displayMedia.setViewport,
    viewportRef: displayMedia.viewportRef,
    text,
  });

  displayActionBridge.current = {
    beforeAction: () => {
      inputClipboard.cancelPaste();
      inputClipboard.releaseInput();
      inputClipboard.cancelTouch();
      inputClipboard.releaseModifiers();
    },
    releaseForSwitch: () => {
      inputClipboard.releaseInput();
      inputClipboard.releaseModifiers();
    },
  };

  bridgeRef.current = {
    handleFileEvent: (message) => files.current?.handle(message),
    handleAdvancedEvent: (message) => advanced.handle(message),
    handleMediaEvent: (message, acceptsFrames, instance) =>
      displayMedia.handleMediaWorkerEvent(
        message,
        acceptsFrames,
        instance,
        inputClipboard.releaseModifiers,
      ),
    handleClipboardEvent: (message) =>
      inputClipboard.handleClipboardWorkerEvent(message),
    setAudioSupported: displayMedia.setAudioSupported,
    applyPeerDisplay: displayMedia.applyPeerDisplay,
    enterDisplayTransition: displayMedia.enterDisplayTransition,
    setClipboardConnected: (isConn) => {
      inputClipboard.clipboardContext.current.connected = isConn;
    },
    setClipboardAllowedFromPermissions: (permitted) => {
      inputClipboard.clipboardContext.current.allowed =
        permitted && inputClipboard.clipboardEnabledRef.current && visible;
    },
    getClipboardGenerationAndEnabled: () => ({
      clipboardGeneration: inputClipboard.clipboardEpoch.current,
      enabled: inputClipboard.clipboardEnabledRef.current,
    }),
    resetClipboard: inputClipboard.resetClipboard,
    cancelPaste: inputClipboard.cancelPaste,
    releaseKeyboardCapture: inputClipboard.releaseKeyboardCapture,
    closeShortcutGuide: inputClipboard.closeShortcutGuide,
    releaseModifiers: inputClipboard.releaseModifiers,
    releaseInput: inputClipboard.releaseInput,
    disposeInput: inputClipboard.disposeInput,
    setKeyboardOpen: inputClipboard.setKeyboardOpen,
    setClipboardFallback: inputClipboard.setClipboardFallback,
    stopAudio: displayMedia.stopAudio,
    endCall: advanced.endCall,
    resetAdvanced: advanced.reset,
    disposeFiles: () => files.current?.dispose(),
    initCursorRenderer: displayMedia.initCursorRenderer,
    resetMediaOnConnect: displayMedia.resetOnConnect,
    resetMediaOnDisconnect: displayMedia.resetOnDisconnect,
    resetMediaOnStateNotConnected: displayMedia.resetOnStateNotConnected,
    resetMediaOnSessionEnded: displayMedia.resetOnSessionEnded,
    clearDisplayStateOnUnmount: displayMedia.clearDisplayStateOnUnmount,
    resetShortcutGuideForConnect: inputClipboard.resetShortcutGuideForConnect,
    syncTouchViewport: inputClipboard.syncTouchViewport,
    clearUiOnDisconnect: () => {
      setTool(undefined);
      setNoticesOpen(false);
      setFileOpen(false);
      setCameraOpen(false);
      setCameraStatus('idle');
    },
    clearUiOnConnect: () => {
      setTool(undefined);
      setFileOpen(false);
      setCameraOpen(false);
      setCameraStatus('idle');
      setNoticesOpen(false);
    },
    openNotices: () => setNoticesOpen(true),
  };

  useImperativeHandle(ref, () => ({
    connect: lifecycle.connect,
    disconnect: () => lifecycle.disconnectInternal(false),
    isReady: () => lifecycle.readyRef.current,
    releaseInput: () => {
      inputClipboard.releaseInput();
      inputClipboard.releaseModifiers();
    },
    hasPendingRecording: advanced.hasPendingRecording,
    waitForRecordingSettled: advanced.waitForRecordingSettled,
  }));

  useEffect(() => {
    onReadyChange?.(lifecycle.ready);
  }, [lifecycle.ready, onReadyChange]);

  useEffect(() => {
    onErrorChange?.(lifecycle.error);
  }, [lifecycle.error, onErrorChange]);

  useEffect(() => {
    onSummaryChange?.({
      state: lifecycle.state,
      connected: lifecycle.connected,
      displayReady: displayMedia.displayReady,
      deviceName:
        lifecycle.deviceName || lifecycle.peerHostname || lifecycle.id,
      platform: lifecycle.peerPlatform,
      transport: lifecycle.activeTransport,
      webrtcRoute: lifecycle.webrtcRoute,
      rttMs: displayMedia.qualityReading.delay,
      fps: displayMedia.qualityReading.fps,
      unread: advanced.unread,
      recording: advanced.recording,
      recordSeconds: advanced.recordSeconds,
      callActive: ['preparing', 'requesting', 'active'].includes(
        advanced.callState,
      ),
      readOnly: !lifecycle.inputAllowed,
      privacyMode: lifecycle.privacyMode,
      hasError: !!lifecycle.error,
      reconnecting: lifecycle.reconnectState.active,
      cameraStatus,
    });
  }, [
    lifecycle.state,
    lifecycle.connected,
    displayMedia.displayReady,
    lifecycle.deviceName,
    lifecycle.peerHostname,
    lifecycle.peerPlatform,
    lifecycle.id,
    lifecycle.activeTransport,
    lifecycle.webrtcRoute,
    displayMedia.qualityReading.delay,
    displayMedia.qualityReading.fps,
    advanced.unread,
    advanced.recording,
    advanced.recordSeconds,
    advanced.callState,
    lifecycle.inputAllowed,
    lifecycle.privacyMode,
    lifecycle.error,
    lifecycle.reconnectState.active,
    cameraStatus,
    onSummaryChange,
  ]);

  useEffect(() => {
    if (!visible) lifecycle.setRestartModalOpen(false);
  }, [visible, lifecycle.setRestartModalOpen]);

  useEffect(() => {
    if (!noticesOpen) return;
    const dismiss = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Element &&
        !noticesElement.current?.contains(target) &&
        !target.closest(`[aria-controls="${noticesId}"]`)
      ) {
        setNoticesOpen(false);
      }
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [noticesOpen, noticesId]);

  useEffect(() => {
    if (lifecycle.error && lifecycle.activeSession) setNoticesOpen(true);
  }, [lifecycle.error, lifecycle.activeSession]);

  const chooseTool = (next: ToolName | undefined) => {
    if (next === 'input') inputClipboard.releaseKeyboardCapture();
    inputClipboard.releaseInput();
    inputClipboard.cancelPaste();
    inputClipboard.releaseVirtualKeyboard();
    setTool(next);
  };

  const openFiles = () => {
    if (!lifecycle.connected || !lifecycle.permissions.file || !canFileTransfer)
      return;
    chooseTool(undefined);
    setFileOpen(true);
  };

  const restoreCanvas = (ownedFocus: boolean) => {
    if (
      ownedFocus &&
      visible &&
      lifecycle.connected &&
      lifecycle.inputAllowed &&
      displayMedia.displayReady &&
      !document.hidden &&
      document.hasFocus()
    ) {
      displayMedia.canvas.current?.focus({ preventScroll: true });
    }
  };

  const canOpenFloatingCamera = Boolean(
    canViewCamera &&
      deviceCanViewCamera !== false &&
      (sessionModeRef.current ?? sessionMode) !== 'camera',
  );

  useEffect(() => {
    if (!canOpenFloatingCamera || !lifecycle.connected) {
      setCameraOpen(false);
      setCameraStatus('idle');
    }
  }, [canOpenFloatingCamera, lifecycle.connected]);

  const showCamera = () => {
    if (!lifecycle.connected || !canOpenFloatingCamera) return;
    chooseTool(undefined);
    setCameraOpen(true);
  };

  const toggleCamera = () => {
    if (!lifecycle.connected || !canOpenFloatingCamera) return;
    if (!cameraOpen) {
      showCamera();
    } else {
      setCameraOpen(false);
    }
  };

  const disconnectCamera = () => {
    cameraDialogRef.current?.disconnect();
    setCameraOpen(false);
    setCameraStatus('idle');
  };

  const closeFiles = (ownedFocus: boolean) => {
    setFileOpen(false);
    restoreCanvas(ownedFocus);
  };

  const closeCamera = (ownedFocus: boolean) => {
    setCameraOpen(false);
    restoreCanvas(ownedFocus);
  };

  const { hasNotices, noticeHasError, noticeLabel } =
    deriveSessionNoticeSummary({
      error: lifecycle.error,
      connected: lifecycle.connected,
      keyboardPermitted: lifecycle.permissions.keyboard,
      fileError: fileStatus.error,
      pasteStatus: inputClipboard.pasteStatus,
      privacyFeedback: lifecycle.privacyFeedback,
      privacyFeedbackIsError: lifecycle.privacyFeedbackIsError,
      blockInputFeedback: lifecycle.blockInputFeedback,
      text,
    });

  return (
    <div
      data-workspace
      hidden={!visible}
      className={styles.workspace}
      data-active-session={lifecycle.activeSession}
    >
      <div
        className={styles.screen}
        data-ready={lifecycle.connected && displayMedia.displayReady}
        data-view-style={displayMedia.viewStyle}
      >
        <canvas
          ref={displayMedia.canvas}
          tabIndex={
            lifecycle.connected && visible && lifecycle.inputAllowed ? 0 : -1
          }
          aria-label={text(
            'desktop',
            'Remote desktop. Focus to send keyboard and mouse input.',
          )}
          style={{
            maxWidth: displayMedia.viewStyle === 'fit' ? '100%' : 'none',
            maxHeight: displayMedia.viewStyle === 'fit' ? '100%' : 'none',
            width:
              displayMedia.viewStyle === 'original' && displayMedia.display
                ? displayMedia.display.width * displayMedia.viewport.scale
                : 'auto',
            height:
              displayMedia.viewStyle === 'original' && displayMedia.display
                ? displayMedia.display.height * displayMedia.viewport.scale
                : 'auto',
            touchAction: 'none',
            transform: `translate(${displayMedia.viewport.x}px, ${displayMedia.viewport.y}px) scale(${
              displayMedia.viewStyle === 'original'
                ? 1
                : displayMedia.viewport.scale
            })`,
          }}
        />
        <div
          ref={displayMedia.pointer}
          aria-hidden="true"
          className={styles.pointer}
        />

        {(!lifecycle.connected ||
          !displayMedia.displayReady ||
          lifecycle.displayTransitioning ||
          (!!lifecycle.windowsSessions &&
            lifecycle.windowsSessions.sessions.length > 1)) && (
          <ConnectionStage
            id={lifecycle.id}
            deviceName={lifecycle.deviceName || lifecycle.peerHostname}
            mode={sessionModeRef.current ?? sessionMode}
            state={lifecycle.state}
            activeSession={lifecycle.activeSession}
            displayReady={displayMedia.displayReady}
            displayTransitioning={lifecycle.displayTransitioning}
            windowsSessions={lifecycle.windowsSessions}
            windowsSessionMismatch={lifecycle.windowsSessionMismatch}
            reconnectState={lifecycle.reconnectState}
            onSelectWindowsSession={lifecycle.selectWindowsSession}
            onReconnectNow={lifecycle.reconnectNow}
            onCancelAutoReconnect={lifecycle.cancelAutoReconnect}
            activeTransport={lifecycle.activeTransport}
            webrtcRoute={lifecycle.webrtcRoute}
            attemptingWebRtc={lifecycle.attemptingWebRtc}
            password={lifecycle.password}
            onPasswordChange={lifecycle.setPassword}
            twoFactorCode={lifecycle.twoFactorCode}
            onTwoFactorChange={lifecycle.setTwoFactorCode}
            rememberPassword={lifecycle.rememberPassword}
            onRememberChange={lifecycle.setRememberPassword}
            credentialStatus={lifecycle.credentialStatus}
            account={account}
            error={lifecycle.error}
            onSubmitPassword={lifecycle.submitPassword}
            onSubmitTwoFactor={lifecycle.submitTwoFactor}
            onClearTwoFactorError={() => lifecycle.setError('')}
            onDisconnect={lifecycle.disconnect}
            onRetry={
              lifecycle.id
                ? () =>
                    void lifecycle.connect(lifecycle.id, {
                      deviceName: lifecycle.deviceName,
                      forceRelay: false,
                      mode: sessionModeRef.current,
                    })
                : undefined
            }
            onRetryRelay={
              lifecycle.id &&
              configuration.webrtcEnabled &&
              (sessionModeRef.current ?? sessionMode) !== 'camera'
                ? () =>
                    void lifecycle.connect(lifecycle.id, {
                      deviceName: lifecycle.deviceName,
                      forceRelay: true,
                      mode: sessionModeRef.current,
                    })
                : undefined
            }
            onBackToLobby={onBackToLobby}
            text={text}
          />
        )}
      </div>

      <RestartConfirmModal
        open={visible && lifecycle.restartModalOpen}
        deviceName={
          lifecycle.deviceName || lifecycle.peerHostname || lifecycle.id
        }
        deviceId={lifecycle.id}
        onCancel={() => lifecycle.setRestartModalOpen(false)}
        onConfirm={lifecycle.confirmRestartRemote}
        text={text}
      />

      <SessionDockTools
        generationKey={generation.current}
        noticesId={noticesId}
        visible={visible}
        sessionMode={sessionModeRef.current ?? sessionMode}
        tool={tool}
        onSelectTool={chooseTool}
        onCloseTool={closeTool}
        onOpenFiles={openFiles}
        onToggleCamera={canOpenFloatingCamera ? toggleCamera : undefined}
        onShowCamera={canOpenFloatingCamera ? showCamera : undefined}
        onDisconnectCamera={
          canOpenFloatingCamera ? disconnectCamera : undefined
        }
        onOpenScreenKeyboard={() => {
          chooseTool(undefined);
          inputClipboard.setKeyboardOpen(true);
        }}
        onOpenRestartModal={() => {
          setTool(undefined);
          lifecycle.setRestartModalOpen(true);
        }}
        onToggleFullscreen={inputClipboard.toggleFullscreen}
        onToggleNotices={() => setNoticesOpen((open) => !open)}
        onFocusCanvas={() => restoreCanvas(true)}
        onNewSession={onNewSession}
        fullscreen={fullscreen}
        canFileTransfer={canFileTransfer}
        fileOpen={fileOpen}
        fileStatus={fileStatus}
        cameraOpen={cameraOpen}
        cameraStatus={cameraStatus}
        noticesOpen={noticesOpen}
        hasNotices={hasNotices}
        noticeHasError={noticeHasError}
        noticeLabel={noticeLabel}
        topInset={topInset}
        dockEdge={dockEdge}
        onDockEdgeChange={setDockEdge}
        lifecycle={lifecycle}
        displayMedia={displayMedia}
        inputClipboard={inputClipboard}
        advanced={advanced}
        post={post}
        text={text}
      />

      <FileDialog
        open={fileOpen}
        target={lifecycle.id}
        onClose={closeFiles}
        status={fileStatus}
        onConnect={() => files.current?.connect()}
        onDisconnectFile={() => files.current?.disconnect()}
        text={text}
      >
        <FilePanel
          key={`files-${generation.current}`}
          ref={files}
          open={fileOpen}
          enabled={
            lifecycle.connected && lifecycle.permissions.file && canFileTransfer
          }
          parentGuid={lifecycle.grant.current.current()?.sessionGuid}
          post={post}
          text={text}
          onStatusChange={setFileStatus}
        />
      </FileDialog>

      {canOpenFloatingCamera && lifecycle.connected && (
        <FloatingCameraDialog
          key={`camera-${generation.current}`}
          ref={cameraDialogRef}
          open={cameraOpen}
          visible={visible}
          targetId={lifecycle.id}
          deviceName={lifecycle.deviceName || lifecycle.peerHostname}
          configuration={configuration}
          account={account}
          onMinimize={closeCamera}
          onClose={closeCamera}
          onRestoreFocus={() => restoreCanvas(true)}
          onStatusChange={setCameraStatus}
          text={text}
        />
      )}

      <ScreenKeyboard
        ref={screenKeyboard}
        open={inputClipboard.keyboardOpen}
        allowed={
          lifecycle.connected &&
          lifecycle.inputAllowed &&
          displayMedia.displayReady
        }
        reason={inputClipboard.inputReason}
        revision={[
          generation.current,
          displayEpoch.current,
          inputClipboard.inputMapping.reverseWheel,
          inputClipboard.inputMapping.swapButtons,
          inputClipboard.inputMapping.swapControlCommand,
        ].join(':')}
        send={(value) => {
          post({ type: 'input', input: value });
          return !!workerRef.current;
        }}
        sendText={(value) => post({ type: 'text', text: value })}
        onClose={(ownedFocus) => {
          inputClipboard.setKeyboardOpen(false);
          restoreCanvas(ownedFocus);
        }}
        text={text}
      />

      <AdvancedDialogs
        tools={advanced}
        connected={lifecycle.connected}
        audioAllowed={lifecycle.permissions.audio}
        onClose={(_, ownedFocus) => restoreCanvas(ownedFocus)}
        text={text}
      />

      {lifecycle.connected && displayMedia.qualityEnabled && (
        <QualityMonitor
          reading={displayMedia.qualityReading}
          sessionGuid={lifecycle.grant.current.current()?.sessionGuid}
          sampleGeneration={displayMedia.qualityGeneration}
          transport={lifecycle.activeTransport}
          webrtcRoute={lifecycle.webrtcRoute}
          transportFallback={lifecycle.transportFallback}
          format={advanced.format}
          display={displayMedia.display}
          ready={displayMedia.displayReady}
          onClose={() => {
            const ownedFocus =
              document.activeElement instanceof Element &&
              !!document.activeElement.closest('[data-quality-monitor]');
            displayMedia.setQualityEnabled(false);
            restoreCanvas(ownedFocus);
          }}
          text={text}
        />
      )}

      <SessionOverlays
        activeSession={lifecycle.activeSession}
        connected={lifecycle.connected}
        shortcutGuide={inputClipboard.shortcutGuide}
        onDismissShortcutGuide={inputClipboard.dismissShortcutGuide}
        stickyModifiers={inputClipboard.stickyModifiers}
        onClearStickyModifiers={inputClipboard.clearStickyModifiers}
        screenshotToast={displayMedia.screenshotToast}
        onClearScreenshotToast={displayMedia.clearScreenshotToast}
        clipboardEnabled={inputClipboard.clipboardEnabled}
        clipboardFallback={inputClipboard.clipboardFallback}
        onRetryClipboard={() => inputClipboard.clipboardSync.current?.retry()}
        advanced={advanced}
        noticesId={noticesId}
        noticesOpen={noticesOpen}
        noticesElement={noticesElement}
        onCloseNotices={() => setNoticesOpen(false)}
        pasteStatus={inputClipboard.pasteStatus}
        error={lifecycle.error}
        privacyFeedback={lifecycle.privacyFeedback}
        blockInputFeedback={lifecycle.blockInputFeedback}
        keyboardPermitted={lifecycle.permissions.keyboard}
        fileStatus={fileStatus}
        onOpenFiles={openFiles}
        text={text}
      />
    </div>
  );
});
