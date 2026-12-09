import {
  DesktopOutlined,
  LeftOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { useIntl, useModel } from '@umijs/max';
import { Alert, Button, Spin } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import {
  getWebClientDeviceGroups,
  getWebClientDevices,
  type WebClientDeviceGroup,
  type WebClientDevicesQuery,
  webClientHttpStatus,
} from '@/services/rustdesk-console/webClient';
import {
  DeviceGridCard,
  DeviceListRow,
  type DeviceMeta,
  toDeviceMeta,
} from './components/DeviceCards';
import {
  DeviceFilterBar,
  type DeviceFilterState,
} from './components/DeviceFilterBar';
import styles from './styles/device-picker.less';
import {
  type LobbyViewMode,
  readLobbyViewMode,
  writeLobbyViewMode,
} from './use-recent-devices';

const PAGE_SIZE = 12;

const DEFAULT_FILTER: DeviceFilterState = {
  online: false,
  keyword: '',
  os: '',
  groupGuid: '',
  sort: 'default',
  page: 1,
  revision: 0,
};

function buildDevicesQuery(
  filter: DeviceFilterState,
  advancedFiltersSupported: boolean,
): WebClientDevicesQuery {
  const base: WebClientDevicesQuery = {
    current: filter.page,
    pageSize: PAGE_SIZE,
    ...(filter.online ? { is_online: '1' } : {}),
  };
  if (!advancedFiltersSupported) {
    return {
      ...base,
      ...(filter.keyword ? { id: filter.keyword } : {}),
    };
  }
  return {
    ...base,
    ...(filter.keyword ? { keyword: filter.keyword } : {}),
    ...(filter.os ? { os_family: filter.os } : {}),
    ...(filter.groupGuid ? { device_group_guid: filter.groupGuid } : {}),
    ...(filter.sort === 'last_online'
      ? { sort_by: 'last_online', sort_order: 'desc' }
      : filter.sort === 'device_name'
        ? { sort_by: 'device_name', sort_order: 'asc' }
        : filter.sort === 'id'
          ? { sort_by: 'id', sort_order: 'asc' }
          : {}),
  };
}

export function DevicePicker({
  disabled,
  canViewCamera = false,
  onConnect,
  onConnectWithMeta,
  onToggleFavorite,
  isFavorite,
}: {
  disabled: boolean;
  canViewCamera?: boolean;
  onConnect: (id: string) => void;
  onConnectWithMeta?: (device: DeviceMeta) => void;
  onToggleFavorite?: (device: DeviceMeta) => void;
  isFavorite?: (id: string) => boolean;
}) {
  const intl = useIntl();
  const text = (key: string, fallback: string) =>
    intl.formatMessage({ id: `webClient.${key}`, defaultMessage: fallback });
  const { initialState } = useModel('@@initialState');
  const owner = initialState?.currentUser;

  const [viewMode, setViewMode] = useState<LobbyViewMode>(() =>
    readLobbyViewMode(),
  );
  const [copiedId, setCopiedId] = useState<string>();
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimeout(copyTimerRef.current);
      clearTimeout(searchTimerRef.current);
    };
  }, []);

  const [ownerState, setOwnerState] = useState<{
    owner: typeof owner;
    filter: DeviceFilterState;
    searchDraft: string;
  }>({
    owner,
    filter: DEFAULT_FILTER,
    searchDraft: '',
  });

  // Reset filters and search draft immediately when the signed-in account changes.
  useEffect(() => {
    setOwnerState((prev) =>
      prev.owner === owner
        ? prev
        : { owner, filter: DEFAULT_FILTER, searchDraft: '' },
    );
  }, [owner]);

  const filter =
    ownerState.owner === owner ? ownerState.filter : DEFAULT_FILTER;
  const searchDraft = ownerState.owner === owner ? ownerState.searchDraft : '';

  const updateFilter = (patch: Partial<DeviceFilterState>) => {
    setOwnerState((prev) => {
      const base = prev.owner === owner ? prev.filter : DEFAULT_FILTER;
      const draft = prev.owner === owner ? prev.searchDraft : '';
      return { owner, filter: { ...base, ...patch }, searchDraft: draft };
    });
  };

  const setSearchDraft = (value: string) => {
    setOwnerState((prev) => {
      const base = prev.owner === owner ? prev.filter : DEFAULT_FILTER;
      return { owner, filter: base, searchDraft: value };
    });
  };

  // Debounce keyword search cleanly without firing across account switches
  // or resurrecting a cleared draft.
  useEffect(() => {
    const trimmed = searchDraft.trim();
    clearTimeout(searchTimerRef.current);
    if (trimmed === filter.keyword) return;
    searchTimerRef.current = setTimeout(() => {
      setOwnerState((prev) => {
        if (
          prev.owner !== owner ||
          prev.searchDraft.trim() !== trimmed ||
          prev.filter.keyword === trimmed
        ) {
          return prev;
        }
        return {
          ...prev,
          filter: { ...prev.filter, keyword: trimmed, page: 1 },
        };
      });
    }, 240);
    return () => clearTimeout(searchTimerRef.current);
  }, [owner, searchDraft, filter.keyword]);

  const [groupsRetry, setGroupsRetry] = useState(0);
  const [groupsState, setGroupsState] = useState<{
    owner: typeof owner;
    data: WebClientDeviceGroup[];
    unsupported: boolean;
    failed: boolean;
  }>();

  useEffect(() => {
    if (!owner) {
      setGroupsState(undefined);
      return;
    }
    const controller = new AbortController();
    void getWebClientDeviceGroups({ signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        const data = Array.isArray(res?.data) ? res.data : [];
        setGroupsState({ owner, data, unsupported: false, failed: false });
        setOwnerState((prev) => {
          if (
            prev.owner !== owner ||
            !prev.filter.groupGuid ||
            data.some((group) => group.guid === prev.filter.groupGuid)
          ) {
            return prev;
          }
          return {
            ...prev,
            filter: { ...prev.filter, groupGuid: '', page: 1 },
          };
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const unsupported = webClientHttpStatus(error) === 404;
        if (unsupported) {
          setGroupsState({ owner, data: [], unsupported: true, failed: false });
          setOwnerState((prev) => {
            if (prev.owner !== owner) return prev;
            return {
              ...prev,
              filter: {
                ...prev.filter,
                groupGuid: '',
                os: '',
                sort: 'default',
                page: 1,
              },
            };
          });
          return;
        }
        // Keep the last successfully loaded groups (or legacy 404 degradation)
        // for this account on transient failures so active filters stay visible
        // and older backends never break degradation on a failed refresh.
        setGroupsState((prev) => {
          const sameOwner = prev && prev.owner === owner;
          if (sameOwner && prev.unsupported) {
            return { owner, data: [], unsupported: true, failed: false };
          }
          return {
            owner,
            data: sameOwner ? prev.data : [],
            unsupported: false,
            failed: true,
          };
        });
      });
    return () => controller.abort();
  }, [owner, filter.revision, groupsRetry]);

  const groups =
    groupsState && groupsState.owner === owner ? groupsState.data : [];
  const groupsFailed = Boolean(
    groupsState && groupsState.owner === owner && groupsState.failed,
  );
  const advancedFiltersSupported = !(
    groupsState &&
    groupsState.owner === owner &&
    groupsState.unsupported
  );

  const [result, setResult] = useState<{
    owner: typeof owner;
    filter: DeviceFilterState;
    advanced: boolean;
    data: API.DeviceItem[];
    total: number;
    failed?: boolean;
  }>();

  useEffect(() => {
    if (!owner) return;
    const controller = new AbortController();
    const params = buildDevicesQuery(filter, advancedFiltersSupported);
    void getWebClientDevices(params, { signal: controller.signal })
      .then((value) => {
        if (!controller.signal.aborted) {
          setResult({
            owner,
            filter,
            advanced: advancedFiltersSupported,
            data: value.data,
            total: value.total,
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult({
            owner,
            filter,
            advanced: advancedFiltersSupported,
            data: [],
            total: 0,
            failed: true,
          });
        }
      });
    return () => controller.abort();
  }, [owner, filter, advancedFiltersSupported]);

  // Mask stale results synchronously on account or filter changes.
  const current =
    result?.owner === owner &&
    result?.filter === filter &&
    result?.advanced === advancedFiltersSupported
      ? result
      : undefined;
  const loading = !!owner && !current;
  const pages = Math.max(1, Math.ceil((current?.total || 0) / PAGE_SIZE));

  const launch = (device: API.DeviceItem) => {
    if (onConnectWithMeta)
      onConnectWithMeta({ ...toDeviceMeta(device), mode: 'desktop' });
    else onConnect(device.id);
  };
  const launchCamera =
    canViewCamera && onConnectWithMeta
      ? (device: API.DeviceItem) =>
          onConnectWithMeta({ ...toDeviceMeta(device), mode: 'camera' })
      : undefined;

  const copyDeviceId = (deviceId: string) => {
    const write = navigator.clipboard?.writeText?.(deviceId);
    if (!write) return;
    void write
      .then(() => {
        if (!mountedRef.current) return;
        clearTimeout(copyTimerRef.current);
        setCopiedId(deviceId);
        copyTimerRef.current = setTimeout(() => {
          setCopiedId((curr) => (curr === deviceId ? undefined : curr));
        }, 1500);
      })
      .catch(() => {});
  };

  const switchView = (next: LobbyViewMode) => {
    setViewMode(next);
    writeLobbyViewMode(next);
  };

  const hasActiveFilter = Boolean(
    filter.keyword || filter.os || filter.groupGuid || filter.online,
  );

  const clearFilters = () => {
    clearTimeout(searchTimerRef.current);
    setOwnerState((prev) => {
      const base = prev.owner === owner ? prev.filter : DEFAULT_FILTER;
      return {
        owner,
        searchDraft: '',
        filter: {
          ...base,
          keyword: '',
          os: '',
          groupGuid: '',
          online: false,
          page: 1,
        },
      };
    });
  };

  return (
    <section
      className={styles.devicesHub}
      aria-label={text('devicesTitle', 'Accessible devices')}
    >
      <div className={styles.devicesToolbar}>
        <div className={styles.devicesTitleGroup}>
          <h2>{text('devicesTitle', 'Accessible devices')}</h2>
          {current && (
            <span className={styles.countBadge}>{current.total}</span>
          )}
        </div>
        <DeviceFilterBar
          searchDraft={searchDraft}
          onSearchDraftChange={setSearchDraft}
          onCommitSearch={() => {
            clearTimeout(searchTimerRef.current);
            const trimmed = searchDraft.trim();
            if (trimmed !== filter.keyword) {
              updateFilter({ keyword: trimmed, page: 1 });
            }
          }}
          filter={filter}
          onFilterChange={updateFilter}
          groups={groups}
          advancedFiltersSupported={advancedFiltersSupported}
          hasActiveFilter={hasActiveFilter}
          onClearFilters={clearFilters}
          viewMode={viewMode}
          onSwitchView={switchView}
          loading={loading}
          onRefresh={() => updateFilter({ revision: filter.revision + 1 })}
          text={text}
        />
      </div>

      {groupsFailed && (
        <Alert
          type="warning"
          showIcon
          className={styles.groupsErrorAlert}
          title={text(
            'groupsLoadFailed',
            'Could not load device groups. Retry to update the group filter.',
          )}
          action={
            <Button
              size="small"
              onClick={() => setGroupsRetry((count) => count + 1)}
            >
              {text('retry', 'Retry')}
            </Button>
          }
        />
      )}

      {loading ? (
        <div className={styles.deviceEmpty} role="status">
          <Spin />
        </div>
      ) : current?.failed ? (
        <Alert
          type="warning"
          showIcon
          title={text(
            'devicesFailed',
            'Could not load devices. Refresh to retry. Entering an ID also requires device authorization.',
          )}
        />
      ) : !current?.data.length ? (
        <div className={styles.deviceEmpty}>
          <DesktopOutlined style={{ fontSize: 28, opacity: 0.45 }} />
          <p style={{ margin: 0 }}>
            {hasActiveFilter
              ? text(
                  'devicesFilterEmpty',
                  'No devices match the current filters.',
                )
              : text(
                  'devicesEmpty',
                  'Your role has no available devices. Ask an administrator to configure its device scope.',
                )}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className={styles.deviceGrid}>
          {current.data.map((device) => (
            <DeviceGridCard
              key={device.guid || device.id}
              device={device}
              disabled={disabled}
              favorite={isFavorite?.(device.id) ?? false}
              copied={copiedId === device.id}
              onLaunch={launch}
              onLaunchCamera={
                launchCamera && device.can_view_camera === true
                  ? launchCamera
                  : undefined
              }
              onToggleFavorite={onToggleFavorite}
              onCopyId={copyDeviceId}
              text={text}
            />
          ))}
        </div>
      ) : (
        <div className={styles.deviceListWrap}>
          <table
            className={styles.deviceListTable}
            aria-label={text('devicesTitle', 'Accessible devices')}
          >
            <thead>
              <tr className={styles.deviceListHead}>
                <th scope="col">{text('deviceColumnName', 'Device')}</th>
                <th scope="col" className={styles.colId}>
                  {text('id', 'Remote ID')}
                </th>
                <th scope="col" className={styles.colMeta}>
                  {text('osFilter', 'Operating system')}
                </th>
                <th scope="col" className={styles.colGroup}>
                  {text('deviceGroupFilter', 'Device group')}
                </th>
                <th scope="col" className={styles.colActions}>
                  {text('deviceColumnActions', 'Actions')}
                </th>
              </tr>
            </thead>
            <tbody>
              {current.data.map((device) => (
                <DeviceListRow
                  key={device.guid || device.id}
                  device={device}
                  disabled={disabled}
                  favorite={isFavorite?.(device.id) ?? false}
                  copied={copiedId === device.id}
                  onLaunch={launch}
                  onLaunchCamera={
                    launchCamera && device.can_view_camera === true
                      ? launchCamera
                      : undefined
                  }
                  onToggleFavorite={onToggleFavorite}
                  onCopyId={copyDeviceId}
                  text={text}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !!current?.total && (
        <div className={styles.devicePagination}>
          <span>
            {current.total} {text('deviceCount', 'devices')}
          </span>
          <div className={styles.pageButtons}>
            <Button
              aria-label={text('previous', 'Previous')}
              icon={<LeftOutlined />}
              disabled={filter.page <= 1}
              onClick={() => updateFilter({ page: filter.page - 1 })}
            />
            <span>
              {filter.page} / {pages}
            </span>
            <Button
              aria-label={text('next', 'Next')}
              icon={<RightOutlined />}
              disabled={filter.page >= pages}
              onClick={() => updateFilter({ page: filter.page + 1 })}
            />
          </div>
        </div>
      )}
    </section>
  );
}
