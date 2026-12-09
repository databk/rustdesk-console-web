import {
  CameraOutlined,
  CloseOutlined,
  DesktopOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import React from 'react';
import styles from '../styles/workspace.less';
import {
  MAX_CONCURRENT_TABS,
  type SessionTab,
  type SessionTabSummary,
  type TextFn,
} from '../types';

export function WorkspaceTabBar({
  tabs,
  activeTabKey,
  summaries,
  onSelect,
  onClose,
  onOpenLobby,
  text,
}: {
  tabs: SessionTab[];
  activeTabKey: string;
  summaries: Record<string, SessionTabSummary | undefined>;
  onSelect: (key: string) => void;
  onClose: (key: string) => void;
  onOpenLobby: () => void;
  text: TextFn;
}) {
  if (tabs.length < 2) return null;
  const atLimit = tabs.length >= MAX_CONCURRENT_TABS;
  return (
    <nav
      className={styles.tabStrip}
      aria-label={text('sessionTabs', 'Remote sessions')}
      data-session-tabs
    >
      <div
        className={styles.tabStripScroll}
        role="tablist"
        aria-label={text('sessionTabs', 'Remote sessions')}
      >
        {tabs.map((tab) => {
          const summary = summaries[tab.key];
          const isActive = tab.key === activeTabKey;
          const dotState = summary?.connected
            ? 'connected'
            : summary?.state === 'failed' || summary?.state === 'closed'
              ? 'failed'
              : 'connecting';
          const title = summary?.deviceName || tab.deviceName || tab.targetId;
          const isCamera = tab.mode === 'camera';
          const accessibleTitle = isCamera
            ? `${title} · ${text('modeCamera', 'Camera')}`
            : title;
          return (
            <div
              key={tab.key}
              className={styles.tabItem}
              data-active={isActive}
              data-session-tab={tab.targetId}
            >
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                className={styles.tabSelectBtn}
                title={`${accessibleTitle} (${tab.targetId})`}
                onClick={() => onSelect(tab.key)}
              >
                <i className={styles.tabDot} data-state={dotState} />
                {isCamera ? (
                  <CameraOutlined aria-hidden="true" />
                ) : (
                  <DesktopOutlined aria-hidden="true" />
                )}
                <span>{title}</span>
                {summary?.recording && <i className={styles.tabRecDot} />}
                {(summary?.unread ?? 0) > 0 && (
                  <b className={styles.tabUnread}>{summary?.unread}</b>
                )}
              </button>
              <button
                type="button"
                className={styles.tabCloseBtn}
                aria-label={`${text('closeTab', 'Close session')} ${accessibleTitle}`}
                title={text('disconnect', 'Disconnect')}
                onClick={() => onClose(tab.key)}
              >
                <CloseOutlined />
              </button>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className={styles.tabNewBtn}
        disabled={atLimit}
        title={
          atLimit
            ? text('tabLimitReached', 'Maximum 8 concurrent sessions reached')
            : text('newSessionTab', 'New session')
        }
        onClick={onOpenLobby}
      >
        <PlusOutlined />
        <span>
          {text('newSessionTab', 'New session')} ({tabs.length}/
          {MAX_CONCURRENT_TABS})
        </span>
      </button>
    </nav>
  );
}
