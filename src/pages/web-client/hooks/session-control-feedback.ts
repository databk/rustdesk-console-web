import { MAX_TEXT_BYTES } from '@/features/web-client/clipboard/text';
import type { KeyboardLockState } from '@/features/web-client/input/keyboard-lock';
import type { hbb } from '@/features/web-client/protocol';
import type {
  BlockInputStatus,
  PrivacyModeStatus,
  WorkerEvent,
} from '@/features/web-client/worker/contract';
import type { TextFn } from '../types';

export interface SessionLifecycleBridge {
  handleMediaEvent(
    message: WorkerEvent,
    acceptsFrames: boolean,
    instance: Worker,
  ): boolean;
  applyPeerDisplay(peer: hbb.IPeerInfo): boolean;
  enterDisplayTransition(): void;
  resetMediaOnConnect(): void;
  resetMediaOnDisconnect(): void;
  resetMediaOnStateNotConnected(): void;
  resetMediaOnSessionEnded(): void;
  clearDisplayStateOnUnmount(): void;
  handleFileEvent?(
    message: Extract<WorkerEvent, { fileGeneration: number }>,
  ): void;
  handleAdvancedEvent?(message: WorkerEvent): boolean;
  handleClipboardEvent?(message: WorkerEvent): boolean;
  setAudioSupported?(supported: boolean): void;
  setClipboardConnected?(connected: boolean): void;
  setClipboardAllowedFromPermissions?(permitted: boolean): void;
  getClipboardGenerationAndEnabled?(): {
    clipboardGeneration: number;
    enabled: boolean;
  };
  resetClipboard?(): void;
  cancelPaste?(): void;
  releaseKeyboardCapture?(): void;
  closeShortcutGuide?(): void;
  releaseModifiers?(): void;
  releaseInput?(): void;
  disposeInput?(): void;
  setKeyboardOpen?(open: boolean): void;
  setClipboardFallback?(fallback: boolean): void;
  stopAudio?(): void;
  endCall?(): void;
  resetAdvanced?(): void;
  disposeFiles?(): void;
  initCursorRenderer?(): void;
  resetShortcutGuideForConnect?(): void;
  syncTouchViewport?(next: { scale: number; x: number; y: number }): void;
  clearUiOnDisconnect?(): void;
  clearUiOnConnect?(): void;
  openNotices?(): void;
}

export const RESOLUTION_MESSAGES: Record<string, string> = {
  pending: 'Waiting for the remote picture…',
  confirmed: 'Target resolution confirmed.',
  unconfirmed: 'Resolution change unconfirmed. Check the picture and retry.',
  rejected: 'Resolution request could not be sent.',
};

function withDetails(base: string, details?: string): string {
  const trimmed = details?.trim();
  return trimmed ? `${base} (${trimmed})` : base;
}

export function resolvePrivacyModeReceipt(
  message: {
    status: PrivacyModeStatus;
    requested?: boolean;
    details?: string;
  },
  text: TextFn,
): {
  privacyMode?: boolean;
  privacyPending: boolean;
  feedback: string;
  feedbackIsError?: boolean;
  openNotices: boolean;
} {
  if (message.status === 'requested') {
    return {
      privacyPending: true,
      feedback: '',
      feedbackIsError: false,
      openNotices: false,
    };
  }
  if (message.status === 'on') {
    return {
      privacyMode: true,
      privacyPending: false,
      feedback: '',
      feedbackIsError: false,
      openNotices: false,
    };
  }
  if (message.status === 'off' || message.status === 'off-unknown') {
    return {
      privacyMode: false,
      privacyPending: false,
      feedback: '',
      feedbackIsError: false,
      openNotices: false,
    };
  }
  if (message.status === 'off-by-peer') {
    return {
      privacyMode: false,
      privacyPending: false,
      feedback: withDetails(
        text('privacyModeExitedByPeer', 'The remote user exited privacy mode.'),
        message.details,
      ),
      feedbackIsError: false,
      openNotices: true,
    };
  }
  const failed = withDetails(
    text(
      'privacyModeFailed',
      'Privacy mode request failed on the remote device.',
    ),
    message.details,
  );
  if (
    message.status === 'off-failed' ||
    (message.status === 'rejected' && message.requested === false)
  ) {
    return {
      privacyPending: false,
      feedback: failed,
      feedbackIsError: true,
      openNotices: true,
    };
  }
  return {
    privacyMode: false,
    privacyPending: false,
    feedback: failed,
    feedbackIsError: true,
    openNotices: true,
  };
}

export function resolveBlockInputReceipt(
  message: {
    status: BlockInputStatus;
    requested?: boolean;
    details?: string;
  },
  text: TextFn,
): {
  blockInput?: boolean;
  feedback: string;
  openNotices: boolean;
} {
  if (message.status === 'requested') {
    return {
      blockInput: !!message.requested,
      feedback: '',
      openNotices: false,
    };
  }
  if (message.status === 'on') {
    return { blockInput: true, feedback: '', openNotices: false };
  }
  if (message.status === 'off') {
    return { blockInput: false, feedback: '', openNotices: false };
  }
  if (message.status === 'on-failed') {
    return {
      blockInput: false,
      feedback: withDetails(
        text('blockInputFailed', 'Failed to block remote input.'),
        message.details,
      ),
      openNotices: true,
    };
  }
  if (message.status === 'off-failed') {
    return {
      blockInput: true,
      feedback: withDetails(
        text('unblockInputFailed', 'Failed to restore remote input.'),
        message.details,
      ),
      openNotices: true,
    };
  }
  return {
    feedback: withDetails(
      message.requested === false
        ? text('unblockInputFailed', 'Failed to restore remote input.')
        : text('blockInputFailed', 'Failed to block remote input.'),
      message.details,
    ),
    openNotices: true,
  };
}

