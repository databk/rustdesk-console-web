import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface RecentDeviceEntry {
  id: string;
  name?: string;
  os?: string;
  group?: string;
  lastConnectedAt: number;
  favorite?: boolean;
}

const RECENT_LIMIT = 12;
const VIEW_MODE_KEY = 'rustdesk.webClient.lobbyViewMode';

export type LobbyViewMode = 'grid' | 'list';

function storageKey(account: string | undefined): string | undefined {
  return account ? `rustdesk.webClient.recent.${account}` : undefined;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value
    : undefined;
}

function normalizeEntries(entries: RecentDeviceEntry[]): RecentDeviceEntry[] {
  const favorites = entries
    .filter((item) => item.favorite)
    .sort((a, b) => b.lastConnectedAt - a.lastConnectedAt);
  const recents = entries
    .filter((item) => !item.favorite)
    .sort((a, b) => b.lastConnectedAt - a.lastConnectedAt)
    .slice(0, RECENT_LIMIT);
  return [...favorites, ...recents];
}

function readEntries(account: string | undefined): RecentDeviceEntry[] {
  const key = storageKey(account);
  if (!key || typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const sanitized: RecentDeviceEntry[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Record<string, unknown>;
      const id = typeof candidate.id === 'string' ? candidate.id.trim() : '';
      const lastConnectedAt = candidate.lastConnectedAt;
      if (
        !id ||
        seen.has(id) ||
        typeof lastConnectedAt !== 'number' ||
        !Number.isFinite(lastConnectedAt)
      ) {
        continue;
      }
      seen.add(id);
      sanitized.push({
        id,
        name: optionalString(candidate.name),
        os: optionalString(candidate.os),
        group: optionalString(candidate.group),
        favorite: candidate.favorite === true,
        lastConnectedAt,
      });
    }
    return normalizeEntries(sanitized);
  } catch {
    return [];
  }
}

function writeEntries(
  account: string | undefined,
  entries: RecentDeviceEntry[],
) {
  const key = storageKey(account);
  if (!key || typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(entries));
  } catch {
    // Ignore storage quota or private mode failures.
  }
}

export function readLobbyViewMode(): LobbyViewMode {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'grid';
    return window.localStorage.getItem(VIEW_MODE_KEY) === 'list'
      ? 'list'
      : 'grid';
  } catch {
    return 'grid';
  }
}

export function writeLobbyViewMode(mode: LobbyViewMode) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(VIEW_MODE_KEY, mode);
  } catch {
    // Ignore storage failures.
  }
}

export function useRecentDevices(account: string | undefined) {
  const memoryRef = useRef<Map<string, RecentDeviceEntry[]>>(new Map());
  const activeAccountRef = useRef<string | undefined>(account);

  const [store, setStore] = useState<{
    account: string | undefined;
    entries: RecentDeviceEntry[];
  }>(() => ({ account, entries: readEntries(account) }));

  useEffect(() => {
    activeAccountRef.current = account;
    const cached = account ? memoryRef.current.get(account) : undefined;
    const nextEntries = cached ?? readEntries(account);
    if (account && !cached) {
      memoryRef.current.set(account, nextEntries);
    }
    setStore({ account, entries: nextEntries });
  }, [account]);

  // Synchronously mask previous account's entries before the effect commits.
  const entries = useMemo(() => {
    if (store.account === account) return store.entries;
    if (!account) return [];
    return memoryRef.current.get(account) ?? readEntries(account);
  }, [store, account]);

  const mutate = useCallback(
    (updater: (current: RecentDeviceEntry[]) => RecentDeviceEntry[]) => {
      if (!account || activeAccountRef.current !== account) return;
      const base = memoryRef.current.get(account) ?? readEntries(account);
      const next = normalizeEntries(updater(base));
      memoryRef.current.set(account, next);
      writeEntries(account, next);
      setStore({ account, entries: next });
    },
    [account],
  );

  const recordConnection = useCallback(
    (device: { id: string; name?: string; os?: string; group?: string }) => {
      const id = device.id.trim();
      if (!id) return;
      mutate((prev) => {
        const existing = prev.find((item) => item.id === id);
        const merged: RecentDeviceEntry = {
          id,
          name: device.name || existing?.name,
          os: device.os || existing?.os,
          group: device.group || existing?.group,
          favorite: existing?.favorite ?? false,
          lastConnectedAt: Date.now(),
        };
        return [merged, ...prev.filter((item) => item.id !== id)];
      });
    },
    [mutate],
  );

  const toggleFavorite = useCallback(
    (device: { id: string; name?: string; os?: string; group?: string }) => {
      const id = device.id.trim();
      if (!id) return;
      mutate((prev) => {
        const existing = prev.find((item) => item.id === id);
        const updated: RecentDeviceEntry = existing
          ? {
              ...existing,
              name: device.name || existing.name,
              os: device.os || existing.os,
              group: device.group || existing.group,
              favorite: !existing.favorite,
            }
          : {
              id,
              name: device.name,
              os: device.os,
              group: device.group,
              favorite: true,
              lastConnectedAt: Date.now(),
            };
        return [updated, ...prev.filter((item) => item.id !== id)];
      });
    },
    [mutate],
  );

  const removeRecent = useCallback(
    (id: string) => {
      mutate((prev) => prev.filter((item) => item.id !== id));
    },
    [mutate],
  );

  const isFavorite = useCallback(
    (id: string) => entries.some((item) => item.id === id && !!item.favorite),
    [entries],
  );

  return {
    entries,
    recordConnection,
    toggleFavorite,
    removeRecent,
    isFavorite,
  };
}
