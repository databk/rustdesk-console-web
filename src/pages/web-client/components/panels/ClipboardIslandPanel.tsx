import { CopyOutlined, SendOutlined } from '@ant-design/icons';
import { Switch } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import { MAX_TEXT_BYTES } from '@/features/web-client/clipboard/text';
import { exceedsTextByteLimit } from '../../hooks/session-control-feedback';
import styles from '../../styles/workspace.less';
import type { TextFn } from '../../types';
import { PanelHeader } from './PanelHeader';

export interface ClipboardPanelProps {
  open: boolean;
  onClose?: () => void;
  text: TextFn;
  connected: boolean;
  displayReady: boolean;
  inputAllowed: boolean;
  clipboardPermitted: boolean;
  clipboardEnabled: boolean;
  pasteStatus: string;
  onToggleClipboard: (enabled: boolean) => void;
  onPushClipboard: (value: string) => boolean;
  onPasteClipboard: (value: string) => boolean;
  onTypeText: (value: string) => boolean;
}

export function ClipboardIslandPanel({
  open,
  onClose,
  text,
  connected,
  displayReady,
  inputAllowed,
  clipboardPermitted,
  clipboardEnabled,
  pasteStatus,
  onToggleClipboard,
  onPushClipboard,
  onPasteClipboard,
  onTypeText,
}: ClipboardPanelProps) {
  const [clipboardDraft, setClipboardDraft] = useState('');
  const [clipboardSentHint, setClipboardSentHint] = useState('');
  const draftRevisionRef = useRef(0);
  const pendingPasteRef = useRef<
    { text: string; revision: number } | undefined
  >(undefined);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => () => clearTimeout(hintTimerRef.current), []);

  const flashClipboardHint = (msg: string) => {
    clearTimeout(hintTimerRef.current);
    setClipboardSentHint(msg);
    hintTimerRef.current = setTimeout(() => {
      hintTimerRef.current = undefined;
      setClipboardSentHint('');
    }, 2200);
  };

  useEffect(() => {
    const pending = pendingPasteRef.current;
    if (!pending || pasteStatus === 'sending') return;
    pendingPasteRef.current = undefined;
    if (pasteStatus === 'sent') {
      if (pending.revision === draftRevisionRef.current) {
        setClipboardDraft((current) =>
          current === pending.text ? '' : current,
        );
      }
      flashClipboardHint(
        text('paste.sent', 'Paste request sent. Check the remote result.'),
      );
      return;
    }
    if (pasteStatus === 'failed') {
      flashClipboardHint(
        text('paste.failed', 'Paste failed. Check the content and try again.'),
      );
    } else if (pasteStatus === 'denied') {
      flashClipboardHint(
        text(
          'paste.denied',
          'The remote device has disabled clipboard or keyboard access.',
        ),
      );
    } else if (pasteStatus === 'image-too-large') {
      flashClipboardHint(
        text(
          'paste.image-too-large',
          'This image is too large to paste. Reduce its size or use file transfer.',
        ),
      );
    }
  }, [pasteStatus, text]);

  const pasteBusy = pasteStatus === 'sending';
  const statusDisplay = pasteBusy
    ? text('paste.sending', 'Sending clipboard…')
    : clipboardSentHint;

  return (
    <div className={styles.panelPane} hidden={!open}>
      <PanelHeader
        title={text('toolClipboard', 'Clipboard')}
        icon={<CopyOutlined aria-hidden="true" />}
        tone="cyan"
        onClose={onClose}
        text={text}
      />

      <section className={styles.panelSection}>
        <div className={styles.settingRow}>
          <span>{text('clipboardSync', 'Clipboard sync')}</span>
          <Switch
            size="small"
            aria-label={text('clipboardSync', 'Clipboard sync')}
            checked={clipboardEnabled}
            disabled={!clipboardPermitted}
            onChange={onToggleClipboard}
          />
        </div>
        {!clipboardPermitted && (
          <p className={styles.panelHint}>
            {text(
              'clipboardDenied',
              'Clipboard is disabled by the remote device.',
            )}
          </p>
        )}
      </section>

      <section className={styles.panelSection}>
        <h4>
          <span>{text('clipboardWorkbench', 'Send text to remote')}</span>
          {clipboardDraft.length > 0 && <span>{clipboardDraft.length}</span>}
        </h4>
        <textarea
          className={styles.clipboardEditor}
          aria-label={text('clipboardWorkbench', 'Send text to remote')}
          placeholder={text(
            'clipboardDraftPlaceholder',
            'Enter or paste text to push to the remote clipboard or type directly…',
          )}
          value={clipboardDraft}
          maxLength={MAX_TEXT_BYTES}
          onChange={(event) => {
            draftRevisionRef.current += 1;
            setClipboardDraft(event.target.value);
            if (clipboardSentHint) {
              clearTimeout(hintTimerRef.current);
              hintTimerRef.current = undefined;
              setClipboardSentHint('');
            }
          }}
        />
        <button
          type="button"
          className={styles.actionPillBtn}
          data-tone="primary"
          data-full="true"
          disabled={
            !connected ||
            !inputAllowed ||
            !displayReady ||
            !clipboardPermitted ||
            !clipboardEnabled ||
            pasteBusy ||
            !clipboardDraft
          }
          onClick={() => {
            if (exceedsTextByteLimit(clipboardDraft)) {
              flashClipboardHint(
                text('keyboardTextTooLong', 'Text exceeds the sending limit.'),
              );
              return;
            }
            const revision = draftRevisionRef.current;
            const draft = clipboardDraft;
            if (!onPasteClipboard(draft)) {
              flashClipboardHint(
                text(
                  'paste.failed',
                  'Paste failed. Check the content and try again.',
                ),
              );
              return;
            }
            pendingPasteRef.current = { text: draft, revision };
          }}
        >
          <SendOutlined aria-hidden="true" />
          {text('clipboardPasteBtn', 'Paste remotely')}
        </button>
        <div className={styles.actionRow} data-layout="grid-2">
          <button
            type="button"
            className={styles.actionPillBtn}
            disabled={
              !connected ||
              !inputAllowed ||
              !clipboardPermitted ||
              !clipboardEnabled ||
              !clipboardDraft
            }
            onClick={() => {
              if (exceedsTextByteLimit(clipboardDraft)) {
                flashClipboardHint(
                  text(
                    'keyboardTextTooLong',
                    'Text exceeds the sending limit.',
                  ),
                );
                return;
              }
              if (!onPushClipboard(clipboardDraft)) {
                flashClipboardHint(
                  text(
                    'paste.failed',
                    'Paste failed. Check the content and try again.',
                  ),
                );
                return;
              }
              flashClipboardHint(
                text('clipboardPushed', 'Sent to remote clipboard.'),
              );
            }}
          >
            <CopyOutlined aria-hidden="true" />
            {text('clipboardPushBtn', 'Copy to remote')}
          </button>
          <button
            type="button"
            className={styles.actionPillBtn}
            disabled={
              !connected ||
              !inputAllowed ||
              !displayReady ||
              pasteBusy ||
              !clipboardDraft
            }
            onClick={() => {
              if (exceedsTextByteLimit(clipboardDraft)) {
                flashClipboardHint(
                  text(
                    'keyboardTextTooLong',
                    'Text exceeds the sending limit.',
                  ),
                );
                return;
              }
              if (!onTypeText(clipboardDraft)) {
                flashClipboardHint(
                  text(
                    'paste.failed',
                    'Paste failed. Check the content and try again.',
                  ),
                );
                return;
              }
              draftRevisionRef.current += 1;
              setClipboardDraft('');
              flashClipboardHint(
                text('clipboardTyped', 'Keystroke request sent.'),
              );
            }}
          >
            {text('clipboardTypeBtn', 'Type as keystrokes')}
          </button>
        </div>
        {statusDisplay && (
          <p className={styles.clipboardStatusPill} role="status">
            {statusDisplay}
          </p>
        )}
        <p className={styles.panelHint}>
          {text(
            'clipboardTypeHint',
            'Use "Type as keystrokes" for login screens or password fields that block paste.',
          )}
        </p>
      </section>
    </div>
  );
}
