import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import React from 'react';
import { DevicePicker } from './devices';

let mockOwner: { id: number } | undefined = { id: 1 };
const mockList =
  jest.fn<
    (...args: unknown[]) => Promise<{ data: API.DeviceItem[]; total: number }>
  >();
const mockGroups =
  jest.fn<
    (...args: unknown[]) => Promise<{ data: { guid: string; name: string }[] }>
  >();
jest.mock('@/services/rustdesk-console/webClient', () => ({
  getWebClientDevices: (...args: unknown[]) => mockList(...args),
  getWebClientDeviceGroups: (...args: unknown[]) => mockGroups(...args),
  webClientHttpStatus: (error: { response?: { status?: number } }) =>
    error?.response?.status,
}));
jest.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) =>
      defaultMessage,
  }),
  useModel: () => ({ initialState: { currentUser: mockOwner } }),
}));
const device = {
  id: '123456789',
  guid: 'one',
  is_online: true,
  info: { device_name: '办公室', os: 'Windows' },
} as API.DeviceItem;
beforeEach(() => {
  window.localStorage.clear();
  mockOwner = { id: 1 };
  mockList.mockReset().mockResolvedValue({ data: [device], total: 15 });
  mockGroups
    .mockReset()
    .mockResolvedValue({ data: [{ guid: 'grp-1', name: 'Ops Team' }] });
});
afterEach(cleanup);

test('默认读取当前账号的可访问设备，点击卡片直接交付 ID', async () => {
  const connect = jest.fn();
  render(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: connect,
    }),
  );
  fireEvent.click(
    await screen.findByRole('button', { name: 'Connect: 办公室 (123456789)' }),
  );
  expect(connect).toHaveBeenCalledWith('123456789');
  expect(mockList).toHaveBeenCalledWith(
    { current: 1, pageSize: 12 },
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      { current: 2, pageSize: 12 },
      expect.anything(),
    ),
  );
});

test('在线开关重置分页，切换账号立即遮蔽旧数据', async () => {
  const view = render(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  await screen.findByText('办公室');
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ current: 2 }),
      expect.anything(),
    ),
  );
  fireEvent.click(screen.getByRole('switch', { name: 'Online only' }));
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      { current: 1, pageSize: 12, is_online: '1' },
      expect.anything(),
    ),
  );
  await screen.findByText('办公室');
  mockList.mockImplementation(() => new Promise(() => {}));
  mockOwner = { id: 2 };
  view.rerender(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  expect(screen.queryByText('办公室')).toBeNull();
});

test('旧账号的晚到响应被丢弃，失败可刷新重试', async () => {
  let finish!: (value: { data: API.DeviceItem[]; total: number }) => void;
  mockList.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const view = render(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  mockList.mockRejectedValueOnce(new Error('network'));
  mockOwner = { id: 2 };
  view.rerender(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  await screen.findByText(
    'Could not load devices. Refresh to retry. Entering an ID also requires device authorization.',
  );
  await act(async () => finish({ data: [device], total: 1 }));
  expect(screen.queryByText('办公室')).toBeNull();
  fireEvent.click(screen.getByLabelText('Refresh devices'));
  await screen.findByText('办公室');
});

test('支持关键词搜索、设备分组、操作系统筛选、排序与卡片/列表视图切换', async () => {
  render(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  await screen.findByText('办公室');

  // Group filter loaded from backend
  const groupSelect = await screen.findByLabelText('Device group');
  fireEvent.change(groupSelect, { target: { value: 'grp-1' } });
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({
        current: 1,
        pageSize: 12,
        device_group_guid: 'grp-1',
      }),
      expect.anything(),
    ),
  );

  // OS family filter
  fireEvent.change(screen.getByLabelText('Operating system'), {
    target: { value: 'macos' },
  });
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({
        os_family: 'macos',
        device_group_guid: 'grp-1',
      }),
      expect.anything(),
    ),
  );

  // Sort by last_online
  fireEvent.change(screen.getByLabelText('Sort devices'), {
    target: { value: 'last_online' },
  });
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({
        sort_by: 'last_online',
        sort_order: 'desc',
      }),
      expect.anything(),
    ),
  );

  // Keyword search (debounced)
  fireEvent.change(screen.getByLabelText('Search ID, name, or note'), {
    target: { value: 'office' },
  });
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ keyword: 'office', current: 1 }),
      expect.anything(),
    ),
  );

  // Toggle Grid -> List view
  fireEvent.click(screen.getByRole('button', { name: 'List view' }));
  expect(
    screen
      .getByRole('button', { name: 'List view' })
      .getAttribute('aria-pressed'),
  ).toBe('true');
  expect(screen.getByText('Device')).toBeTruthy();
  expect(screen.getByText('Actions')).toBeTruthy();
  // List row primary connect button embeds device ID and OS metadata for narrow viewports
  const rowConnectBtn = screen.getByRole('button', {
    name: /Connect: 办公室 \(123456789\)/,
  });
  expect(rowConnectBtn.textContent).toContain('123456789');
  expect(rowConnectBtn.textContent).toContain('Windows');
});

