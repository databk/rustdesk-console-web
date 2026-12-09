import {
  CameraOutlined,
  CheckOutlined,
  CopyOutlined,
  StarFilled,
  StarOutlined,
} from '@ant-design/icons';
import React from 'react';
import styles from '../styles/device-picker.less';
import type { SessionMode } from '../types';
import { OsIcon } from './OsBadge';

export interface DeviceMeta {
  id: string;
  name?: string;
  os?: string;
  group?: string;
  mode?: SessionMode;
  canViewCamera?: boolean;
}

export function toDeviceMeta(device: API.DeviceItem): DeviceMeta {
  return {
    id: device.id,
    name: device.info?.device_name || undefined,
    os: device.info?.os || undefined,
    group: device.device_group_name || undefined,
    ...(typeof device.can_view_camera === 'boolean'
      ? { canViewCamera: device.can_view_camera }
      : {}),
  };
}

function DeviceQuickActions({
  device,
  disabled,
  favorite,
  copied,
  onLaunchCamera,
  onToggleFavorite,
  onCopyId,
  text,
}: {
  device: API.DeviceItem;
  disabled: boolean;
  favorite: boolean;
  copied: boolean;
  onLaunchCamera?: (device: API.DeviceItem) => void;
  onToggleFavorite?: (meta: DeviceMeta) => void;
  onCopyId: (id: string) => void;
  text: (key: string, fallback: string) => string;
}) {
  const name = device.info?.device_name || device.id;
  const cameraLabel = text('connectCamera', 'View camera');
  const favLabel = text(
    favorite ? 'unfavoriteDevice' : 'favoriteDevice',
    favorite ? 'Remove from favorites' : 'Pin to favorites',
  );
  const copyLabel = copied
    ? text('copiedId', 'Copied')
    : text('copyDeviceId', 'Copy ID');
  return (
    <div className={styles.cardQuickActions}>
      {onLaunchCamera && (
        <button
          type="button"
          disabled={disabled}
          aria-label={`${cameraLabel}: ${name}`}
          title={cameraLabel}
          onClick={() => onLaunchCamera(device)}
        >
          <CameraOutlined />
        </button>
      )}
      {onToggleFavorite && (
        <button
          type="button"
          data-fav={favorite}
          aria-label={favLabel}
          title={favLabel}
          onClick={() => onToggleFavorite(toDeviceMeta(device))}
        >
          {favorite ? <StarFilled /> : <StarOutlined />}
        </button>
      )}
      <button
        type="button"
        data-copied={copied}
        aria-label={`${copyLabel}: ${device.id}`}
        title={copyLabel}
        onClick={() => onCopyId(device.id)}
      >
        {copied ? <CheckOutlined /> : <CopyOutlined />}
      </button>
    </div>
  );
}

