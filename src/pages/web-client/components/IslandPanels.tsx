import React from 'react';
import type { KxVersion } from '@/features/web-client/core/crypto';
import type {
  DisplayOptions,
  Resolution,
} from '@/features/web-client/core/display';
import type { CredentialStatus } from '@/features/web-client/core/remembered-credentials';
import type { ViewOptions } from '@/features/web-client/core/session';
import type { RemoteDisplay } from '@/features/web-client/input/input';
import type { InputMapping } from '@/features/web-client/input/mapping';
import type { TouchMode, Viewport } from '@/features/web-client/input/touch';
import type { hbb } from '@/features/web-client/protocol';
import type { SessionCommand } from '@/features/web-client/worker/contract';
import type { WebRtcRouteInfo } from '@/features/web-client/worker/webrtc-bridge';
import type { AdvancedTools } from '../advanced-tools';
import type { StickyModifierKey } from '../hooks/useSessionInputClipboard';
import type { IslandDockEdge, SessionMode, TextFn, ToolName } from '../types';
import { AudioIslandPanel } from './panels/AudioIslandPanel';
import { ClipboardIslandPanel } from './panels/ClipboardIslandPanel';
import { DisplayIslandPanel } from './panels/DisplayIslandPanel';
import { InputIslandPanel } from './panels/InputIslandPanel';
import { SessionIslandPanel } from './panels/SessionIslandPanel';

export interface IslandPanelsProps {
  tool?: ToolName;
  sessionMode?: SessionMode;
  onClose?: () => void;
  text: TextFn;
  id: string;
  peerVersion?: string;
  peerHostname?: string;
  peerPlatform?: string;
  connected: boolean;
  displayReady: boolean;
  display?: RemoteDisplay;
  displays: hbb.IDisplayInfo[];
  selectedDisplay: number;
  onSelectDisplay: (index: number) => void;
  displayOptions?: DisplayOptions;
  resolutionPending: boolean;
  resolutionStatus: string;
  resolutionMessages: Record<string, string>;
  onChangeResolution: (res: Resolution) => void;
  viewStyle: 'fit' | 'original';
  viewport: Viewport;
  onAdjustView: (mode: 'fit' | 'original', scale?: number) => void;
  viewOptions: ViewOptions;
  onUpdateViewOptions: (change: Partial<ViewOptions>) => void;
  zoomCursor: boolean;
  onZoomCursorChange: (checked: boolean) => void;
  readOnly: boolean;
  inputAllowed: boolean;
  inputReason: string;
  onToggleReadOnly: (enabled: boolean) => void;
  permissions: {
    keyboard: boolean;
    clipboard: boolean;
    audio: boolean;
    file: boolean;
    recording: boolean;
    restart: boolean;
    blockInput: boolean;
    privacyMode: boolean;
  };
  privacySupported: boolean;
  privacyMode: boolean;
  privacyPending?: boolean;
  privacyFeedback?: string;
  onTogglePrivacyMode: (enabled: boolean) => void;
  blockInput: boolean;
  blockInputFeedback?: string;
  onToggleBlockInput: (enabled: boolean) => void;
  lockAfterEnd: boolean;
  onToggleLockAfterEnd: (enabled: boolean) => void;
  onRestartRemote: () => void;
  sasEnabled: boolean;
  stickyModifiers?: StickyModifierKey[];
  onToggleStickyModifier?: (
    modifier: StickyModifierKey,
    refocusCanvas?: boolean,
  ) => void;
  onClearStickyModifiers?: () => void;
  onFocusCanvas?: () => void;
  clipboardEnabled: boolean;
  pasteStatus: string;
  onToggleClipboard: (enabled: boolean) => void;
  onPushClipboard: (value: string) => boolean;
  onPasteClipboard: (value: string) => boolean;
  onTypeText: (value: string) => boolean;
  credentialStatus: CredentialStatus;
  onForgetPassword: () => void;
  activeTransport?: 'webrtc' | 'relay';
  webrtcRoute?: WebRtcRouteInfo;
  fallbackDetail?: string;
  kxVersion?: KxVersion;
  captureState: string;
  captureMessage: string;
  fullscreen: boolean;
  onToggleCapture: () => void;
  inputMapping: InputMapping;
  onUpdateInputMapping: (change: Partial<InputMapping>) => void;
  onOpenScreenKeyboard: () => void;
  touchMode: TouchMode;
  onTouchModeChange: (mode: TouchMode) => void;
  audioSupported: boolean;
  audioEnabled: boolean;
  muted: boolean;
  volume: number;
  onToggleAudio: () => void;
  onMuteChange: (muted: boolean) => void;
  onVolumeChange: (volume: number) => void;
  advanced: AdvancedTools;
  dockEdge: IslandDockEdge;
  onDockEdgeChange: (edge: IslandDockEdge) => void;
  post: (command: SessionCommand) => void;
}

