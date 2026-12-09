import React from 'react';
import type { SessionCommand } from '@/features/web-client/worker/contract';
import type { AdvancedTools } from '../advanced-tools';
import type { FilePanelStatus } from '../files';
import { RESOLUTION_MESSAGES } from '../hooks/session-control-feedback';
import type { useSessionDisplayMedia } from '../hooks/useSessionDisplayMedia';
import type { useSessionInputClipboard } from '../hooks/useSessionInputClipboard';
import type { useSessionLifecycle } from '../hooks/useSessionLifecycle';
import { LegacyEncryptionNotice } from '../legacy-notice';
import { SessionToolbar } from '../toolbar';
import {
  formatTransportFallback,
  formatTransportHudBadge,
} from '../transport-display';
import type {
  FloatingCameraStatus,
  IslandDockEdge,
  SessionMode,
  TextFn,
  ToolName,
} from '../types';
import { IslandPanels } from './IslandPanels';

export function SessionDockTools({
  generationKey,
  noticesId,
  visible,
  sessionMode,
  tool,
  onSelectTool,
  onCloseTool,
  onOpenFiles,
  onToggleCamera,
  onShowCamera,
  onDisconnectCamera,
  onOpenScreenKeyboard,
  onOpenRestartModal,
  onToggleFullscreen,
  onToggleNotices,
  onFocusCanvas,
  onNewSession,
  fullscreen,
  canFileTransfer,
  fileOpen,
  fileStatus,
  cameraOpen,
  cameraStatus,
  noticesOpen,
  hasNotices,
  noticeHasError,
  noticeLabel,
  topInset,
  dockEdge,
  onDockEdgeChange,
  lifecycle,
  displayMedia,
  inputClipboard,
  advanced,
  post,
  text,
}: {
  generationKey: number;
  noticesId: string;
  visible: boolean;
  sessionMode?: SessionMode;
  tool?: ToolName;
  onSelectTool: (tool?: ToolName) => void;
  onCloseTool: () => void;
  onOpenFiles: () => void;
  onToggleCamera?: () => void;
  onShowCamera?: () => void;
  onDisconnectCamera?: () => void;
  onOpenScreenKeyboard: () => void;
  onOpenRestartModal: () => void;
  onToggleFullscreen: () => void;
  onToggleNotices: () => void;
  onFocusCanvas?: () => void;
  onNewSession?: () => void;
  fullscreen: boolean;
  canFileTransfer: boolean;
  fileOpen: boolean;
  fileStatus: FilePanelStatus;
  cameraOpen: boolean;
  cameraStatus: FloatingCameraStatus;
  noticesOpen: boolean;
  hasNotices: boolean;
  noticeHasError: boolean;
  noticeLabel: string;
  topInset: number;
  dockEdge: IslandDockEdge;
  onDockEdgeChange: (edge: IslandDockEdge) => void;
  lifecycle: ReturnType<typeof useSessionLifecycle>;
  displayMedia: ReturnType<typeof useSessionDisplayMedia>;
  inputClipboard: ReturnType<typeof useSessionInputClipboard>;
  advanced: AdvancedTools;
  post: (command: SessionCommand) => void;
  text: TextFn;
}) {
  const hudTransport = lifecycle.connected
    ? formatTransportHudBadge(
        lifecycle.activeTransport,
        lifecycle.webrtcRoute,
        text,
      )
    : undefined;
  const fallbackDetail =
    lifecycle.activeTransport === 'relay'
      ? formatTransportFallback(lifecycle.transportFallback, text)
      : undefined;

  return (
    <SessionToolbar
      key={`toolbar-${generationKey}`}
      active={visible}
      tool={tool}
      onSelect={onSelectTool}
      onFiles={onOpenFiles}
      onDisconnect={lifecycle.disconnect}
      onFullscreen={onToggleFullscreen}
      fullscreen={fullscreen}
      connected={lifecycle.connected}
      busy={fileStatus.busy}
      audio={displayMedia.audioEnabled}
      readOnly={!lifecycle.inputAllowed}
      privacyMode={lifecycle.privacyMode}
      fileOpen={fileOpen}
      cameraOpen={cameraOpen}
      cameraStatus={cameraStatus}
      onCamera={onToggleCamera}
      onShowCamera={onShowCamera}
      onDisconnectCamera={onDisconnectCamera}
      chatOpen={advanced.chatOpen}
      callOpen={advanced.callOpen}
      qualityOpen={displayMedia.qualityEnabled}
      onQuality={() => displayMedia.setQualityEnabled((open) => !open)}
      fileAllowed={lifecycle.permissions.file && canFileTransfer}
      onChat={advanced.openChat}
      onCall={() => advanced.setCallOpen(true)}
      onRecord={() =>
        advanced.recording ? advanced.stopRecord() : void advanced.startRecord()
      }
      onScreenshot={
        displayMedia.displayReady
          ? () => void displayMedia.handleScreenshot()
          : undefined
      }
      onNewSession={onNewSession}
      unread={advanced.unread}
      callActive={['preparing', 'requesting', 'active'].includes(
        advanced.callState,
      )}
      recording={advanced.recording}
      recordingAllowed={
        lifecycle.permissions.recording && displayMedia.displayReady
      }
      recordPreparing={advanced.recordPreparing}
      recordSeconds={advanced.recordSeconds}
      recordPhase={advanced.recordPhase}
      targetId={lifecycle.id}
      deviceLabel={
        lifecycle.deviceName || lifecycle.peerHostname || lifecycle.id
      }
      hudTransport={hudTransport}
      rttMs={displayMedia.qualityReading.delay}
      fps={displayMedia.qualityReading.fps}
      displays={displayMedia.displays}
      selectedDisplay={displayMedia.selectedDisplay}
      onSelectDisplay={displayMedia.selectDisplay}
      hasNotices={hasNotices}
      noticeHasError={noticeHasError}
      noticeLabel={noticeLabel}
      noticesId={noticesId}
      noticesOpen={noticesOpen}
      onToggleNotices={onToggleNotices}
      legacyNotice={
        lifecycle.kxVersion === 0 && lifecycle.activeTransport !== 'webrtc' ? (
          <LegacyEncryptionNotice text={text} version={lifecycle.peerVersion} />
        ) : undefined
      }
      fileLegacyNotice={
        lifecycle.connected && fileStatus.legacy && !fileOpen ? (
          <LegacyEncryptionNotice text={text} context="files" />
        ) : undefined
      }
      topInset={topInset}
      dockEdgeOverride={dockEdge}
      onDockEdgeChange={onDockEdgeChange}
      text={text}
    >
      <IslandPanels
        tool={tool}
        sessionMode={sessionMode}
        onClose={onCloseTool}
        text={text}
        id={lifecycle.id}
        peerVersion={lifecycle.peerVersion}
        peerHostname={lifecycle.peerHostname}
        peerPlatform={lifecycle.peerPlatform}
        connected={lifecycle.connected}
        displayReady={displayMedia.displayReady}
        display={displayMedia.display}
        displays={displayMedia.displays}
        selectedDisplay={displayMedia.selectedDisplay}
        onSelectDisplay={displayMedia.selectDisplay}
        displayOptions={displayMedia.displayOptions}
        resolutionPending={displayMedia.resolutionPending}
        resolutionStatus={displayMedia.resolutionStatus}
        resolutionMessages={RESOLUTION_MESSAGES}
        onChangeResolution={displayMedia.changeResolution}
        viewStyle={displayMedia.viewStyle}
        viewport={displayMedia.viewport}
        onAdjustView={(nextMode, scale) =>
          displayMedia.adjustView(
            nextMode,
            scale,
            inputClipboard.syncTouchViewport,
          )
        }
        viewOptions={displayMedia.viewOptions}
        onUpdateViewOptions={displayMedia.updateViewOptions}
        zoomCursor={displayMedia.zoomCursor}
        onZoomCursorChange={displayMedia.setZoomCursor}
        readOnly={lifecycle.readOnly}
        inputAllowed={lifecycle.inputAllowed}
        inputReason={inputClipboard.inputReason}
        onToggleReadOnly={lifecycle.toggleReadOnly}
        permissions={lifecycle.permissions}
        privacySupported={lifecycle.privacySupported}
        privacyMode={lifecycle.privacyMode}
        privacyPending={lifecycle.privacyPending}
        privacyFeedback={lifecycle.privacyFeedback}
        onTogglePrivacyMode={lifecycle.togglePrivacyMode}
        blockInput={lifecycle.blockInput}
        blockInputFeedback={lifecycle.blockInputFeedback}
        onToggleBlockInput={lifecycle.toggleBlockInput}
        lockAfterEnd={lifecycle.lockAfterEnd}
        onToggleLockAfterEnd={lifecycle.toggleLockAfterEnd}
        onRestartRemote={onOpenRestartModal}
        sasEnabled={lifecycle.sasEnabled}
        stickyModifiers={inputClipboard.stickyModifiers}
        onToggleStickyModifier={inputClipboard.toggleStickyModifier}
        onClearStickyModifiers={inputClipboard.clearStickyModifiers}
        onFocusCanvas={onFocusCanvas}
        clipboardEnabled={inputClipboard.clipboardEnabled}
        pasteStatus={inputClipboard.pasteStatus}
        onToggleClipboard={inputClipboard.toggleClipboard}
        onPushClipboard={inputClipboard.pushClipboard}
        onPasteClipboard={inputClipboard.pasteClipboardText}
        onTypeText={inputClipboard.typeText}
        credentialStatus={lifecycle.credentialStatus}
        onForgetPassword={lifecycle.forgetPassword}
        activeTransport={lifecycle.activeTransport}
        webrtcRoute={lifecycle.webrtcRoute}
        fallbackDetail={fallbackDetail}
        kxVersion={lifecycle.kxVersion}
        captureState={inputClipboard.captureState}
        captureMessage={inputClipboard.captureMessage}
        fullscreen={fullscreen}
        onToggleCapture={inputClipboard.toggleCapture}
        inputMapping={inputClipboard.inputMapping}
        onUpdateInputMapping={inputClipboard.updateInputMapping}
        onOpenScreenKeyboard={onOpenScreenKeyboard}
        touchMode={inputClipboard.touchMode}
        onTouchModeChange={inputClipboard.handleTouchModeChange}
        audioSupported={displayMedia.audioSupported}
        audioEnabled={displayMedia.audioEnabled}
        muted={displayMedia.muted}
        volume={displayMedia.volume}
        onToggleAudio={() => void displayMedia.toggleAudio()}
        onMuteChange={displayMedia.setAudioMuted}
        onVolumeChange={displayMedia.setAudioVolume}
        advanced={advanced}
        dockEdge={dockEdge}
        onDockEdgeChange={onDockEdgeChange}
        post={post}
      />
    </SessionToolbar>
  );
}