export function DeviceGridCard({
  device,
  disabled,
  favorite,
  copied,
  onLaunch,
  onLaunchCamera,
  onToggleFavorite,
  onCopyId,
  text,
}: {
  device: API.DeviceItem;
  disabled: boolean;
  favorite: boolean;
  copied: boolean;
  onLaunch: (device: API.DeviceItem) => void;
  onLaunchCamera?: (device: API.DeviceItem) => void;
  onToggleFavorite?: (meta: DeviceMeta) => void;
  onCopyId: (id: string) => void;
  text: (key: string, fallback: string) => string;
}) {
  const name = device.info?.device_name || device.id;
  const presenceLabel = text(
    device.is_online ? 'deviceOnline' : 'deviceOffline',
    device.is_online ? 'Online' : 'Offline',
  );
  return (
    <div className={styles.deviceCard} data-online={!!device.is_online}>
      <button
        type="button"
        disabled={disabled}
        className={styles.deviceCardPrimary}
        onClick={() => onLaunch(device)}
        aria-label={`${text('connect', 'Connect')}: ${name} (${device.id})`}
      >
        <span className={styles.osTile} data-online={!!device.is_online}>
          <OsIcon os={device.info?.os} size={18} />
        </span>
        <span className={styles.deviceIdentity}>
          <strong title={name}>{name}</strong>
          <span className={styles.deviceIdLine}>
            <span>{device.id}</span>
            {device.info?.version && <span>· v{device.info.version}</span>}
          </span>
        </span>
      </button>
      <div className={styles.deviceCardFooter}>
        <div className={styles.deviceTags}>
          <span className={styles.presenceTag} data-online={!!device.is_online}>
            <i />
            {presenceLabel}
          </span>
          {device.info?.os && (
            <span className={styles.metaTag} title={device.info.os}>
              {device.info.os}
            </span>
          )}
          {device.device_group_name && (
            <span className={styles.metaTag} title={device.device_group_name}>
              {device.device_group_name}
            </span>
          )}
        </div>
        <DeviceQuickActions
          device={device}
          disabled={disabled}
          favorite={favorite}
          copied={copied}
          onLaunchCamera={onLaunchCamera}
          onToggleFavorite={onToggleFavorite}
          onCopyId={onCopyId}
          text={text}
        />
      </div>
    </div>
  );
}

export function DeviceListRow({
  device,
  disabled,
  favorite,
  copied,
  onLaunch,
  onLaunchCamera,
  onToggleFavorite,
  onCopyId,
  text,
}: {
  device: API.DeviceItem;
  disabled: boolean;
  favorite: boolean;
  copied: boolean;
  onLaunch: (device: API.DeviceItem) => void;
  onLaunchCamera?: (device: API.DeviceItem) => void;
  onToggleFavorite?: (meta: DeviceMeta) => void;
  onCopyId: (id: string) => void;
  text: (key: string, fallback: string) => string;
}) {
  const name = device.info?.device_name || device.id;
  const presenceLabel = text(
    device.is_online ? 'deviceOnline' : 'deviceOffline',
    device.is_online ? 'Online' : 'Offline',
  );
  const secondaryMeta = [device.info?.os, device.device_group_name]
    .filter(Boolean)
    .join(' · ');
  return (
    <tr className={styles.deviceListRow} data-online={!!device.is_online}>
      <td>
        <button
          type="button"
          disabled={disabled}
          className={styles.deviceListName}
          onClick={() => onLaunch(device)}
          aria-label={`${text('connect', 'Connect')}: ${name} (${device.id}) · ${presenceLabel}`}
        >
          <span
            className={styles.presenceDot}
            data-online={!!device.is_online}
            title={presenceLabel}
            aria-hidden="true"
          />
          <OsIcon os={device.info?.os} size={16} />
          <span className={styles.deviceListIdentity}>
            <strong title={name}>{name}</strong>
            <span
              className={styles.deviceListSubMeta}
              data-has-extra={Boolean(secondaryMeta)}
            >
              <span className={styles.deviceListSubId}>{device.id}</span>
              {secondaryMeta && (
                <span
                  className={styles.deviceListSubExtra}
                  title={secondaryMeta}
                >
                  {secondaryMeta}
                </span>
              )}
            </span>
          </span>
        </button>
      </td>
      <td className={`${styles.deviceListCell} ${styles.deviceListMono}`}>
        {device.id}
      </td>
      <td className={styles.deviceListCell} title={device.info?.os || '—'}>
        {device.info?.os || '—'}
      </td>
      <td
        className={styles.deviceListCell}
        title={device.device_group_name || '—'}
      >
        {device.device_group_name || '—'}
      </td>
      <td className={styles.colActions}>
        <DeviceQuickActions
          device={device}
          disabled={disabled}
          favorite={favorite}
          copied={copied}
          onLaunchCamera={onLaunchCamera}
          onToggleFavorite={onToggleFavorite}
          onCopyId={onCopyId}
          text={text}
        />
      </td>
    </tr>
  );
}