export function IslandPanels(props: IslandPanelsProps) {
  const { tool, permissions } = props;
  return (
    <>
      <SessionIslandPanel
        open={tool === 'session'}
        onClose={props.onClose}
        text={props.text}
        id={props.id}
        peerVersion={props.peerVersion}
        peerHostname={props.peerHostname}
        peerPlatform={props.peerPlatform}
        connected={props.connected}
        displayReady={props.displayReady}
        display={props.display}
        selectedDisplay={props.selectedDisplay}
        readOnly={props.readOnly}
        inputAllowed={props.inputAllowed}
        inputReason={props.inputReason}
        onToggleReadOnly={props.onToggleReadOnly}
        permissions={permissions}
        privacySupported={props.privacySupported}
        privacyMode={props.privacyMode}
        privacyPending={props.privacyPending}
        privacyFeedback={props.privacyFeedback}
        onTogglePrivacyMode={props.onTogglePrivacyMode}
        blockInput={props.blockInput}
        blockInputFeedback={props.blockInputFeedback}
        onToggleBlockInput={props.onToggleBlockInput}
        lockAfterEnd={props.lockAfterEnd}
        onToggleLockAfterEnd={props.onToggleLockAfterEnd}
        onRestartRemote={props.onRestartRemote}
        sasEnabled={props.sasEnabled}
        credentialStatus={props.credentialStatus}
        onForgetPassword={props.onForgetPassword}
        activeTransport={props.activeTransport}
        webrtcRoute={props.webrtcRoute}
        fallbackDetail={props.fallbackDetail}
        kxVersion={props.kxVersion}
        dockEdge={props.dockEdge}
        onDockEdgeChange={props.onDockEdgeChange}
        post={props.post}
      />
      <DisplayIslandPanel
        open={tool === 'display'}
        sessionMode={props.sessionMode}
        onClose={props.onClose}
        text={props.text}
        connected={props.connected}
        displayReady={props.displayReady}
        display={props.display}
        displays={props.displays}
        selectedDisplay={props.selectedDisplay}
        onSelectDisplay={props.onSelectDisplay}
        displayOptions={props.displayOptions}
        resolutionPending={props.resolutionPending}
        resolutionStatus={props.resolutionStatus}
        resolutionMessages={props.resolutionMessages}
        onChangeResolution={props.onChangeResolution}
        viewStyle={props.viewStyle}
        viewport={props.viewport}
        onAdjustView={props.onAdjustView}
        viewOptions={props.viewOptions}
        onUpdateViewOptions={props.onUpdateViewOptions}
        zoomCursor={props.zoomCursor}
        onZoomCursorChange={props.onZoomCursorChange}
        inputAllowed={props.inputAllowed}
        inputReason={props.inputReason}
        advanced={props.advanced}
        post={props.post}
      />
      <InputIslandPanel
        open={tool === 'input'}
        onClose={props.onClose}
        text={props.text}
        displayReady={props.displayReady}
        inputAllowed={props.inputAllowed}
        sasEnabled={props.sasEnabled}
        stickyModifiers={props.stickyModifiers}
        onToggleStickyModifier={props.onToggleStickyModifier}
        onClearStickyModifiers={props.onClearStickyModifiers}
        onFocusCanvas={props.onFocusCanvas}
        captureState={props.captureState}
        captureMessage={props.captureMessage}
        fullscreen={props.fullscreen}
        onToggleCapture={props.onToggleCapture}
        inputMapping={props.inputMapping}
        onUpdateInputMapping={props.onUpdateInputMapping}
        onOpenScreenKeyboard={props.onOpenScreenKeyboard}
        touchMode={props.touchMode}
        onTouchModeChange={props.onTouchModeChange}
        post={props.post}
      />
      <ClipboardIslandPanel
        open={tool === 'clipboard'}
        onClose={props.onClose}
        text={props.text}
        connected={props.connected}
        displayReady={props.displayReady}
        inputAllowed={props.inputAllowed}
        clipboardPermitted={permissions.clipboard}
        clipboardEnabled={props.clipboardEnabled}
        pasteStatus={props.pasteStatus}
        onToggleClipboard={props.onToggleClipboard}
        onPushClipboard={props.onPushClipboard}
        onPasteClipboard={props.onPasteClipboard}
        onTypeText={props.onTypeText}
      />
      <AudioIslandPanel
        open={tool === 'audio'}
        onClose={props.onClose}
        text={props.text}
        connected={props.connected}
        audioPermitted={permissions.audio}
        audioSupported={props.audioSupported}
        audioEnabled={props.audioEnabled}
        muted={props.muted}
        volume={props.volume}
        onToggleAudio={props.onToggleAudio}
        onMuteChange={props.onMuteChange}
        onVolumeChange={props.onVolumeChange}
        advanced={props.advanced}
      />
    </>
  );
}
