/** @jest-environment jsdom */
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, cleanup, renderHook } from '@testing-library/react';
import React from 'react';
import {
  readLobbyViewMode,
  useRecentDevices,
  writeLobbyViewMode,
} from './use-recent-devices';

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

test('useRecentDevices 按账号隔离最近连接记录、支持收藏置顶与移除', () => {
  const { result, rerender } = renderHook(
    ({ account }: { account?: string }) => useRecentDevices(account),
    { initialProps: { account: 'acc-1' as string | undefined } },
  );

  act(() => {
    result.current.recordConnection({
      id: '100001',
      name: 'Office PC',
      os: 'Windows',
    });
    result.current.recordConnection({
      id: '100002',
      name: 'Lab Server',
      os: 'Linux',
    });
  });

  expect(result.current.entries.map((item) => item.id)).toEqual([
    '100002',
    '100001',
  ]);

  act(() => {
    result.current.toggleFavorite({ id: '100001' });
  });
  expect(result.current.isFavorite('100001')).toBe(true);
  expect(result.current.entries[0]?.id).toBe('100001');

  // Account switch isolates storage
  rerender({ account: 'acc-2' });
  expect(result.current.entries).toEqual([]);

  // Switching back restores persisted entries and supports removal
  rerender({ account: 'acc-1' });
  expect(result.current.entries).toHaveLength(2);
  act(() => {
    result.current.removeRecent('100002');
  });
  expect(result.current.entries.map((item) => item.id)).toEqual(['100001']);
});

test('readLobbyViewMode 与 writeLobbyViewMode 持久化视图切换并容忍异常值', () => {
  expect(readLobbyViewMode()).toBe('grid');
  writeLobbyViewMode('list');
  expect(readLobbyViewMode()).toBe('list');
  window.localStorage.setItem('rustdesk.webClient.lobbyViewMode', 'invalid');
  expect(readLobbyViewMode()).toBe('grid');
});

test('useRecentDevices 过滤损坏缓存、限制上限且切账号立即可写入不污染新账号', () => {
  window.localStorage.setItem(
    'rustdesk.webClient.recent.acc-corrupt',
    JSON.stringify([
      { id: '100', name: { bad: true }, os: 123, lastConnectedAt: 1000 },
      { id: '   ', lastConnectedAt: 2000 },
      { id: '200', lastConnectedAt: Number.NaN },
      { id: '100', name: 'dup', lastConnectedAt: 3000 },
    ]),
  );
  const { result, rerender } = renderHook(
    ({ account }: { account?: string }) => useRecentDevices(account),
    { initialProps: { account: 'acc-corrupt' as string | undefined } },
  );
  expect(result.current.entries).toEqual([
    {
      id: '100',
      name: undefined,
      os: undefined,
      group: undefined,
      favorite: false,
      lastConnectedAt: 1000,
    },
  ]);

  // Undefined account is a strict no-op
  rerender({ account: undefined });
  expect(result.current.entries).toEqual([]);
  act(() => {
    result.current.recordConnection({ id: '999' });
  });
  expect(result.current.entries).toEqual([]);

  // Switching to a fresh account and mutating must never copy acc-corrupt's entries
  rerender({ account: 'acc-fresh' });
  expect(result.current.entries).toEqual([]);
  act(() => {
    for (let i = 1; i <= 15; i += 1) {
      result.current.recordConnection({ id: `dev-${i}` });
    }
  });
  expect(result.current.entries).toHaveLength(12);
  expect(result.current.entries.some((e) => e.id === '100')).toBe(false);
});

test('收藏与最近连接独立计容：12 条上限仅约束非收藏记录，永不静默淘汰收藏', () => {
  const { result } = renderHook(() => useRecentDevices('acc-cap'));

  act(() => {
    for (let i = 1; i <= 12; i += 1) {
      result.current.toggleFavorite({ id: `fav-${i}`, name: `Fav ${i}` });
    }
  });
  expect(result.current.entries.filter((e) => e.favorite)).toHaveLength(12);

  // Connecting to a new unfavorited device must NOT be dropped by 12 favorites
  act(() => {
    result.current.recordConnection({ id: 'recent-1', name: 'New Recent' });
  });
  expect(result.current.entries.some((e) => e.id === 'recent-1')).toBe(true);
  expect(result.current.entries.filter((e) => e.favorite)).toHaveLength(12);

  // Pinning a 13th favorite must NOT evict the oldest favorite
  act(() => {
    result.current.toggleFavorite({ id: 'fav-13', name: 'Fav 13' });
  });
  expect(result.current.entries.filter((e) => e.favorite)).toHaveLength(13);
  expect(result.current.isFavorite('fav-1')).toBe(true);
  expect(result.current.isFavorite('fav-13')).toBe(true);

  // Non-favorite recents remain capped at 12 without affecting the 13 favorites
  act(() => {
    for (let i = 1; i <= 15; i += 1) {
      result.current.recordConnection({ id: `rec-${i}` });
    }
  });
  expect(result.current.entries.filter((e) => e.favorite)).toHaveLength(13);
  expect(result.current.entries.filter((e) => !e.favorite)).toHaveLength(12);

  // Remounting from localStorage preserves all 13 favorites + 12 recents
  const { result: reloaded } = renderHook(() => useRecentDevices('acc-cap'));
  expect(reloaded.current.entries.filter((e) => e.favorite)).toHaveLength(13);
  expect(reloaded.current.entries.filter((e) => !e.favorite)).toHaveLength(12);
});

test('localStorage 写入抛出 QuotaExceededError 时保留内存状态，切账号与旧闭包不污染当前账号', () => {
  const setItemSpy = jest
    .spyOn(Storage.prototype, 'setItem')
    .mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
  try {
    const { result, rerender } = renderHook(
      ({ account }: { account?: string }) => useRecentDevices(account),
      {
        initialProps: { account: 'acc-quota-a' as string | undefined },
        wrapper: React.StrictMode,
      },
    );

    const staleRecordA = result.current.recordConnection;

    act(() => {
      result.current.recordConnection({ id: 'mem-1', name: 'Box 1' });
    });
    expect(result.current.entries.map((e) => e.id)).toEqual(['mem-1']);

    act(() => {
      result.current.recordConnection({ id: 'mem-2', name: 'Box 2' });
    });
    expect(result.current.entries.map((e) => e.id)).toEqual(['mem-2', 'mem-1']);

    act(() => {
      result.current.toggleFavorite({ id: 'mem-1' });
    });
    expect(result.current.isFavorite('mem-1')).toBe(true);
    expect(result.current.entries.map((e) => e.id)).toEqual(['mem-1', 'mem-2']);

    act(() => {
      result.current.removeRecent('mem-2');
    });
    expect(result.current.entries.map((e) => e.id)).toEqual(['mem-1']);

    // Switch to account B, record an in-memory entry, then invoke stale A callback: B must stay intact
    rerender({ account: 'acc-quota-b' });
    expect(result.current.entries).toEqual([]);
    act(() => {
      result.current.recordConnection({ id: 'b-1', name: 'B Box' });
    });
    expect(result.current.entries.map((e) => e.id)).toEqual(['b-1']);

    act(() => {
      staleRecordA({ id: 'stale-a' });
    });
    expect(result.current.entries.map((e) => e.id)).toEqual(['b-1']);

    // Transient switch to undefined and back to A preserves A's unpersisted in-memory state
    rerender({ account: undefined });
    expect(result.current.entries).toEqual([]);
    rerender({ account: 'acc-quota-a' });
    expect(result.current.entries.map((e) => e.id)).toEqual(['mem-1']);
  } finally {
    setItemSpy.mockRestore();
  }
});
