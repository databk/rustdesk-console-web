import { CopyOutlined, DownloadOutlined } from '@ant-design/icons';
import { Alert, Button } from 'antd';
import React from 'react';
import type { AdvancedTools } from '../advanced-tools';
import { type FilePanelStatus, fileErrorMessage } from '../files';
import type { ScreenshotToastState } from '../hooks/useSessionDisplayMedia';
import type { StickyModifierKey } from '../hooks/useSessionInputClipboard';
import { triggerScreenshotDownload } from '../screenshot';
import styles from '../styles/workspace.less';
import type { TextFn } from '../types';

const STICKY_BADGE_LABELS: Record<StickyModifierKey, string> = {
  Control: 'Ctrl',
  Alt: 'Alt',
  Meta: 'Win',
  Shift: 'Shift',
};

export function SessionOverlays({
  activeSession,
  connected,
  shortcutGuide,
  onDismissShortcutGuide,
  stickyModifiers = [],
  onClearStickyModifiers,
  screenshotToast,
  onClearScreenshotToast,
  clipboardEnabled,
  clipboardFallback,
  onRetryClipboard,
  advanced,
  noticesId = 'web-client-notices',
  noticesOpen,
  noticesElement,
  onCloseNotices,
  pasteStatus,
  error,
  privacyFeedback,
  blockInputFeedback,
  keyboardPermitted,
  fileStatus,
  onOpenFiles,
  text,
}: {
  activeSession: boolean;
  connected: boolean;
  shortcutGuide?: number;
  onDismissShortcutGuide: (
    owner: number,
    enterFullscreen?: boolean,
    rememberDismiss?: boolean,
  ) => void;
  stickyModifiers?: StickyModifierKey[];
  onClearStickyModifiers?: () => void;
  screenshotToast?: ScreenshotToastState;
  onClearScreenshotToast: () => void;
  clipboardEnabled: boolean;
  clipboardFallback: boolean;
  onRetryClipboard: () => void;
  advanced: AdvancedTools;
  noticesId?: string;
  noticesOpen: boolean;
  noticesElement: React.RefObject<HTMLDivElement | null>;
  onCloseNotices: () => void;
  pasteStatus: string;
  error: string;
  privacyFeedback: string;
  blockInputFeedback: string;
  keyboardPermitted: boolean;
  fileStatus: FilePanelStatus;
  onOpenFiles: () => void;
  text: TextFn;
}) {
  return (
    <>
      <div className={styles.toastStack}>
        {connected && stickyModifiers.length > 0 && (
          <div
            className={styles.toastCard}
            role="status"
            data-sticky-modifiers-toast
          >
            <div className={styles.toastMeta}>
              <strong>
                {stickyModifiers.map((k) => STICKY_BADGE_LABELS[k]).join(' + ')}{' '}
                + …
              </strong>
              <span>
                {text(
                  'stickyActiveHint',
                  'Press a physical key to send the combo',
                )}
              </span>
            </div>
            {onClearStickyModifiers && (
              <div className={styles.toastActions}>
                <button type="button" onClick={onClearStickyModifiers}>
                  {text('stickyClear', 'Clear')}
                </button>
              </div>
            )}
          </div>
        )}

        {connected && shortcutGuide !== undefined && (
          <div
            className={`${styles.toastCard} ${styles.shortcutToastCard}`}
            role="status"
            data-shortcut-guide
          >
            <div className={styles.toastMeta}>
              <strong>
                {text('shortcutGuideTitle', 'Use shortcuts in fullscreen')}
              </strong>
              <span>
                {text(
                  'shortcutGuideToastBody',
                  'Sent to remote. For system keys like Win, Alt+Tab, or Ctrl+W, switch to fullscreen.',
                )}
              </span>
            </div>
            <div className={styles.toastActions}>
              <button
                type="button"
                data-shortcut-guide-fullscreen
                onClick={() => onDismissShortcutGuide(shortcutGuide, true)}
              >
                {text('shortcutGuideFullscreen', 'Go fullscreen')}
              </button>
              <button
                type="button"
                data-shortcut-guide-never
                onClick={() =>
                  onDismissShortcutGuide(shortcutGuide, false, true)
                }
              >
                {text('shortcutGuideDontRemind', "Don't remind")}
              </button>
              <button
                type="button"
                data-shortcut-guide-close
                onClick={() => onDismissShortcutGuide(shortcutGuide)}
              >
                {text('shortcutGuideClose', 'Close')}
              </button>
            </div>
          </div>
        )}

        {screenshotToast && (
          <div className={styles.toastCard} role="status" data-screenshot-toast>
            <img
              src={screenshotToast.shot.previewUrl}
              alt={text('screenshotReady', 'Screenshot captured')}
            />
            <div className={styles.toastMeta}>
              <strong>
                {screenshotToast.copied
                  ? text('screenshotCopied', 'Screenshot copied to clipboard')
                  : text('screenshotReady', 'Screenshot captured')}
              </strong>
              <span>
                {screenshotToast.shot.width} × {screenshotToast.shot.height}
              </span>
            </div>
            <div className={styles.toastActions}>
              <button
                type="button"
                onClick={() => triggerScreenshotDownload(screenshotToast.shot)}
              >
                <DownloadOutlined /> {text('downloadScreenshot', 'Save')}
              </button>
              <button type="button" onClick={onClearScreenshotToast}>
                {text('close', 'Close')}
              </button>
            </div>
          </div>
        )}

        {activeSession && clipboardEnabled && clipboardFallback && (
          <div className={styles.toastCard} role="status">
            <CopyOutlined />
            <span>
              {text('clipboardRetryHint', 'Browser blocked clipboard sync.')}
            </span>
            <div className={styles.toastActions}>
              <button type="button" onClick={onRetryClipboard}>
                {text('clipboardRetry', 'Click to copy')}
              </button>
            </div>
          </div>
        )}

        {connected &&
          ['preparing', 'requesting', 'active'].includes(advanced.callState) &&
          !advanced.callOpen && (
            <div className={styles.toastCard} role="status" data-call-status>
              <div className={styles.toastMeta}>
                <strong>
                  {text(
                    advanced.callState === 'preparing'
                      ? 'callPreparing'
                      : advanced.callState === 'requesting'
                        ? 'callRequesting'
                        : 'callActive',
                    advanced.callState === 'active'
                      ? 'Call active'
                      : advanced.callState === 'preparing'
                        ? 'Preparing microphone…'
                        : 'Waiting for the call…',
                  )}
                </strong>
                {advanced.callState === 'active' && (
                  <span>
                    {text(
                      advanced.microphoneMuted
                        ? 'microphoneMuted'
                        : 'microphoneLive',
                      advanced.microphoneMuted
                        ? 'Microphone muted'
                        : 'Microphone on',
                    )}
                  </span>
                )}
              </div>
              <div className={styles.toastActions}>
                <button
                  type="button"
                  onClick={() => advanced.setCallOpen(true)}
                >
                  {text('callShow', 'Show call')}
                </button>
                <button type="button" onClick={() => advanced.endCall()}>
                  {text('callHangup', 'End call')}
                </button>
              </div>
            </div>
          )}

        {connected &&
          (advanced.recordPhase !== 'idle' || advanced.recordNotice) && (
            <div className={styles.toastCard} role="status" data-record-status>
              {advanced.recordPhase === 'recording' && (
                <>
                  <i className={styles.tabRecDot} />
                  <span>
                    {text('recording', 'Recording')}{' '}
                    {Math.floor(advanced.recordSeconds / 60)
                      .toString()
                      .padStart(2, '0')}
                    :{(advanced.recordSeconds % 60).toString().padStart(2, '0')}
                  </span>
                  <div className={styles.toastActions}>
                    <button type="button" onClick={advanced.stopRecord}>
                      {text('recordStop', 'Stop recording')}
                    </button>
                  </div>
                </>
              )}
              {advanced.recordNotice && advanced.recordPhase !== 'saving' && (
                <span>
                  {text(advanced.recordNotice, advanced.recordNotice)}
                </span>
              )}
              {advanced.recordPhase !== 'recording' &&
                advanced.recordPhase !== 'idle' && (
                  <>
                    <span>
                      {advanced.recordPhase === 'choosing'
                        ? text(
                            'recordChoosing',
                            'Choose a recording save location…',
                          )
                        : advanced.recordPhase === 'stopping'
                          ? text('recordStopping', 'Stopping recording…')
                          : text('recordSaving', 'Saving recording…')}
                    </span>
                    <div className={styles.toastActions}>
                      <button type="button" onClick={advanced.cancelRecord}>
                        {text('recordCancel', 'Cancel recording')}
                      </button>
                    </div>
                  </>
                )}
            </div>
          )}
      </div>

      <div
        className={styles.noticesPanel}
        id={noticesId}
        ref={noticesElement}
        data-session={activeSession}
        hidden={!noticesOpen}
        aria-live="polite"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            onCloseNotices();
          }
        }}
      >
        {connected && !!pasteStatus && (
          <div className={styles.settingRow} role="status">
            <CopyOutlined />
            <span>
              {text(
                pasteStatus ? `paste.${pasteStatus}` : 'pasteHint',
                pasteStatus === 'image-too-large'
                  ? 'This image is too large to paste. Reduce its size or use file transfer.'
                  : pasteStatus === 'failed'
                    ? 'Paste failed. Check the content and try again.'
                    : pasteStatus === 'denied'
                      ? 'The remote device has disabled clipboard or keyboard access.'
                      : pasteStatus === 'sending'
                        ? 'Sending clipboard…'
                        : pasteStatus === 'sent'
                          ? 'Paste request sent. Check the remote result.'
                          : 'Focus the remote desktop and press Ctrl/Cmd+V to paste text or a PNG image.',
              )}
            </span>
          </div>
        )}
        {error && (
          <Alert
            type={error === 'password' ? 'warning' : 'error'}
            showIcon
            message={text(
              `error.${error}`,
              'The operation failed. Disconnect and try again.',
            )}
          />
        )}
        {connected && privacyFeedback && (
          <Alert type="warning" showIcon message={privacyFeedback} />
        )}
        {connected && blockInputFeedback && (
          <Alert type="warning" showIcon message={blockInputFeedback} />
        )}
        {connected && !keyboardPermitted && (
          <Alert
            type="warning"
            showIcon
            message={text(
              'keyboardDenied',
              'Keyboard and mouse are disabled by the remote device. Previously held keys or buttons may remain pressed; restore permission or press and release them on the remote device.',
            )}
          />
        )}
        {connected && fileStatus.error && (
          <Alert
            type="error"
            showIcon
            message={fileErrorMessage(fileStatus.error, text)}
            action={
              <Button size="small" onClick={onOpenFiles}>
                {text('files', 'File transfer')}
              </Button>
            }
          />
        )}
      </div>
    </>
  );
}
