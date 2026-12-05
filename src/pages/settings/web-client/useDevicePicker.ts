import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getAdminDeviceList } from '@/services/rustdesk-console';

function mergeSortedDevices(
  items: API.DeviceItem[],
  pinned?: API.DeviceItem,
): API.DeviceItem[] {
  const byGuid = new Map<string, API.DeviceItem>();
  for (const item of items) {
    if (item?.guid) byGuid.set(item.guid, item);
  }
  if (pinned?.guid && !byGuid.has(pinned.guid)) {
    byGuid.set(pinned.guid, pinned);
  }
  return [...byGuid.values()].sort((a, b) => {
    if (Boolean(a.is_online) !== Boolean(b.is_online)) {
      return a.is_online ? -1 : 1;
    }
    if (a.status !== b.status) return (b.status ?? 0) - (a.status ?? 0);
    return a.id.localeCompare(b.id);
  });
}

const DEVICE_PAGE_SIZE = 50;

export function useDevicePicker() {
  const [devices, setDevices] = useState<API.DeviceItem[]>([]);
  const [hasMoreDevices, setHasMoreDevices] = useState(false);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [selectedDeviceUuid, setSelectedDeviceUuid] = useState<
    string | undefined
  >(undefined);

  const mountedRef = useRef(true);
  const selectedDeviceUuidRef = useRef<string | undefined>(undefined);
  const selectedDeviceItemRef = useRef<API.DeviceItem | undefined>(undefined);
  const deviceSearchRef = useRef('');
  const listPageRef = useRef(1);
  const idPageRef = useRef(0);
  const namePageRef = useRef(0);
  const idHasMoreRef = useRef(false);
  const nameHasMoreRef = useRef(false);
  const listHasMoreRef = useRef(false);
  const deviceSearchSeqRef = useRef(0);
  const deviceSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      deviceSearchSeqRef.current += 1;
      if (deviceSearchTimerRef.current) {
        clearTimeout(deviceSearchTimerRef.current);
      }
    };
  }, []);

  const hydrateInitialDevices = useCallback(
    (items: API.DeviceItem[], total?: number): string | undefined => {
      if (deviceSearchTimerRef.current) {
        clearTimeout(deviceSearchTimerRef.current);
        deviceSearchTimerRef.current = null;
      }
      deviceSearchSeqRef.current += 1;
      setDevicesLoading(false);
      const sorted = mergeSortedDevices(items, selectedDeviceItemRef.current);
      deviceSearchRef.current = '';
      listPageRef.current = 1;
      idPageRef.current = 0;
      namePageRef.current = 0;
      const more =
        total !== undefined ? items.length > 0 && items.length < total : false;
      listHasMoreRef.current = more;
      idHasMoreRef.current = false;
      nameHasMoreRef.current = false;
      setDevices(sorted);
      setHasMoreDevices(more);
      const firstUuid = sorted[0]?.guid;
      const nextUuid =
        selectedDeviceUuidRef.current &&
        sorted.some((d) => d.guid === selectedDeviceUuidRef.current)
          ? selectedDeviceUuidRef.current
          : firstUuid;
      selectedDeviceUuidRef.current = nextUuid;
      selectedDeviceItemRef.current = sorted.find((d) => d.guid === nextUuid);
      setSelectedDeviceUuid(nextUuid);
      return nextUuid;
    },
    [],
  );

  const fetchDevicesPage = useCallback(
    async (keyword: string, append: boolean) => {
      if (
        keyword &&
        append &&
        !idHasMoreRef.current &&
        !nameHasMoreRef.current
      ) {
        return;
      }
      if (!keyword && append && !listHasMoreRef.current) {
        return;
      }
      const seq = ++deviceSearchSeqRef.current;
      setDevicesLoading(true);
      try {
        let fetched: API.DeviceItem[] = [];
        let anySucceeded = false;
        let nextHasMore = false;
        if (keyword) {
          const compactId = keyword.replace(/\s+/g, '');
          const nextIdPage = append ? idPageRef.current + 1 : 1;
          const nextNamePage = append ? namePageRef.current + 1 : 1;
          const shouldFetchId = !append || idHasMoreRef.current;
          const shouldFetchName = !append || nameHasMoreRef.current;
          const [byId, byName] = await Promise.all([
            shouldFetchId
              ? getAdminDeviceList(
                  {
                    current: nextIdPage,
                    pageSize: DEVICE_PAGE_SIZE,
                    id: compactId,
                  },
                  { skipErrorHandler: true },
                )
                  .then((res) => ({ ok: true as const, res }))
                  .catch(() => ({ ok: false as const }))
              : Promise.resolve(null),
            shouldFetchName
              ? getAdminDeviceList(
                  {
                    current: nextNamePage,
                    pageSize: DEVICE_PAGE_SIZE,
                    device_name: keyword,
                  },
                  { skipErrorHandler: true },
                )
                  .then((res) => ({ ok: true as const, res }))
                  .catch(() => ({ ok: false as const }))
              : Promise.resolve(null),
          ]);
          if (!mountedRef.current || seq !== deviceSearchSeqRef.current) return;
          if (byId) {
            if (byId.ok) {
              anySucceeded = true;
              idPageRef.current = nextIdPage;
              const items = byId.res?.data ?? [];
              fetched.push(...items);
              idHasMoreRef.current =
                items.length > 0 &&
                nextIdPage * DEVICE_PAGE_SIZE < (byId.res?.total ?? 0);
            } else {
              if (!append) idPageRef.current = 0;
              idHasMoreRef.current = true;
            }
          }
          if (byName) {
            if (byName.ok) {
              anySucceeded = true;
              namePageRef.current = nextNamePage;
              const items = byName.res?.data ?? [];
              fetched.push(...items);
              nameHasMoreRef.current =
                items.length > 0 &&
                nextNamePage * DEVICE_PAGE_SIZE < (byName.res?.total ?? 0);
            } else {
              if (!append) namePageRef.current = 0;
              nameHasMoreRef.current = true;
            }
          }
          nextHasMore = idHasMoreRef.current || nameHasMoreRef.current;
        } else {
          const nextListPage = append ? listPageRef.current + 1 : 1;
          const result = await getAdminDeviceList(
            { current: nextListPage, pageSize: DEVICE_PAGE_SIZE },
            { skipErrorHandler: true },
          )
            .then((res) => ({ ok: true as const, res }))
            .catch(() => ({ ok: false as const }));
          if (!mountedRef.current || seq !== deviceSearchSeqRef.current) return;
          idHasMoreRef.current = false;
          nameHasMoreRef.current = false;
          idPageRef.current = 0;
          namePageRef.current = 0;
          if (result.ok) {
            anySucceeded = true;
            listPageRef.current = nextListPage;
            fetched = result.res?.data ?? [];
            listHasMoreRef.current =
              fetched.length > 0 &&
              nextListPage * DEVICE_PAGE_SIZE < (result.res?.total ?? 0);
          } else if (append) {
            listHasMoreRef.current = true;
          }
          nextHasMore = listHasMoreRef.current;
        }
        setHasMoreDevices(nextHasMore);
        if (anySucceeded) {
          setDevices((prev) =>
            mergeSortedDevices(
              append ? [...prev, ...fetched] : fetched,
              selectedDeviceItemRef.current,
            ),
          );
        }
      } finally {
        if (mountedRef.current && seq === deviceSearchSeqRef.current) {
          setDevicesLoading(false);
        }
      }
    },
    [],
  );

  const handleSearchDevices = useCallback(
    (raw: string) => {
      const keyword = raw.trim();
      deviceSearchRef.current = keyword;
      if (deviceSearchTimerRef.current) {
        clearTimeout(deviceSearchTimerRef.current);
      }
      deviceSearchTimerRef.current = setTimeout(() => {
        void fetchDevicesPage(keyword, false);
      }, 250);
    },
    [fetchDevicesPage],
  );

  const handleDevicePopupScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget;
      if (
        devicesLoading ||
        !hasMoreDevices ||
        target.scrollTop + target.offsetHeight < target.scrollHeight - 24
      ) {
        return;
      }
      void fetchDevicesPage(deviceSearchRef.current, true);
    },
    [devicesLoading, fetchDevicesPage, hasMoreDevices],
  );

  const selectDevice = useCallback(
    (uuid: string | undefined) => {
      selectedDeviceUuidRef.current = uuid;
      selectedDeviceItemRef.current = uuid
        ? (devices.find((d) => d.guid === uuid) ??
          selectedDeviceItemRef.current)
        : undefined;
      setSelectedDeviceUuid(uuid);
    },
    [devices],
  );

  const selectedDeviceItem = useMemo(
    () => devices.find((d) => d.guid === selectedDeviceUuid),
    [devices, selectedDeviceUuid],
  );

  return {
    devices,
    devicesLoading,
    selectedDeviceUuid,
    selectedDeviceUuidRef,
    selectedDeviceItem,
    hydrateInitialDevices,
    selectDevice,
    handleSearchDevices,
    handleDevicePopupScroll,
  };
}
