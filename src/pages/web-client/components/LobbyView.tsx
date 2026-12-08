import {
  ArrowRightOutlined,
  CloseOutlined,
  DesktopOutlined,
  SafetyCertificateOutlined,
  StarFilled,
  StarOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { Button, Input, Switch } from 'antd';
import React from 'react';
import { DevicePicker } from '../devices';
import styles from '../styles/lobby.less';
import type { RecentDeviceEntry } from '../use-recent-devices';
import { OsIcon } from './OsBadge';

export function LobbyView({
  hidden,
  ready,
  activeSession,
  state,
  connected,
  targetId,
  onTargetIdChange,
  webrtcEnabled,
  preferWebRtc,
  onPreferWebRtcChange,
  recentEntries,
  onToggleFavorite,
  onRemoveRecent,
  isFavorite,
  onConnect,
  onConnectWithMeta,
  text,
}: {
  hidden: boolean;
  ready: boolean;
  activeSession: boolean;
  state: string;
  connected: boolean;
  targetId: string;
  onTargetIdChange: (value: string) => void;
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
  }) => void;
  text: (key: string, fallback: string) => string;
}) {
  return (
    <section
      className={styles.lobbyShell}
      data-device-selection
      hidden={hidden}
      aria-label={text('selectDevice', 'Choose a device')}
    >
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
                data-connected={connected || (ready && state === 'idle')}
                data-failed={state === 'failed'}
              />
              {ready && state === 'idle'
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
                if (ready && !activeSession && targetId.trim()) onConnect();
              }}
              disabled={activeSession}
              maxLength={256}
            />
          </div>

          {webrtcEnabled && (
            <div className={styles.webrtcTogglePill}>
              <label htmlFor="web-client-prefer-webrtc">
                <ThunderboltOutlined />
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
            disabled={!ready || activeSession || !targetId.trim()}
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
          {webrtcEnabled && (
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
                    disabled={!ready || activeSession}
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
          disabled={!ready}
          onConnect={(id) => onConnect(id)}
          onConnectWithMeta={onConnectWithMeta}
          onToggleFavorite={onToggleFavorite}
          isFavorite={isFavorite}
        />
      )}
    </section>
  );
}