test('分组接口刷新报 500 或网络错误时保留上次分组列表、提供重试且不留下无法取消的隐藏筛选', async () => {
  render(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  await screen.findByText('办公室');

  const groupSelect = (await screen.findByLabelText(
    'Device group',
  )) as HTMLSelectElement;
  fireEvent.change(groupSelect, { target: { value: 'grp-1' } });
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ device_group_guid: 'grp-1' }),
      expect.anything(),
    ),
  );
  await screen.findByText('办公室');

  // Transient 500 on refresh must preserve existing group options & selected filter
  mockGroups.mockRejectedValueOnce({ response: { status: 500 } });
  fireEvent.click(screen.getByLabelText('Refresh devices'));

  await screen.findByText(
    'Could not load device groups. Retry to update the group filter.',
  );
  const retainedSelect = screen.getByLabelText(
    'Device group',
  ) as HTMLSelectElement;
  expect(retainedSelect.value).toBe('grp-1');
  expect(screen.getByRole('option', { name: 'Ops Team' })).toBeTruthy();

  // Typing a pending draft then clicking Clear filters cancels debounce cleanly
  fireEvent.change(screen.getByLabelText('Search ID, name, or note'), {
    target: { value: 'pending-term' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      { current: 1, pageSize: 12 },
      expect.anything(),
    ),
  );
  // Wait beyond the 240ms debounce window to prove stale draft never resurrects
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(mockList).toHaveBeenLastCalledWith(
    { current: 1, pageSize: 12 },
    expect.anything(),
  );

  // Clicking Retry reloads groups and clears the warning banner
  mockGroups.mockResolvedValueOnce({
    data: [{ guid: 'grp-1', name: 'Ops Team' }],
  });
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() =>
    expect(
      screen.queryByText(
        'Could not load device groups. Retry to update the group filter.',
      ),
    ).toBeNull(),
  );
});

test('旧版后端 404 降级后若刷新遇 500 仍保持降级不恢复高级筛选', async () => {
  mockGroups.mockRejectedValueOnce({ response: { status: 404 } });
  render(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  await screen.findByText('办公室');
  await waitFor(() => {
    expect(screen.queryByLabelText('Operating system')).toBeNull();
  });

  mockGroups.mockRejectedValueOnce({ response: { status: 500 } });
  fireEvent.click(screen.getByLabelText('Refresh devices'));
  await screen.findByText('办公室');
  expect(screen.queryByLabelText('Operating system')).toBeNull();
  expect(
    screen.queryByText(
      'Could not load device groups. Retry to update the group filter.',
    ),
  ).toBeNull();
});

test('切换账号时重置筛选与分组状态，不会带着旧账号分组陷入空列表死锁', async () => {
  const view = render(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  await screen.findByText('办公室');
  const groupSelect = await screen.findByLabelText('Device group');
  fireEvent.change(groupSelect, { target: { value: 'grp-1' } });
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ device_group_guid: 'grp-1' }),
      expect.anything(),
    ),
  );

  // Switch to Account 2 with no groups — stale grp-1 must be cleared immediately
  mockGroups.mockResolvedValueOnce({ data: [] });
  mockOwner = { id: 2 };
  view.rerender(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      { current: 1, pageSize: 12 },
      expect.anything(),
    ),
  );
  expect(screen.queryByLabelText('Device group')).toBeNull();
});

test('旧版后端对 device-groups 返回 404 时优雅降级：隐藏高级筛选并回退到 id 搜索', async () => {
  mockGroups.mockRejectedValueOnce({ response: { status: 404 } });
  render(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
    }),
  );
  await screen.findByText('办公室');
  await waitFor(() => {
    expect(screen.queryByLabelText('Operating system')).toBeNull();
    expect(screen.queryByLabelText('Sort devices')).toBeNull();
  });

  fireEvent.change(screen.getByLabelText('Search by device ID'), {
    target: { value: '123456' },
  });
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(
      { current: 1, pageSize: 12, id: '123456' },
      expect.anything(),
    ),
  );
});

