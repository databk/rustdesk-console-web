import {
  ArrowRightOutlined,
  CameraOutlined,
  CloseOutlined,
  DesktopOutlined,
  SafetyCertificateOutlined,
  StarFilled,
  StarOutlined,
  SwapOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { Alert, Button, Input, Switch } from 'antd';
import React from 'react';
import { DevicePicker } from '../devices';
import styles from '../styles/lobby.less';
import {
  getFloatingCameraStatusLabel,
  MAX_CONCURRENT_TABS,
  type SessionMode,
  type SessionTab,
  type SessionTabSummary,
} from '../types';
import type { RecentDeviceEntry } from '../use-recent-devices';
import { OsIcon } from './OsBadge';

export function LobbyView({
  hidden,
  ready,
  activeSession,
  connectDisabled = false,
  state,
  connected,
  targetId,
  onTargetIdChange,
  canViewCamera = false,
  connectMode = 'desktop',
  onConnectModeChange,
  webrtcEnabled,
  preferWebRtc,
  onPreferWebRtcChange,
  recentEntries,
  onToggleFavorite,
  onRemoveRecent,
  isFavorite,
  onConnect,
  onConnectWithMeta,
  activeTabs,
  tabSummaries,
  onSelectTab,
  onCloseTab,
  errorCode,
  onDismissError,
  text,
}: {
  hidden: boolean;
  ready: boolean;
  activeSession: boolean;
  connectDisabled?: boolean;
  state: string;
  connected: boolean;
  targetId: string;
  onTargetIdChange: (value: string) => void;
  canViewCamera?: boolean;
  connectMode?: SessionMode;
  onConnectModeChange?: (mode: SessionMode) => void;
  webrtcEnabled: boolean;
  preferWebRtc: boolean;
  onPreferWebRtcChange: (checked: boolean) => void;
  recentEntries: RecentDeviceEntry[];
  onToggleFavorite: (device: {
    id: string;
    name?: string;
    os?: string;
    group?: string;
  }) => void;
  onRemoveRecent: (id: string) => void;
  isFavorite: (id: string) => boolean;
  onConnect: (targetId?: string) => void;
  onConnectWithMeta: (device: {
    id: string;
    name?: string;
    os?: string;
    group?: string;
    mode?: SessionMode;
    canViewCamera?: boolean;
  }) => void;
  activeTabs?: SessionTab[];
  tabSummaries?: Record<string, SessionTabSummary | undefined>;
  onSelectTab?: (key: string) => void;
  onCloseTab?: (key: string) => void;
  errorCode?: string;
  onDismissError?: () => void;
  text: (key: string, fallback: string) => string;
}) {
  const blocked = !ready || activeSession || connectDisabled;
  const backgroundCameraSummary =
    !hidden && activeTabs?.length
      ? activeTabs
          .map((tab) => {
            if (tab.mode === 'camera') return '';
            const camStatus = tabSummaries?.[tab.key]?.cameraStatus;
            if (!camStatus || camStatus === 'idle') return '';
            const name =
              tabSummaries?.[tab.key]?.deviceName ||
              tab.deviceName ||
              tab.targetId;
            return `${name}: ${getFloatingCameraStatusLabel(camStatus, text)}`;
          })
          .filter(Boolean)
          .join('; ')
      : '';
  return (
    <section
      className={styles.lobbyShell}
      data-device-selection
      hidden={hidden}
      aria-label={text('selectDevice', 'Choose a device')}
    >
      {activeTabs && activeTabs.length > 0 && onSelectTab && onCloseTab && (
        <section
          className={styles.activeSessionsBanner}
          aria-label={text('activeSessionsTitle', 'Active sessions')}
        >
          <span className={styles.activeSessionsLabel}>
            <DesktopOutlined />
            {text('activeSessionsTitle', 'Active sessions')} (
            {activeTabs.length}/{MAX_CONCURRENT_TABS})
          </span>
          <div className={styles.activeSessionsList}>
            {activeTabs.map((tab) => {
              const sum = tabSummaries?.[tab.key];
              const failed = sum?.state === 'failed';
              const isCamera = tab.mode === 'camera';
              const baseLabel =
                sum?.deviceName || tab.deviceName || tab.targetId;
              const cameraStatus = !isCamera ? sum?.cameraStatus : undefined;
              const cameraLabel =
                cameraStatus && cameraStatus !== 'idle'
                  ? getFloatingCameraStatusLabel(cameraStatus, text)
                  : '';
              const label = isCamera
                ? `${baseLabel} · ${text('modeCamera', 'Camera')}`
                : baseLabel;
              return (
                <span
                  key={tab.key}
                  className={styles.activeSessionChip}
                  data-failed={failed}
                >
                  <button
                    type="button"
                    className={styles.activeSessionJump}
                    onClick={() => onSelectTab(tab.key)}
                  >
                    <span
                      className={styles.statusDot}
                      data-connected={!!sum?.connected}
                      data-failed={failed}
                    />
                    {isCamera && <CameraOutlined aria-hidden="true" />}
                    {cameraLabel && cameraStatus && cameraStatus !== 'idle' && (
                      <span
                        className={styles.activeSessionCamera}
                        role="img"
                        data-camera-status={cameraStatus}
                        aria-label={cameraLabel}
                        title={cameraLabel}
                      >
                        <CameraOutlined aria-hidden="true" />
                      </span>
                    )}
                    <span>{label}</span>
                  </button>
                  <button
                    type="button"
                    className={styles.activeSessionClose}
                    aria-label={`${text('closeTab', 'Close session')} ${label}`}
                    onClick={() => onCloseTab(tab.key)}
                  >
                    <CloseOutlined />
                  </button>
                </span>
              );
            })}
          </div>
        </section>
      )}
      <span
        className={styles.srOnly}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-lobby-camera-live-status
      >
        {backgroundCameraSummary}
      </span>

      {!hidden && errorCode && (
        <Alert
          type={errorCode === 'password' ? 'warning' : 'error'}
          showIcon
          closable={!!onDismissError}
          onClose={onDismissError}
          message={text(
            `error.${errorCode}`,
            'The operation failed. Disconnect and try again.',
          )}
        />
      )}

      <div className={styles.commandCard}>
        <div className={styles.commandTopRow}>
          <div className={styles.lobbyTitleGroup}>
            <span className={styles.lobbyEmblem} aria-hidden="true">
              <DesktopOutlined />
            </span>
            <div>
              <h1>{text('title', 'Web Client')}</h1>
              <p className={styles.lobbySubtitle}>
                {text(
                  'lobbySubtitle',
                  'End-to-end encrypted browser remote control and file transfer.',
                )}
              </p>
            </div>
          </div>
          <div className={styles.commandStatusGroup}>
            <span
              className={styles.statusPill}
              data-connected={connected}
              role="status"
              aria-live="polite"
            >
              <span
                className={styles.statusDot}
                data-connected={
                  connected ||
                  (ready && (state === 'idle' || state === 'closed'))
                }
                data-failed={state === 'failed'}
              />
              {ready && (state === 'idle' || state === 'closed')
                ? text('engineReady', 'Ready')
                : text(`state.${state}`, state)}
            </span>
          </div>
        </div>

        <div className={styles.commandFormRow}>
          <div className={styles.commandInputWrap}>
            <Input
              id="web-client-target"
              allowClear
              aria-label={text('id', 'Remote ID')}
              placeholder={text('idPlaceholder', 'Enter the device ID')}
              value={targetId}
              onChange={(event) => onTargetIdChange(event.target.value)}
              onPressEnter={() => {
                if (!blocked && targetId.trim()) onConnect();
              }}
              disabled={activeSession}
              maxLength={256}
            />
          </div>

          {canViewCamera && onConnectModeChange && (
            <fieldset
              className={styles.modeSegment}
              aria-label={text('connectionMode', 'Connection mode')}
            >
              <button
                type="button"
                aria-pressed={connectMode === 'desktop'}
                disabled={activeSession}
                onClick={() => onConnectModeChange('desktop')}
              >
                <DesktopOutlined aria-hidden="true" />
                <span>{text('modeDesktop', 'Desktop')}</span>
              </button>
              <button
                type="button"
                aria-pressed={connectMode === 'camera'}
                disabled={activeSession}
                onClick={() => onConnectModeChange('camera')}
              >
                <CameraOutlined aria-hidden="true" />
                <span>{text('modeCamera', 'Camera')}</span>
              </button>
            </fieldset>
          )}

          {webrtcEnabled && connectMode !== 'camera' && (
            <div className={styles.webrtcTogglePill}>
              <label htmlFor="web-client-prefer-webrtc">
                {preferWebRtc ? <ThunderboltOutlined /> : <SwapOutlined />}
                <span>{text('preferWebRtc', 'Prefer WebRTC P2P direct')}</span>
              </label>
              <Switch
                id="web-client-prefer-webrtc"
                size="small"
                aria-label={text('preferWebRtc', 'Prefer WebRTC P2P direct')}
                checked={preferWebRtc}
                disabled={activeSession}
                onChange={onPreferWebRtcChange}
              />
            </div>
          )}

          <Button
            type="primary"
            className={styles.connectButton}
            icon={<ArrowRightOutlined />}
            onClick={() => onConnect()}
            disabled={blocked || !targetId.trim()}
          >
            {text('connect', 'Connect')}
          </Button>
        </div>

        <div className={styles.commandFootRow}>
          <span className={styles.commandHintItem}>
            <SafetyCertificateOutlined />
            {text(
              'connectionApproval',
              'The remote device must approve the connection, or you can use its password.',
            )}
          </span>
          {webrtcEnabled && connectMode !== 'camera' && (
            <span>
              {preferWebRtc
                ? text(
                    'preferWebRtcOnHint',
                    'Try direct P2P first; automatically falls back to relay on failure.',
                  )
                : text(
                    'preferWebRtcOffHint',
                    'Use Console encrypted relay only for this connection.',
                  )}
            </span>
          )}
        </div>
      </div>

      {recentEntries.length > 0 && (
        <section
          className={styles.recentSection}
          aria-label={text('recentDevicesTitle', 'Recent & pinned')}
        >
          <div className={styles.sectionHeader}>
            <h2>{text('recentDevicesTitle', 'Recent & pinned')}</h2>
          </div>
          <div className={styles.recentRail}>
            {recentEntries.map((entry) => {
              const label = entry.name || entry.id;
              return (
                <div key={entry.id} className={styles.recentCard}>
                  <button
                    type="button"
                    className={styles.recentMain}
                    disabled={blocked}
                    onClick={() => onConnectWithMeta(entry)}
                    aria-label={`${text('connect', 'Connect')}: ${label} (${entry.id})`}
                  >
                    <span className={styles.osTile}>
                      <OsIcon os={entry.os} size={17} />
                    </span>
                    <span className={styles.recentMeta}>
                      <strong title={label}>{label}</strong>
                      <span>{entry.id}</span>
                    </span>
                  </button>
                  <div className={styles.recentActions}>
                    <button
                      type="button"
                      data-fav={!!entry.favorite}
                      aria-label={text(
                        entry.favorite ? 'unfavoriteDevice' : 'favoriteDevice',
                        entry.favorite
                          ? 'Remove from favorites'
                          : 'Pin to favorites',
                      )}
                      onClick={() => onToggleFavorite(entry)}
                    >
                      {entry.favorite ? <StarFilled /> : <StarOutlined />}
                    </button>
                    <button
                      type="button"
                      aria-label={`${text('removeRecent', 'Remove')}: ${label}`}
                      onClick={() => onRemoveRecent(entry.id)}
                    >
                      <CloseOutlined />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!activeSession && (
        <DevicePicker
          disabled={!ready || connectDisabled}
          canViewCamera={canViewCamera}
          onConnect={(id) => onConnect(id)}
          onConnectWithMeta={onConnectWithMeta}
          onToggleFavorite={onToggleFavorite}
          isFavorite={isFavorite}
        />
      )}
    </section>
  );
}
