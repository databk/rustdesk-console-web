import {
  AppstoreOutlined,
  ReloadOutlined,
  SearchOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { Button, Input, Switch } from 'antd';
import React from 'react';
import type {
  WebClientDeviceGroup,
  WebClientOsFamily,
} from '@/services/rustdesk-console/webClient';
import styles from '../styles/device-picker.less';
import type { LobbyViewMode } from '../use-recent-devices';

export type SortChoice = 'default' | 'last_online' | 'device_name' | 'id';

export interface DeviceFilterState {
  online: boolean;
  keyword: string;
  os: WebClientOsFamily | '';
  groupGuid: string;
  sort: SortChoice;
  page: number;
  revision: number;
}

export function DeviceFilterBar({
  searchDraft,
  onSearchDraftChange,
  onCommitSearch,
  filter,
  onFilterChange,
  groups,
  advancedFiltersSupported,
  hasActiveFilter,
  onClearFilters,
  viewMode,
  onSwitchView,
  loading,
  onRefresh,
  text,
}: {
  searchDraft: string;
  onSearchDraftChange: (value: string) => void;
  onCommitSearch: () => void;
  filter: DeviceFilterState;
  onFilterChange: (patch: Partial<DeviceFilterState>) => void;
  groups: WebClientDeviceGroup[];
  advancedFiltersSupported: boolean;
  hasActiveFilter?: boolean;
  onClearFilters?: () => void;
  viewMode: LobbyViewMode;
  onSwitchView: (mode: LobbyViewMode) => void;
  loading: boolean;
  onRefresh: () => void;
  text: (key: string, fallback: string) => string;
}) {
  const showGroupSelect =
    advancedFiltersSupported &&
    (groups.length > 0 || Boolean(filter.groupGuid));
  const selectedGroupMissing =
    Boolean(filter.groupGuid) &&
    !groups.some((group) => group.guid === filter.groupGuid);
  const searchLabel = advancedFiltersSupported
    ? text('deviceSearchPlaceholder', 'Search ID, name, or note')
    : text('deviceSearchIdPlaceholder', 'Search by device ID');
  return (
    <div className={styles.devicesFilterBar}>
      <div className={styles.searchWrap}>
        <Input
          allowClear
          maxLength={256}
          prefix={<SearchOutlined />}
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={searchDraft}
          onChange={(event) => onSearchDraftChange(event.target.value)}
          onPressEnter={onCommitSearch}
        />
      </div>
      {showGroupSelect && (
        <select
          className={styles.filterSelect}
          aria-label={text('deviceGroupFilter', 'Device group')}
          value={filter.groupGuid}
          onChange={(event) =>
            onFilterChange({ groupGuid: event.target.value, page: 1 })
          }
        >
          <option value="">{text('allDeviceGroups', 'All groups')}</option>
          {selectedGroupMissing && (
            <option value={filter.groupGuid}>
              {text('selectedDeviceGroup', 'Selected group')}
            </option>
          )}
          {groups.map((group) => (
            <option key={group.guid} value={group.guid}>
              {group.name}
            </option>
          ))}
        </select>
      )}
      {advancedFiltersSupported && (
        <>
          <select
            className={styles.filterSelect}
            aria-label={text('osFilter', 'Operating system')}
            value={filter.os}
            onChange={(event) =>
              onFilterChange({
                os: event.target.value as WebClientOsFamily | '',
                page: 1,
              })
            }
          >
            <option value="">{text('allSystems', 'All systems')}</option>
            <option value="windows">Windows</option>
            <option value="macos">macOS</option>
            <option value="linux">Linux</option>
            <option value="android">Android</option>
            <option value="ios">iOS</option>
          </select>
          <select
            className={styles.filterSelect}
            aria-label={text('sortDevices', 'Sort devices')}
            value={filter.sort}
            onChange={(event) =>
              onFilterChange({
                sort: event.target.value as SortChoice,
                page: 1,
              })
            }
          >
            <option value="default">
              {text('sortDefault', 'Default order')}
            </option>
            <option value="last_online">
              {text('sortRecentOnline', 'Recently online')}
            </option>
            <option value="device_name">
              {text('sortByName', 'Device name')}
            </option>
            <option value="id">{text('sortById', 'Device ID')}</option>
          </select>
        </>
      )}
      <label
        className={styles.onlineSwitchWrap}
        htmlFor="web-client-online-only"
      >
        <span>{text('devicesOnlineOnly', 'Online only')}</span>
        <Switch
          id="web-client-online-only"
          size="small"
          aria-label={text('devicesOnlineOnly', 'Online only')}
          checked={filter.online}
          onChange={(online) => onFilterChange({ online, page: 1 })}
        />
      </label>
      {hasActiveFilter && onClearFilters && (
        <button
          type="button"
          className={styles.clearFiltersBtn}
          onClick={onClearFilters}
        >
          {text('clearFilters', 'Clear filters')}
        </button>
      )}
      <fieldset
        className={styles.viewToggle}
        aria-label={text('viewLayout', 'View layout')}
      >
        <button
          type="button"
          aria-pressed={viewMode === 'grid'}
          aria-label={text('gridView', 'Grid view')}
          title={text('gridView', 'Grid view')}
          onClick={() => onSwitchView('grid')}
        >
          <AppstoreOutlined />
        </button>
        <button
          type="button"
          aria-pressed={viewMode === 'list'}
          aria-label={text('listView', 'List view')}
          title={text('listView', 'List view')}
          onClick={() => onSwitchView('list')}
        >
          <UnorderedListOutlined />
        </button>
      </fieldset>
      <Button
        icon={<ReloadOutlined />}
        disabled={loading}
        aria-label={text('devicesRefresh', 'Refresh devices')}
        onClick={onRefresh}
      />
    </div>
  );
}