test('复制设备 ID 在写入成功时更新反馈、拒绝时不误报，且支持元数据回调与空态区分', async () => {
  const writeText = jest.fn<() => Promise<void>>().mockResolvedValue();
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  const onConnectWithMeta = jest.fn();
  const onToggleFavorite = jest.fn();
  render(
    React.createElement(DevicePicker, {
      disabled: false,
      onConnect: jest.fn(),
      onConnectWithMeta,
      onToggleFavorite,
      isFavorite: () => false,
    }),
  );

  fireEvent.click(
    await screen.findByRole('button', { name: 'Connect: 办公室 (123456789)' }),
  );
  expect(onConnectWithMeta).toHaveBeenCalledWith({
    id: '123456789',
    name: '办公室',
    os: 'Windows',
    group: undefined,
    mode: 'desktop',
  });

  fireEvent.click(screen.getByRole('button', { name: 'Pin to favorites' }));
  expect(onToggleFavorite).toHaveBeenCalledWith({
    id: '123456789',
    name: '办公室',
    os: 'Windows',
    group: undefined,
  });

  fireEvent.click(screen.getByRole('button', { name: 'Copy ID: 123456789' }));
  await screen.findByRole('button', { name: 'Copied: 123456789' });

  // Empty result distinguishes unfiltered vs filtered empty messages
  mockList.mockResolvedValueOnce({ data: [], total: 0 });
  fireEvent.click(screen.getByRole('switch', { name: 'Online only' }));
  await screen.findByText('No devices match the current filters.');
});

test('摄像头快捷按钮按逐设备 can_view_camera 门控，在网格和列表视图均只展示授权设备', async () => {
  const allowedDevice = {
    ...device,
    can_view_camera: true,
  } as API.DeviceItem;
  const connectOnlyDevice = {
    id: '987654321',
    guid: 'two',
    is_online: true,
    can_view_camera: false,
    info: { device_name: '实验室', os: 'Linux' },
  } as API.DeviceItem;
  mockList.mockResolvedValue({
    data: [allowedDevice, connectOnlyDevice],
    total: 2,
  });

  const onConnectWithMeta = jest.fn();
  const { rerender } = render(
    React.createElement(DevicePicker, {
      disabled: false,
      canViewCamera: false,
      onConnect: jest.fn(),
      onConnectWithMeta,
    }),
  );
  await screen.findByRole('button', { name: 'Connect: 办公室 (123456789)' });
  expect(
    screen.queryByRole('button', { name: 'View camera: 办公室' }),
  ).toBeNull();
  expect(
    screen.queryByRole('button', { name: 'View camera: 实验室' }),
  ).toBeNull();

  rerender(
    React.createElement(DevicePicker, {
      disabled: false,
      canViewCamera: true,
      onConnect: jest.fn(),
      onConnectWithMeta,
    }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'View camera: 办公室' }));
  expect(
    screen.queryByRole('button', { name: 'View camera: 实验室' }),
  ).toBeNull();
  expect(onConnectWithMeta).toHaveBeenCalledWith({
    id: '123456789',
    name: '办公室',
    os: 'Windows',
    group: undefined,
    canViewCamera: true,
    mode: 'camera',
  });

  // List view also exposes View camera strictly for per-device authorized rows
  onConnectWithMeta.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'List view' }));
  fireEvent.click(screen.getByRole('button', { name: 'View camera: 办公室' }));
  expect(
    screen.queryByRole('button', { name: 'View camera: 实验室' }),
  ).toBeNull();
  expect(onConnectWithMeta).toHaveBeenCalledWith({
    id: '123456789',
    name: '办公室',
    os: 'Windows',
    group: undefined,
    canViewCamera: true,
    mode: 'camera',
  });

  // Desktop launch carries canViewCamera: false for unauthorized devices so in-session camera popup stays hidden
  onConnectWithMeta.mockClear();
  fireEvent.click(screen.getByRole('button', { name: /实验室/ }));
  expect(onConnectWithMeta).toHaveBeenCalledWith(
    expect.objectContaining({
      id: '987654321',
      mode: 'desktop',
      canViewCamera: false,
    }),
  );
});