export function deriveSessionNoticeSummary({
  error,
  connected,
  keyboardPermitted,
  fileError,
  pasteStatus,
  privacyFeedback,
  privacyFeedbackIsError = true,
  blockInputFeedback,
  text,
}: {
  error: string;
  connected: boolean;
  keyboardPermitted: boolean;
  fileError: string;
  pasteStatus: string;
  privacyFeedback: string;
  privacyFeedbackIsError?: boolean;
  blockInputFeedback: string;
  text: TextFn;
}) {
  const hasNotices =
    !!error ||
    (connected &&
      (!keyboardPermitted ||
        !!fileError ||
        !!pasteStatus ||
        !!privacyFeedback ||
        !!blockInputFeedback));
  const noticeHasError =
    !!error ||
    !!fileError ||
    pasteStatus === 'failed' ||
    pasteStatus === 'image-too-large' ||
    (!!privacyFeedback && privacyFeedbackIsError) ||
    !!blockInputFeedback;
  const noticeLabel = noticeHasError
    ? text('errorBadge', 'Operation failed')
    : !keyboardPermitted
      ? text('viewOnlyBadge', 'View only')
      : pasteStatus === 'sent'
        ? text('pasteSentBadge', 'Paste request sent')
        : pasteStatus === 'sending'
          ? text('pasteSendingBadge', 'Sending clipboard')
          : text('noticeBadge', 'Session notice');
  return { hasNotices, noticeHasError, noticeLabel };
}

export function exceedsTextByteLimit(value: string): boolean {
  if (!value) return false;
  if (value.length > MAX_TEXT_BYTES) return true;
  if (value.length * 3 <= MAX_TEXT_BYTES) return false;
  return new TextEncoder().encode(value).byteLength > MAX_TEXT_BYTES;
}

export function resolveInputCaptureInfo({
  keyboardPermitted,
  readOnly,
  keyboardLockState,
  text,
}: {
  keyboardPermitted: boolean;
  readOnly: boolean;
  keyboardLockState: KeyboardLockState;
  text: TextFn;
}) {
  const inputReason = !keyboardPermitted
    ? text(
        'captureRemoteDenied',
        'The remote device has not allowed keyboard and mouse input.',
      )
    : readOnly
      ? text(
          'viewOnlyReason',
          'Keyboard and mouse input cannot be sent in view-only mode.',
        )
      : '';
  const keyboardApi = (
    navigator as Navigator & { keyboard?: { lock?: unknown; unlock?: unknown } }
  ).keyboard;
  const captureState = !keyboardPermitted
    ? 'remoteDenied'
    : readOnly
      ? 'viewOnly'
      : !keyboardApi?.lock || !keyboardApi.unlock
        ? 'unsupported'
        : keyboardLockState;
  const captureMessage = text(
    {
      idle: 'captureIdle',
      requesting: 'captureRequesting',
      locked: 'captureLocked',
      denied: 'captureDenied',
      unsupported: 'captureUnsupported',
      viewOnly: 'viewOnlyReason',
      remoteDenied: 'captureRemoteDenied',
    }[captureState],
    {
      idle: 'Shortcut capture is off',
      requesting: 'Enabling shortcut capture…',
      locked: 'Shortcut capture is enabled',
      denied: 'Shortcut capture could not be enabled',
      unsupported: 'This browser does not support shortcut capture',
      viewOnly: 'Keyboard and mouse input cannot be sent in view-only mode.',
      remoteDenied:
        'The remote device has not allowed keyboard and mouse input.',
    }[captureState],
  );
  return { inputReason, captureState, captureMessage };
}

export function requestWorkspaceFullscreen({
  surface,
  canvas,
  canFocusCanvas,
  onFocusReady,
  onError,
}: {
  surface: HTMLElement | null;
  canvas: HTMLCanvasElement | null;
  canFocusCanvas: () => boolean;
  onFocusReady: () => void;
  onError: () => void;
}) {
  const activationFocus = document.activeElement;
  const action =
    document.fullscreenElement === surface
      ? document.exitFullscreen?.()
      : surface?.requestFullscreen?.();
  if (!action) {
    onError();
    return;
  }
  void action
    .then(() => {
      if (
        document.fullscreenElement === surface &&
        canFocusCanvas() &&
        !document.hidden &&
        document.hasFocus() &&
        !surface?.querySelector('[data-tool-open="true"]') &&
        (document.activeElement === activationFocus ||
          document.activeElement === canvas ||
          document.activeElement === document.body)
      ) {
        onFocusReady();
      }
    })
    .catch(() => {
      onError();
    });
}
