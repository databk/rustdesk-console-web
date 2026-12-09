import {
  DisconnectOutlined,
  MinusOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons';
import React, { useEffect, useId } from 'react';
import { Win11FolderIcon } from '../explorer-icons';
import type { FilePanelStatus } from '../files';
import { LegacyEncryptionNotice } from '../legacy-notice';
import windowStyles from '../session-tools.less';
import type { TextFn } from '../types';
import { useToolWindow } from '../use-tool-window';

export function FileDialog({
  open,
  target,
  onClose,
  text,
  children,
  status,
  onConnect,
  onDisconnectFile,
}: {
  open: boolean;
  target: string;
  onClose: (ownedFocus: boolean) => void;
  text: TextFn;
  children: React.ReactNode;
  status?: FilePanelStatus;
  onConnect?: () => void;
  onDisconnectFile?: () => void;
}) {
  const titleId = useId();
  const window = useToolWindow(
    open,
    { width: 1020, height: 620 },
    { width: 580, height: 460 },
    true,
    'center',
  );
  useEffect(() => {
    if (open)
      window.panel.current
        ?.querySelector<HTMLButtonElement>('[data-file-close]')
        ?.focus({ preventScroll: true });
  }, [open]);
  const close = () =>
    onClose(!!window.panel.current?.contains(document.activeElement));
  const active =
    !!status && !['idle', 'failed', 'closed'].includes(status.state);
  return (
    <section
      ref={window.panel}
      className={`${windowStyles.fileDialog} ${windowStyles.toolDialog}`}
      style={window.style}
      {...window.events}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      data-file-dialog
      hidden={!open}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) close();
      }}
      onDragOver={(event) => {
        if (Array.from(event.dataTransfer?.types || []).includes('Files')) {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'none';
        }
      }}
      onDrop={(event) => {
        const hasFiles =
          Array.from(event.dataTransfer?.types || []).includes('Files') ||
          (event.dataTransfer?.files?.length ?? 0) > 0;
        if (hasFiles) event.preventDefault();
      }}
    >
      <header className={windowStyles.fileDialogHeader}>
        <button
          type="button"
          className={windowStyles.toolDrag}
          aria-label={text('fileMove', 'Move file window')}
          {...window.control()}
        >
          <Win11FolderIcon size={17} />
          <strong id={titleId}>{text('files', 'File transfer')}</strong>
          <small title={target}>{target}</small>
        </button>
        {status && (
          <span
            className={windowStyles.fileState}
            role="status"
            title={text(`state.${status.state}`, status.state)}
          >
            {text(`state.${status.state}`, status.state)}
          </span>
        )}
        {status?.legacy && (
          <LegacyEncryptionNotice text={text} context="files" />
        )}
        {onConnect && onDisconnectFile && (
          <button
            type="button"
            title={text(
              active ? 'fileDisconnect' : 'fileConnect',
              active ? 'Disconnect files' : 'Connect files',
            )}
            aria-label={text(
              active ? 'fileDisconnect' : 'fileConnect',
              active ? 'Disconnect files' : 'Connect files',
            )}
            onClick={active ? onDisconnectFile : onConnect}
          >
            {active ? <DisconnectOutlined /> : <PlayCircleOutlined />}
          </button>
        )}
        <button
          type="button"
          data-file-close
          aria-label={text('hideFiles', 'Minimize file window')}
          title={text('hideFiles', 'Minimize file window')}
          onClick={close}
        >
          <MinusOutlined />
        </button>
      </header>
      <div className={windowStyles.fileDialogBody}>{children}</div>
      {(['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const).map((edge) => (
        <button
          key={edge}
          type="button"
          className={windowStyles.toolResize}
          data-tool-resize={edge}
          aria-label={text('fileResize', 'Resize file window')}
          tabIndex={edge === 'se' ? 0 : -1}
          {...window.control(edge)}
        />
      ))}
    </section>
  );
}
