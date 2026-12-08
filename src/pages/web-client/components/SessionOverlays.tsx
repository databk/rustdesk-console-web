import { CopyOutlined, DownloadOutlined } from '@ant-design/icons';
import { Alert, Button, Modal } from 'antd';
import React from 'react';
import type { AdvancedTools } from '../advanced-tools';
import { type FilePanelStatus, fileErrorMessage } from '../files';
import type { ScreenshotToastState } from '../hooks/useSessionDisplayMedia';
import { triggerScreenshotDownload } from '../screenshot';
import styles from '../styles/workspace.less';
import type { TextFn } from '../types';

export function SessionOverlays({
  activeSession,
  connected,
  generation,
  surfaceRef,
  shortcutGuide,
  shortcutGuideOwner,
  afterShortcutGuideClose,
  onDismissShortcutGuide,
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
  generation: number;
  surfaceRef: React.RefObject<HTMLElement | null>;
  shortcutGuide?: number;
  shortcutGuideOwner?: number;
  afterShortcutGuideClose: () => void;
  onDismissShortcutGuide: (owner: number, enterFullscreen?: boolean) => void;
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
      <Modal
        open={shortcutGuide !== undefined}
        title={text('shortcutGuideTitle', 'Use shortcuts in fullscreen')}
        getContainer={false}
        centered
        width={440}
        closable={false}
        maskClosable={false}
        focusTriggerAfterClose={false}
        rootClassName={styles.shortcutGuideRoot}
        afterClose={afterShortcutGuideClose}
        afterOpenChange={(open) => {
          if (open && shortcutGuideOwner === generation) {
            (
              surfaceRef.current?.querySelector(
                '[data-shortcut-guide-close]',
              ) as HTMLElement | undefined
            )?.focus({ preventScroll: true });
          }
        }}
        onCancel={() => {
          if (shortcutGuide !== undefined)
            onDismissShortcutGuide(shortcutGuide);
        }}
        footer={
          <>
            <Button
              data-shortcut-guide-close
              onClick={() => {
                if (shortcutGuide !== undefined)
                  onDismissShortcutGuide(shortcutGuide);
              }}
            >
              {text('shortcutGuideClose', 'Close')}
            </Button>
            <Button
              type="primary"
              onClick={() => {
                if (shortcutGuide !== undefined)
                  onDismissShortcutGuide(shortcutGuide, true);
              }}
            >
              {text('shortcutGuideFullscreen', 'Go fullscreen')}
            </Button>
          </>
        }
      >
        <p className={styles.shortcutGuideBody}>
          {text(
            'shortcutGuideBody',
            'Fullscreen can enable shortcut capture and reduce local responses. Some system shortcuts may still be handled on this computer.',
          )}
        </p>
        <p className={styles.shortcutGuideHint}>
          {text('shortcutGuideHint', 'Shown once per connection.')}
        </p>
      </Modal>

      <div className={styles.toastStack}>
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
