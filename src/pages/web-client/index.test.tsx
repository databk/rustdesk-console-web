import '../../features/web-client/input/dom-test-encoding';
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
import { DEFAULT_ICE_SERVERS } from '@/features/web-client/core/ice-config';
import { AudioPlayer } from '@/features/web-client/media/audio-player';
import { Microphone } from '@/features/web-client/media/microphone';
import { hbb } from '@/features/web-client/protocol';

type WebClientConfiguration =
  import('@/services/rustdesk-console/webClient').WebClientConfiguration;
type Children = import('react').PropsWithChildren;
type ReactNode = import('react').ReactNode;
type InputMessage = Parameters<
  ConstructorParameters<
    typeof import('@/features/web-client/input/input').RemoteInput
  >[2]
>[0];
type InputProps = import('react').InputHTMLAttributes<HTMLInputElement>;
type TextAreaProps =
  import('react').TextareaHTMLAttributes<HTMLTextAreaElement>;
type ButtonProps = import('react').ButtonHTMLAttributes<HTMLButtonElement>;
type KeyboardEvent = import('react').KeyboardEvent;

const profile = {
  enabled: true as const,
  idServerUrl: 'wss://example.test/id',
  relayServerUrl: 'wss://example.test/relay',
  serverPublicKey: 'test-public-key',
};
let mockConfiguration: WebClientConfiguration | undefined = profile;
let mockAccount: string | undefined;
let mockSearch = '?id=123456789';
let mockOwner: { guid: string } | undefined;
function mockCurrentUser() {
  if (!mockAccount) return undefined;
  if (mockOwner?.guid !== mockAccount) mockOwner = { guid: mockAccount };
  return mockOwner;
}
let mockPermissions = ['web_client.connect', 'web_client.file_transfer'];
const mockGrant = () => ({
  sessionGuid: 'desktop-grant',
  gatewayPath: '/api/web-client/socket',
  tickets: { rendezvous: 'ticket-r', relay: 'ticket-l' },
  expiresAt: new Date(Date.now() + 60000).toISOString(),
});
const mockGetDevices = jest
  .fn<
    (...args: unknown[]) => Promise<{ data: API.DeviceItem[]; total: number }>
  >()
  .mockResolvedValue({ data: [], total: 0 });
const mockAuthorize =
  jest.fn<(...args: unknown[]) => Promise<ReturnType<typeof mockGrant>>>();
const mockFileAuthorize =
  jest.fn<(...args: unknown[]) => Promise<ReturnType<typeof mockGrant>>>();
const mockEnd = jest.fn<(...args: unknown[]) => Promise<unknown>>();
const mockMarkWebRtcOpen =
  jest.fn<(...args: unknown[]) => Promise<{ active: true }>>();
const mockGetSessionStatus =
  jest.fn<
    (
      ...args: unknown[]
    ) => Promise<{ active: true; transport: 'webrtc' | 'relay' }>
  >();
jest.mock('@/services/rustdesk-console/webClient', () => ({
  getWebClientDevices: (...args: unknown[]) => mockGetDevices(...args),
  getWebClientDeviceGroups: async () => ({ data: [] }),
  createWebClientSession: (...args: unknown[]) => mockAuthorize(...args),
  createWebClientFileSession: (...args: unknown[]) =>
    mockFileAuthorize(...args),
  endWebClientSession: (...args: unknown[]) => mockEnd(...args),
  markWebClientWebRtcOpen: (...args: unknown[]) => mockMarkWebRtcOpen(...args),
  getWebClientSessionStatus: (...args: unknown[]) =>
    mockGetSessionStatus(...args),
  reportWebClientEvent: async () => ({ accepted: true }),
  webClientHttpStatus: (error: { response?: { status?: number } }) =>
    error?.response?.status,
  handleWebClientAuthError: jest.fn(),
}));
const mockCreateWorker = jest.fn<() => Promise<Worker>>();
const mockDraw = jest.fn();
const mockClear = jest.fn();
const mockRemoteInputRelease = jest.fn<() => void>();
let mockLastStickyModifiers: unknown;
let mockDelayModalClose = false;
let mockFinishModalClose: (() => void) | undefined;
let mockTranslations: Record<string, string> = {};
let mockNavTheme: 'light' | 'realDark' = 'light';
jest.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: (
      {
        id,
        defaultMessage,
      }: {
        id: string;
        defaultMessage: string;
      },
      values?: Record<string, string | number>,
    ) => {
      let result = mockTranslations[id] ?? defaultMessage;
      if (values) {
        for (const [key, value] of Object.entries(values)) {
          result = result.replaceAll(`{${key}}`, String(value));
        }
      }
      return result;
    },
  }),
  useLocation: () => ({ search: mockSearch }),
  useModel: (name: string) =>
    name === '@@initialState'
      ? {
          initialState: {
            currentUser: mockCurrentUser(),
            settings: { navTheme: mockNavTheme },
            permissions: { permissions: mockPermissions, scopes: {} },
          },
        }
      : {
          configuration: mockConfiguration,
          loading: false,
          unavailable: false,
          reload: jest.fn(),
        },
}));
jest.mock('@ant-design/pro-components', () => ({
  PageContainer: ({ children }: Children) => children,
}));
jest.mock('antd', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const Box = ({ children }: Children) =>
    React.createElement('div', null, children);
  const Field = ({
    onPressEnter,
    allowClear: _allowClear,
    prefix: _prefix,
    ...props
  }: InputProps & {
    onPressEnter?: () => void;
    allowClear?: unknown;
    prefix?: ReactNode;
  }) =>
    React.createElement('input', {
      ...props,
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key === 'Enter') onPressEnter?.();
      },
    });
  const TextArea = ({
    autoSize: _autoSize,
    ...props
  }: TextAreaProps & { autoSize?: unknown }) =>
    React.createElement('textarea', props);
  const Modal = ({
    open,
    title,
    children,
    footer,
    onCancel,
    afterClose,
    afterOpenChange,
  }: Children & {
    open: boolean;
    title: ReactNode;
    footer: ReactNode;
    onCancel?: () => void;
    afterClose?: () => void;
    afterOpenChange?: (open: boolean) => void;
  }) => {
    const opened = React.useRef(false);
    React.useEffect(() => {
      if (open) {
        opened.current = true;
        afterOpenChange?.(true);
      } else if (opened.current) {
        opened.current = false;
        if (mockDelayModalClose) mockFinishModalClose = afterClose;
        else afterClose?.();
      }
    }, [open]);
    return open
      ? React.createElement(
          'div',
          {
            role: 'dialog',
            'aria-modal': true,
            'aria-label': title,
            onKeyDown: (event: KeyboardEvent) => {
              if (event.key === 'Escape') onCancel?.();
            },
          },
          children,
          footer,
        )
      : null;
  };
  return {
    theme: { useToken: () => ({ token: {} }) },
    Card: Box,
    Space: Box,
    Tag: Box,
    Spin: Box,
    Popover: Box,
    Modal,
    Checkbox: ({ children, ...props }: InputProps & Children) =>
      React.createElement(
        'label',
        null,
        React.createElement('input', { ...props, type: 'checkbox' }),
        children,
      ),
    Switch: ({
      checked,
      onChange,
      size: _size,
      loading: _loading,
      ...props
    }: {
      checked: boolean;
      onChange: (checked: boolean) => void;
      size?: string;
      loading?: boolean;
    }) =>
      React.createElement('button', {
        ...props,
        role: 'switch',
        'aria-checked': checked,
        onClick: () => onChange(!checked),
      }),
    Typography: { Paragraph: Box, Text: Box },
    Button: ({
      children,
      type: _type,
      danger: _danger,
      icon: _icon,
      block: _block,
      ...props
    }: ButtonProps & { danger?: boolean; icon?: unknown; block?: boolean }) =>
      React.createElement('button', props, children),
    Alert: ({ message }: { message: string }) =>
      React.createElement('div', null, message),
    Input: Object.assign(Field, { Password: Field, TextArea }),
  };
});
jest.mock('@/features/web-client/worker/create-worker', () => ({
  createSessionWorker: () => mockCreateWorker(),
}));
jest.mock('@/features/web-client/input/input', () => ({
  RemoteInput: class {
    constructor(...args: unknown[]) {
      mockLastStickyModifiers = args[5];
    }
    release() {
      mockRemoteInputRelease();
    }
    dispose() {}
  },
}));

import WebClientPage from './index';

class TestWorker {
  onmessage?: (event: MessageEvent) => void;
  onerror?: () => void;
  postMessage = jest.fn<
    (message: {
      type: string;
      generation: number;
      [key: string]: unknown;
    }) => void
  >((message) => {
    if (message.type === 'shutdown')
      queueMicrotask(() => {
        this.onmessage?.({
          data: { type: 'shutdown-complete', generation: message.generation },
        } as MessageEvent);
      });
  });
  terminate = jest.fn();
  emit(message: {
    type?: string;
    clipboardGeneration?: number;
    [key: string]: unknown;
  }) {
    if (
      (message.type === 'clipboard' || message.type === 'image') &&
      message.clipboardGeneration === undefined
    ) {
      message = {
        ...message,
        clipboardGeneration: Number(
          this.postMessage.mock.calls
            .filter(([m]) => m.type === 'clipboard-context')
            .at(-1)?.[0].clipboardGeneration ?? 0,
        ),
      };
    }
    act(() => this.onmessage?.({ data: message } as MessageEvent));
  }
  get generation() {
    return this.postMessage.mock.calls.at(-1)?.[0].generation || 0;
  }
}
let worker: TestWorker;

test('没有专用角色权限时不创建Worker或申请连接，即使已有profile', async () => {
  mockPermissions = ['devices.view'];
  render(React.createElement(WebClientPage));
  await act(async () => {});
  expect(
    screen.getByText('Ask an administrator for Web Client permission.'),
  ).toBeTruthy();
  expect(mockAuthorize).not.toHaveBeenCalled();
  expect(mockCreateWorker).not.toHaveBeenCalled();
});

test('授权等待期间取消，迟到grant结束服务器会话而不启动Worker连接', async () => {
  let resolve!: (value: ReturnType<typeof mockGrant>) => void;
  mockAuthorize.mockReturnValueOnce(
    new Promise((done) => {
      resolve = done;
    }),
  );
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  fireEvent.click(screen.getByText('Connect'));
  expect(mockAuthorize).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel connection' }));
  await act(async () => resolve(mockGrant()));
  expect(mockEnd).toHaveBeenCalledWith('desktop-grant');
  expect(
    worker.postMessage.mock.calls.some(
      ([message]) => message.type === 'connect',
    ),
  ).toBe(false);
});

test('同一授权申请期间重复连接只申请一次，账号切换后迟到grant不可连接', async () => {
  let resolve!: (value: ReturnType<typeof mockGrant>) => void;
  mockAuthorize.mockReturnValueOnce(
    new Promise((done) => {
      resolve = done;
    }),
  );
  const view = render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  const connect = screen.getByText('Connect');
  act(() => {
    fireEvent.click(connect);
    fireEvent.click(connect);
  });
  expect(mockAuthorize).toHaveBeenCalledTimes(1);
  mockAccount = 'second-account';
  view.rerender(React.createElement(WebClientPage));
  await act(async () => resolve(mockGrant()));
  expect(mockEnd).toHaveBeenCalledWith('desktop-grant');
  expect(
    worker.postMessage.mock.calls.some(
      ([message]) => message.type === 'connect',
    ),
  ).toBe(false);
});

test('服务端拒绝目标时显示授权错误，不打开原生连接', async () => {
  mockAuthorize.mockRejectedValueOnce({ response: { status: 403 } });
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await act(async () => {
    fireEvent.click(screen.getByText('Connect'));
  });
  expect(
    worker.postMessage.mock.calls.some(
      ([message]) => message.type === 'connect',
    ),
  ).toBe(false);
  expect(document.querySelector('[data-session-state="failed"]')).toBeTruthy();
});
beforeEach(() => {
  window.localStorage.clear();
  mockNavTheme = 'light';
  mockSearch = '?id=123456789';
  mockConfiguration = profile;
  mockAccount = 'fixture-account';
  mockPermissions = ['web_client.connect', 'web_client.file_transfer'];
  mockGetDevices.mockReset().mockResolvedValue({ data: [], total: 0 });
  mockAuthorize.mockReset().mockResolvedValue(mockGrant());
  mockFileAuthorize
    .mockReset()
    .mockResolvedValue({ ...mockGrant(), sessionGuid: 'file-grant' });
  mockEnd.mockReset().mockResolvedValue({ ended: true });
  worker = new TestWorker();
  mockCreateWorker.mockReset().mockResolvedValue(worker as unknown as Worker);
  mockDraw.mockClear();
  mockClear.mockClear();
  mockRemoteInputRelease.mockReset();
  mockDelayModalClose = false;
  mockFinishModalClose = undefined;
  jest.spyOn(document, 'hasFocus').mockReturnValue(true);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: jest.fn<() => Promise<void>>().mockResolvedValue(),
      write: jest.fn<() => Promise<void>>().mockResolvedValue(),
    },
  });
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect: mockClear,
    drawImage: mockDraw,
  } as unknown as CanvasRenderingContext2D);
});

test('an explicit connect link waits for the worker, then starts exactly once', async () => {
  mockSearch = '?id=123456789&connect=1';
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  expect(mockAuthorize).not.toHaveBeenCalled();
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() => expect(mockAuthorize).toHaveBeenCalledWith('123456789'));
  await waitFor(() =>
    expect(
      worker.postMessage.mock.calls.some(
        ([message]) => message.type === 'connect' && message.id === '123456789',
      ),
    ).toBe(true),
  );
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  expect(mockAuthorize).toHaveBeenCalledTimes(1);
});

test('a plain ID link only prefills the field', async () => {
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await act(async () => {});
  expect(mockAuthorize).not.toHaveBeenCalled();
});

test('cancelling automatic authorization consumes the link and disposes a late grant', async () => {
  mockSearch = '?id=123456789&connect=1';
  let finish!: (value: ReturnType<typeof mockGrant>) => void;
  mockAuthorize.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  fireEvent.click(
    await screen.findByRole('button', { name: 'Cancel connection' }),
  );
  await act(async () => finish(mockGrant()));
  expect(mockEnd).toHaveBeenCalledWith('desktop-grant');
  expect(mockAuthorize).toHaveBeenCalledTimes(1);
  expect(
    worker.postMessage.mock.calls.some(
      ([message]) => message.type === 'connect',
    ),
  ).toBe(false);
});

test('failed automatic connection does not retry when the component rerenders', async () => {
  mockSearch = '?id=123456789&connect=1';
  mockAuthorize.mockRejectedValueOnce({ response: { status: 403 } });
  const view = render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() => expect(mockAuthorize).toHaveBeenCalledTimes(1));
  await act(async () => {});
  view.rerender(React.createElement(WebClientPage));
  expect(mockAuthorize).toHaveBeenCalledTimes(1);
});

test('a new explicit target link can connect after cancelling the old request', async () => {
  mockSearch = '?id=123456789&connect=1';
  const view = render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() => expect(mockAuthorize).toHaveBeenCalledWith('123456789'));
  mockSearch = '?id=987654321&connect=1';
  view.rerender(React.createElement(WebClientPage));
  await waitFor(() =>
    expect(mockAuthorize).toHaveBeenLastCalledWith('987654321'),
  );
  expect(mockAuthorize).toHaveBeenCalledTimes(2);
});

test('a late grant for the previous target does not connect after navigation', async () => {
  mockSearch = '?id=123456789&connect=1';
  let finish!: (value: ReturnType<typeof mockGrant>) => void;
  mockAuthorize.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const view = render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() => expect(mockAuthorize).toHaveBeenCalledWith('123456789'));
  mockSearch = '?id=987654321&connect=1';
  view.rerender(React.createElement(WebClientPage));
  await act(async () => finish(mockGrant()));
  expect(mockEnd).toHaveBeenCalledWith('desktop-grant');
  expect(
    worker.postMessage.mock.calls.some(
      ([message]) => message.type === 'connect' && message.id === '123456789',
    ),
  ).toBe(false);
});

test('an automatic target is not carried into another account', async () => {
  mockSearch = '?id=123456789&connect=1';
  const view = render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  mockAccount = 'different-account';
  view.rerender(React.createElement(WebClientPage));
  await act(async () => {});
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  expect(mockAuthorize).not.toHaveBeenCalled();
});

test('automatic connection also waits for the initial account to load', async () => {
  mockSearch = '?id=123456789&connect=1';
  mockAccount = undefined;
  const view = render(React.createElement(WebClientPage));
  await act(async () => {});
  expect(mockAuthorize).not.toHaveBeenCalled();
  mockAccount = 'fixture-account';
  view.rerender(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() => expect(mockAuthorize).toHaveBeenCalledWith('123456789'));
  expect(mockAuthorize).toHaveBeenCalledTimes(1);
});

test('the automatic flag does not grant permission or start a worker', async () => {
  mockSearch = '?id=123456789&connect=1';
  mockPermissions = ['devices.view'];
  render(React.createElement(WebClientPage));
  await act(async () => {});
  expect(mockCreateWorker).not.toHaveBeenCalled();
  expect(mockAuthorize).not.toHaveBeenCalled();
});
afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
  mockTranslations = {};
});
async function start() {
  const view = render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await act(async () => {
    fireEvent.click(screen.getByText('Connect'));
  });
  worker.emit({
    type: 'state',
    state: 'connected',
    generation: worker.generation,
  });
  fireEvent.click(screen.getByRole('button', { name: 'Show session menu' }));
  return view;
}
function openTool(name: string) {
  const launcher = screen.getByRole('button', { name: 'Show session menu' });
  if (launcher.getAttribute('aria-expanded') === 'false')
    fireEvent.click(launcher);
  fireEvent.click(
    screen.getByRole('button', {
      name: ['Input controls', 'Keyboard'].includes(name)
        ? 'Keyboard and mouse'
        : name,
    }),
  );
}
async function openFileTool() {
  openTool('File transfer');
  await act(async () => {});
}
function openKeyboard(tab: 'keys' | 'text' = 'keys') {
  if (!screen.queryByRole('button', { name: 'Screen keyboard' }))
    openTool('Keyboard');
  fireEvent.click(screen.getByRole('button', { name: 'Screen keyboard' }));
  if (tab === 'text')
    fireEvent.click(screen.getByRole('tab', { name: 'Text input' }));
}
function mode(viewOnly: boolean) {
  const session = screen.getByRole('button', { name: 'Session' });
  if (session.getAttribute('aria-pressed') !== 'true') openTool('Session');
  fireEvent.click(
    screen.getByRole('button', { name: viewOnly ? 'View only' : 'Control' }),
  );
}
function hideFiles() {
  fireEvent.click(screen.getByRole('button', { name: 'Minimize file window' }));
}
function downloadFile(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
  fireEvent.click(
    screen.getByRole('button', { name: 'Save to this computer' }),
  );
}
function value(label: string) {
  return (screen.getByLabelText(label) as HTMLInputElement).value;
}

async function readyDesktop() {
  await start();
  worker.emit({
    type: 'peer',
    peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });
  return screen.getByLabelText(
    'Remote desktop. Focus to send keyboard and mouse input.',
  );
}

function guideKey(
  desktop: HTMLElement,
  keys: KeyboardEventInit = { code: 'KeyT', key: 't', ctrlKey: true },
) {
  act(() => desktop.focus());
  const event = new window.KeyboardEvent('keydown', {
    ...keys,
    bubbles: true,
    cancelable: true,
  });
  fireEvent(desktop, event);
  return event;
}
test('非全屏快捷键直接放行不吃键、不抢焦点，仅弹出角落轻提示且支持不再提示', async () => {
  try {
    window.localStorage?.removeItem('webClient.shortcutHintDismissed');
  } catch {}
  const desktop = (await readyDesktop()) as HTMLCanvasElement;
  const actual = jest.requireActual<
    typeof import('@/features/web-client/input/input')
  >('@/features/web-client/input/input');
  const sent: InputMessage[] = [];
  const native = new actual.RemoteInput(
    desktop,
    { x: 0, y: 0, width: 800, height: 600 },
    (message) => sent.push(message),
  );
  mockRemoteInputRelease.mockImplementation(native.release);
  try {
    guideKey(desktop, { code: 'ControlLeft', key: 'Control', ctrlKey: true });
    guideKey(desktop);
    // 非阻塞角落提示，不抢画布焦点，且第一次快捷键组合直接送达远端
    expect(screen.queryByRole('dialog')).toBeNull();
    const toast = document.querySelector('[data-shortcut-guide]');
    expect(toast).toBeTruthy();
    expect(screen.getByLabelText('Web Client').contains(toast)).toBe(true);
    expect(document.activeElement).toBe(desktop);
    expect(sent.map((message) => message.keyEvent)).toMatchObject([
      { controlKey: hbb.ControlKey.Control, down: true },
      { chr: 116, down: true, modifiers: [hbb.ControlKey.Control] },
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(desktop));
    // 同连接后续快捷键不再重复弹出轻提示
    guideKey(desktop);
    expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
  } finally {
    native.dispose();
  }
});

test('引导关闭后切屏和权限/输入实例重建不重置，新连接才再次提示，勾选不再提示跨连接生效', async () => {
  try {
    window.localStorage?.removeItem('webClient.shortcutHintDismissed');
  } catch {}
  try {
    let desktop = await readyDesktop();
    guideKey(desktop, { code: 'F5', key: 'F5' });
    expect(document.querySelector('[data-shortcut-guide]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    worker.emit({
      type: 'peer',
      peer: { displays: [{ width: 1024, height: 768 }], currentDisplay: 0 },
      generation: worker.generation,
    });
    worker.emit({
      type: 'permissions',
      permissions: {
        keyboard: false,
        clipboard: true,
        audio: true,
        file: true,
      },
      generation: worker.generation,
    });
    worker.emit({
      type: 'permissions',
      permissions: { keyboard: true, clipboard: true, audio: true, file: true },
      generation: worker.generation,
    });
    worker.emit({
      type: 'frame',
      frame: { displayWidth: 1024, displayHeight: 768, close: jest.fn() },
      displayGeneration: 0,
      generation: worker.generation,
    });
    expect(screen.queryByText('Waiting for the desktop')).toBeNull();
    guideKey(desktop, { code: 'F5', key: 'F5' });
    expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    });
    worker.emit({
      type: 'state',
      state: 'connected',
      generation: worker.generation,
    });
    worker.emit({
      type: 'peer',
      peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
      generation: worker.generation,
    });
    worker.emit({
      type: 'frame',
      frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
      displayGeneration: 0,
      generation: worker.generation,
    });
    desktop = screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    );
    guideKey(desktop, { code: 'F5', key: 'F5' });
    expect(document.querySelector('[data-shortcut-guide]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: "Don't remind" }));
    expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
    openTool('Session');
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    });
    worker.emit({
      type: 'state',
      state: 'connected',
      generation: worker.generation,
    });
    worker.emit({
      type: 'peer',
      peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
      generation: worker.generation,
    });
    worker.emit({
      type: 'frame',
      frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
      displayGeneration: 0,
      generation: worker.generation,
    });
    desktop = screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    );
    guideKey(desktop, { code: 'F5', key: 'F5' });
    expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
  } finally {
    try {
      window.localStorage?.removeItem('webClient.shortcutHintDismissed');
    } catch {}
  }
});

test('只读、未就绪和已工作区全屏不提示；表单、输入法和普通剪贴板不受引导影响', async () => {
  try {
    window.localStorage?.removeItem('webClient.shortcutHintDismissed');
  } catch {}
  await start();
  const desktop = screen.getByLabelText(
    'Remote desktop. Focus to send keyboard and mouse input.',
  );
  guideKey(desktop);
  expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
  worker.emit({
    type: 'peer',
    peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });
  for (const keys of [
    { code: 'KeyC', key: 'c', ctrlKey: true },
    { code: 'KeyX', key: 'x', ctrlKey: true },
    { code: 'KeyV', key: 'v', ctrlKey: true },
    { code: 'Insert', key: 'Insert', shiftKey: true },
    { code: 'KeyA', key: 'A', shiftKey: true },
    { code: 'KeyT', key: 't', ctrlKey: true, isComposing: true },
    { code: 'KeyT', key: 't', ctrlKey: true, repeat: true },
  ])
    expect(guideKey(desktop, keys).defaultPrevented).toBe(false);
  const altGraph = new window.KeyboardEvent('keydown', {
    code: 'KeyS',
    key: 'ß',
    ctrlKey: true,
    altKey: true,
    bubbles: true,
  });
  Object.defineProperty(altGraph, 'getModifierState', {
    value: (name: string) => name === 'AltGraph',
  });
  fireEvent(desktop, altGraph);
  expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
  fireEvent.paste(desktop, {
    clipboardData: { items: [], getData: () => 'clipboard preserved' },
  });
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'paste',
      content: { text: 'clipboard preserved' },
    }),
  );
  for (const name of ['password', 'remote path', 'chat', 'quality']) {
    const field = document.createElement('input');
    field.setAttribute('aria-label', name);
    document.body.append(field);
    act(() => field.focus());
    fireEvent.keyDown(field, { code: 'KeyT', key: 't', ctrlKey: true });
    expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
    field.remove();
  }
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: false, clipboard: true, audio: true, file: true },
    generation: worker.generation,
  });
  guideKey(desktop);
  expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: true, clipboard: true, audio: true, file: true },
    generation: worker.generation,
  });
  const original = Object.getOwnPropertyDescriptor(
    document,
    'fullscreenElement',
  );
  try {
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: screen.getByLabelText('Web Client'),
    });
    guideKey(desktop);
    expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: null,
    });
    guideKey(desktop);
    expect(document.querySelector('[data-shortcut-guide]')).toBeTruthy();
  } finally {
    if (original)
      Object.defineProperty(document, 'fullscreenElement', original);
    else Reflect.deleteProperty(document, 'fullscreenElement');
  }
});

test.each(['closed', 'failed', 'revoked', 'account', 'configuration'])(
  '引导遇到%s立即清理；旧全屏按钮不能作用于新会话',
  async (action) => {
    try {
      window.localStorage?.removeItem('webClient.shortcutHintDismissed');
    } catch {}
    const view = await start();
    worker.emit({
      type: 'peer',
      peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
      generation: worker.generation,
    });
    worker.emit({
      type: 'frame',
      frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
      displayGeneration: 0,
      generation: worker.generation,
    });
    const desktop = screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    );
    guideKey(desktop);
    const oldButton = screen.getByRole('button', { name: 'Go fullscreen' });
    const surface = screen.getByLabelText('Web Client');
    surface.requestFullscreen = jest
      .fn<() => Promise<void>>()
      .mockResolvedValue();
    if (action === 'revoked')
      worker.emit({
        type: 'permissions',
        permissions: {
          keyboard: false,
          clipboard: true,
          audio: true,
          file: true,
        },
        generation: worker.generation,
      });
    else if (action === 'account') {
      mockAccount = 'another-fixture-account';
      view.rerender(React.createElement(WebClientPage));
    } else if (action === 'configuration') {
      mockConfiguration = undefined;
      view.rerender(React.createElement(WebClientPage));
    } else
      worker.emit({
        type: 'state',
        state: action,
        generation: worker.generation,
      });
    expect(document.querySelector('[data-shortcut-guide]')).toBeNull();
    fireEvent.click(oldButton);
    expect(surface.requestFullscreen).not.toHaveBeenCalled();
  },
);

test.each([true, false])(
  '一键全屏真实请求全屏，Keyboard API可用=%s时状态如实，关闭动画后再锁键',
  async (supported) => {
    const originalKeyboard = Object.getOwnPropertyDescriptor(
      navigator,
      'keyboard',
    );
    const originalFullscreen = Object.getOwnPropertyDescriptor(
      document,
      'fullscreenElement',
    );
    const keyboard = {
      lock: jest.fn<() => Promise<void>>().mockResolvedValue(),
      unlock: jest.fn(),
    };
    Object.defineProperty(navigator, 'keyboard', {
      configurable: true,
      value: supported ? keyboard : undefined,
    });
    try {
      const desktop = await readyDesktop();
      const surface = screen.getByLabelText('Web Client');
      const request = jest
        .fn<() => Promise<void>>()
        .mockImplementation(async () => {
          Object.defineProperty(document, 'fullscreenElement', {
            configurable: true,
            value: surface,
          });
          document.dispatchEvent(new Event('fullscreenchange'));
        });
      surface.requestFullscreen = request;
      guideKey(desktop);
      fireEvent.click(screen.getByRole('button', { name: 'Go fullscreen' }));
      expect(request).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(document.activeElement).toBe(desktop));
      if (supported)
        await waitFor(() => expect(keyboard.lock).toHaveBeenCalledTimes(1));
      else expect(keyboard.lock).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog')).toBeNull();
      openTool('Keyboard');
      await waitFor(() =>
        expect(
          document.querySelector(
            supported
              ? '[data-keyboard-lock="idle"]'
              : '[data-keyboard-lock="unsupported"]',
          ),
        ).toBeTruthy(),
      );
    } finally {
      if (originalKeyboard)
        Object.defineProperty(navigator, 'keyboard', originalKeyboard);
      else Reflect.deleteProperty(navigator, 'keyboard');
      if (originalFullscreen)
        Object.defineProperty(
          document,
          'fullscreenElement',
          originalFullscreen,
        );
      else Reflect.deleteProperty(document, 'fullscreenElement');
    }
  },
);

test('引导全屏请求失败如实提示，迟到成功跨重连不抢焦点或锁键', async () => {
  const originalKeyboard = Object.getOwnPropertyDescriptor(
    navigator,
    'keyboard',
  );
  const originalFullscreen = Object.getOwnPropertyDescriptor(
    document,
    'fullscreenElement',
  );
  const keyboard = {
    lock: jest.fn<() => Promise<void>>().mockResolvedValue(),
    unlock: jest.fn(),
  };
  Object.defineProperty(navigator, 'keyboard', {
    configurable: true,
    value: keyboard,
  });
  try {
    const desktop = await readyDesktop();
    const surface = screen.getByLabelText('Web Client');
    surface.requestFullscreen = jest
      .fn<() => Promise<void>>()
      .mockRejectedValue(new Error('denied'));
    guideKey(desktop);
    fireEvent.click(screen.getByRole('button', { name: 'Go fullscreen' }));
    await waitFor(() =>
      expect(
        screen.getByText('The operation failed. Disconnect and try again.'),
      ).toBeTruthy(),
    );
    expect(keyboard.lock).not.toHaveBeenCalled();
    openTool('Disconnect');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    });
    worker.emit({
      type: 'state',
      state: 'connected',
      generation: worker.generation,
    });
    worker.emit({
      type: 'peer',
      peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
      generation: worker.generation,
    });
    worker.emit({
      type: 'frame',
      frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
      displayGeneration: 0,
      generation: worker.generation,
    });
    let complete!: () => void;
    surface.requestFullscreen = () =>
      new Promise((resolve) => {
        complete = resolve;
      });
    guideKey(desktop);
    fireEvent.click(screen.getByRole('button', { name: 'Go fullscreen' }));
    openTool('Keyboard');
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    const field = screen.getByLabelText('Remote ID');
    act(() => field.focus());
    await act(async () => {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: surface,
      });
      complete();
      await Promise.resolve();
    });
    expect(document.activeElement).toBe(field);
    expect(keyboard.lock).not.toHaveBeenCalled();
  } finally {
    if (originalKeyboard)
      Object.defineProperty(navigator, 'keyboard', originalKeyboard);
    else Reflect.deleteProperty(navigator, 'keyboard');
    if (originalFullscreen)
      Object.defineProperty(document, 'fullscreenElement', originalFullscreen);
    else Reflect.deleteProperty(document, 'fullscreenElement');
  }
});

test.each(['ready', 'new-focus', 'disconnect'])(
  '轻提示一键全屏在异步完成前遇到%s时仍核对当前资格，避免误抢焦点或锁键',
  async (boundary) => {
    try {
      window.localStorage?.removeItem('webClient.shortcutHintDismissed');
    } catch {}
    const originalKeyboard = Object.getOwnPropertyDescriptor(
      navigator,
      'keyboard',
    );
    const originalFullscreen = Object.getOwnPropertyDescriptor(
      document,
      'fullscreenElement',
    );
    const keyboard = {
      lock: jest.fn<() => Promise<void>>().mockResolvedValue(),
      unlock: jest.fn(),
    };
    Object.defineProperty(navigator, 'keyboard', {
      configurable: true,
      value: keyboard,
    });
    try {
      const desktop = await readyDesktop();
      const surface = screen.getByLabelText('Web Client');
      let resolveFullscreen!: () => void;
      surface.requestFullscreen = jest
        .fn<() => Promise<void>>()
        .mockImplementation(
          () =>
            new Promise((resolve) => {
              resolveFullscreen = () => {
                Object.defineProperty(document, 'fullscreenElement', {
                  configurable: true,
                  value: surface,
                });
                resolve();
              };
            }),
        );
      guideKey(desktop);
      fireEvent.click(screen.getByRole('button', { name: 'Go fullscreen' }));
      expect(surface.requestFullscreen).toHaveBeenCalledTimes(1);
      expect(keyboard.lock).not.toHaveBeenCalled();
      if (boundary === 'disconnect')
        fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
      if (boundary !== 'ready') {
        const field = document.createElement('input');
        surface.append(field);
        act(() => field.focus());
      }
      const active = document.activeElement;
      await act(async () => {
        resolveFullscreen();
        await Promise.resolve();
      });
      if (boundary === 'ready') {
        expect(document.activeElement).toBe(desktop);
        expect(keyboard.lock).toHaveBeenCalledTimes(1);
      } else {
        expect(document.activeElement).toBe(active);
        expect(keyboard.lock).not.toHaveBeenCalled();
      }
    } finally {
      if (originalKeyboard)
        Object.defineProperty(navigator, 'keyboard', originalKeyboard);
      else Reflect.deleteProperty(navigator, 'keyboard');
      if (originalFullscreen)
        Object.defineProperty(
          document,
          'fullscreenElement',
          originalFullscreen,
        );
      else Reflect.deleteProperty(document, 'fullscreenElement');
    }
  },
);

test('无需打开面板即可从远程画面粘贴文字；不会截获文本框粘贴', async () => {
  const desktop = await readyDesktop();
  const clipboardData = { items: [], getData: () => '直接粘贴的文字' };
  fireEvent.paste(desktop, { clipboardData });
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'paste',
      content: { text: '直接粘贴的文字' },
      displayGeneration: 0,
    }),
  );
  const count = worker.postMessage.mock.calls.length;
  fireEvent.paste(screen.getByLabelText('Remote ID'), { clipboardData });
  expect(worker.postMessage.mock.calls).toHaveLength(count);
});

test('自定义画质拖动只更新草稿，提交一次；光标缩放不发送输入或协议选项', async () => {
  await readyDesktop();
  openTool('Display');
  fireEvent.click(screen.getByRole('button', { name: 'Custom' }));
  const slider = screen.getByRole('slider', { name: 'Bitrate ratio' });
  const count = worker.postMessage.mock.calls.filter(
    ([m]) => m.type === 'view-options',
  ).length;
  fireEvent.change(slider, { target: { value: '10' } });
  fireEvent.change(slider, { target: { value: '100' } });
  expect(
    worker.postMessage.mock.calls.filter(([m]) => m.type === 'view-options'),
  ).toHaveLength(count);
  fireEvent.pointerUp(slider);
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'view-options',
      options: expect.objectContaining({
        quality: 'custom',
        customQuality: 100,
      }),
    }),
  );
  fireEvent.blur(slider);
  expect(
    worker.postMessage.mock.calls.filter(([m]) => m.type === 'view-options'),
  ).toHaveLength(count + 1);
  const sent = worker.postMessage.mock.calls.length;
  fireEvent.click(screen.getByRole('switch', { name: 'Zoom cursor' }));
  expect(worker.postMessage.mock.calls).toHaveLength(sent);
  fireEvent.click(screen.getByRole('button', { name: 'Balanced' }));
  expect(screen.queryByRole('slider', { name: 'Bitrate ratio' })).toBeNull();
});

test('连接与首个cursor在同批事件到达时保留形状，后续ID切换可恢复', async () => {
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await act(async () => {
    fireEvent.click(screen.getByText('Connect'));
  });
  const originalImageData = globalThis.ImageData;
  Object.defineProperty(globalThis, 'ImageData', {
    configurable: true,
    value: class {
      constructor(
        readonly data: Uint8ClampedArray,
        readonly width: number,
        readonly height: number,
      ) {}
    },
  });
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect: mockClear,
    drawImage: mockDraw,
    putImageData: jest.fn(),
  } as unknown as CanvasRenderingContext2D);
  jest
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockReturnValue('data:image/png;base64,AA==');
  try {
    act(() => {
      worker.onmessage?.({
        data: {
          type: 'state',
          state: 'connected',
          generation: worker.generation,
        },
      } as MessageEvent);
      worker.onmessage?.({
        data: {
          type: 'cursor',
          generation: worker.generation,
          cursor: {
            id: 'first',
            width: 32,
            height: 32,
            hotx: 4,
            hoty: 8,
            colors: new Uint8Array(4096),
          },
        },
      } as MessageEvent);
    });
    const desktop = screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    ) as HTMLCanvasElement;
    expect(desktop.style.cursor).toContain('4 8');
    worker.emit({
      type: 'cursor-id',
      id: 'unknown',
      generation: worker.generation,
    });
    expect(desktop.style.cursor).toBe('default');
    worker.emit({
      type: 'cursor-id',
      id: 'first',
      generation: worker.generation,
    });
    expect(desktop.style.cursor).toContain('4 8');
  } finally {
    Object.defineProperty(globalThis, 'ImageData', {
      configurable: true,
      value: originalImageData,
    });
  }
});

test('分辨率控件依赖本屏报告，发送后保留实际几何与canvas，旧状态不覆盖当前请求', async () => {
  const desktop = await readyDesktop();
  openTool('Display');
  const select = screen.getByLabelText(
    'Remote resolution',
  ) as HTMLSelectElement;
  expect(select.disabled).toBe(true);
  worker.emit({
    type: 'display-options',
    options: {
      display: 0,
      identity: '0:A',
      supported: true,
      resolutions: [
        { width: 800, height: 600 },
        { width: 1024, height: 768 },
      ],
      originalResolution: { width: 1024, height: 768 },
    },
    displayGeneration: 0,
    generation: worker.generation,
  });
  expect(select.disabled).toBe(false);
  fireEvent.change(select, { target: { value: '1024x768' } });
  const command = worker.postMessage.mock.calls
    .filter(([m]) => m.type === 'change-resolution')
    .at(-1)?.[0];
  expect(command).toMatchObject({
    display: 0,
    width: 1024,
    height: 768,
    displayGeneration: 0,
  });
  expect(select.value).toBe('800x600');
  expect(select.disabled).toBe(true);
  expect(
    screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    ),
  ).toBe(desktop);
  worker.emit({
    type: 'resolution-status',
    request: Number(command?.request) - 1,
    status: 'confirmed',
    generation: worker.generation,
  });
  expect(screen.queryByText('Target resolution confirmed.')).toBeNull();
  worker.emit({
    type: 'resolution-status',
    request: command?.request,
    status: 'unconfirmed',
    generation: worker.generation,
  });
  expect(
    screen.getByText(
      'Resolution change unconfirmed. Check the picture and retry.',
    ),
  ).toBeTruthy();
  expect(select.disabled).toBe(false);
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: false, clipboard: true, audio: true, file: true },
    generation: worker.generation,
  });
  expect(select.disabled).toBe(true);
});

test('稀疏PeerInfo保留SAS能力，键鼠撤权仍禁用CtrlAltDel', async () => {
  await readyDesktop();
  const emitPeer = (sasEnabled?: boolean) => {
    const peer = hbb.PeerInfo.decode(
      hbb.PeerInfo.encode({
        displays: [{ width: 800, height: 600 }],
        ...(sasEnabled === undefined ? {} : { sasEnabled }),
      }).finish(),
    );
    worker.emit({ type: 'peer', peer, generation: worker.generation });
    worker.emit({
      type: 'frame',
      frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
      displayGeneration: 0,
      generation: worker.generation,
    });
  };
  emitPeer(true);
  openTool('Session');
  const button = screen.getByRole('button', {
    name: 'Ctrl+Alt+Del',
  }) as HTMLButtonElement;
  expect(button.disabled).toBe(false);
  emitPeer();
  expect(button.disabled).toBe(false);
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: false, clipboard: true, audio: true, file: true },
    generation: worker.generation,
  });
  expect(button.disabled).toBe(true);
  expect(screen.getByRole('button', { name: 'Session' }).textContent).toBe(
    'View only',
  );
  expect(
    (screen.getByRole('button', { name: 'Control' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  expect(
    screen
      .getByRole('button', { name: 'View only' })
      .getAttribute('aria-pressed'),
  ).toBe('true');
});

test('截图粘贴优先使用 PNG；断开后丢弃尚未读完的图片', async () => {
  const desktop = await readyDesktop();
  let finish!: (value: ArrayBuffer) => void;
  const bytes = new Uint8Array([1, 2, 3]);
  const clipboardData = {
    getData: () => 'image alt text',
    items: [
      {
        kind: 'file',
        type: 'image/png',
        getAsFile: () => ({
          size: 3,
          arrayBuffer: () =>
            new Promise<ArrayBuffer>((resolve) => {
              finish = resolve;
            }),
        }),
      },
    ],
  };
  fireEvent.paste(desktop, { clipboardData });
  await act(async () => finish(bytes.buffer));
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'paste', content: { bytes } }),
  );
  const count = worker.postMessage.mock.calls.filter(
    ([m]) => m.type === 'paste',
  ).length;
  fireEvent.paste(desktop, { clipboardData });
  fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
  await act(async () => finish(bytes.buffer));
  expect(
    worker.postMessage.mock.calls.filter(([m]) => m.type === 'paste'),
  ).toHaveLength(count);
});

test('权限撤销与离开画面会取消粘贴，超限图片不读入内存', async () => {
  const desktop = await readyDesktop();
  const arrayBuffer = jest.fn();
  fireEvent.paste(desktop, {
    clipboardData: {
      items: [
        {
          kind: 'file',
          type: 'image/png',
          getAsFile: () => ({ size: 5 * 1024 * 1024, arrayBuffer }),
        },
      ],
    },
  });
  expect(arrayBuffer).not.toHaveBeenCalled();
  expect(
    screen.getByText('Paste failed. Check the content and try again.'),
  ).toBeDefined();
  fireEvent.blur(desktop);
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({ type: 'cancel-paste' }),
  );
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: true, clipboard: false, audio: true, file: true },
    generation: worker.generation,
  });
  const count = worker.postMessage.mock.calls.filter(
    ([m]) => m.type === 'paste',
  ).length;
  fireEvent.paste(desktop, {
    clipboardData: { items: [], getData: () => 'no access' },
  });
  expect(
    worker.postMessage.mock.calls.filter(([m]) => m.type === 'paste'),
  ).toHaveLength(count);
});

test('断开和重连拒绝旧剪贴板与帧，并移除剪贴板中转界面', async () => {
  await start();
  const previous = worker.generation;
  fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
  const closed = jest.fn();
  worker.emit({
    type: 'frame',
    displayGeneration: 0,
    frame: { close: closed, displayWidth: 1920, displayHeight: 1080 },
    generation: previous,
  });
  worker.emit({ type: 'clipboard', text: 'late secret', generation: previous });
  expect(closed).toHaveBeenCalledTimes(1);
  expect(mockDraw).not.toHaveBeenCalled();
  expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(screen.getByText('Connect'));
  });
  worker.emit({
    type: 'clipboard',
    text: 'still obsolete',
    generation: previous,
  });
  worker.emit({
    type: 'state',
    state: 'connected',
    generation: worker.generation,
  });
  await act(async () => {
    worker.emit({
      type: 'clipboard',
      text: 'current text',
      generation: worker.generation,
    });
  });
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith('current text');
  expect(screen.queryByLabelText('Remote clipboard text')).toBeNull();
  expect(screen.queryByLabelText('Local text')).toBeNull();
});

test('a failed session rejects a subsequent frame even with the same generation', async () => {
  await start();
  worker.emit({
    type: 'state',
    state: 'failed',
    generation: worker.generation,
  });
  const close = jest.fn();
  worker.emit({
    type: 'frame',
    displayGeneration: 0,
    generation: worker.generation,
    frame: { close },
  });
  expect(close).toHaveBeenCalledTimes(1);
  expect(mockDraw).not.toHaveBeenCalled();
});

test('replacing configuration terminates the old worker and clears all session text', async () => {
  const view = await start();
  worker.emit({
    type: 'state',
    state: 'awaitingApproval',
    generation: worker.generation,
  });
  fireEvent.change(screen.getByLabelText('Remote device password'), {
    target: { value: 'private password' },
  });
  worker.emit({
    type: 'clipboard',
    text: 'private remote text',
    generation: worker.generation,
  });
  const old = worker;
  mockConfiguration = undefined;
  view.rerender(React.createElement(WebClientPage));
  await waitFor(() => expect(old.terminate).toHaveBeenCalledTimes(1));
  worker = new TestWorker();
  mockCreateWorker.mockResolvedValue(worker as unknown as Worker);
  mockConfiguration = { ...profile };
  view.rerender(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  expect(screen.queryByLabelText('Local text')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Click to copy' })).toBeNull();
  worker.emit({
    type: 'state',
    state: 'awaitingApproval',
    generation: old.generation,
  });
  expect(value('Remote device password')).toBe('');
});

test('自动凭据查询和认证不创建密码表单；无记录或失败才显示手动输入且可取消', async () => {
  await start();
  for (const state of [
    'checkingCredentials',
    'automaticAuthenticating',
    'connected',
  ]) {
    worker.emit({ type: 'state', state, generation: worker.generation });
    expect(screen.queryByLabelText('Remote device password')).toBeNull();
    expect(
      screen.queryByRole('checkbox', { name: 'Remember password' }),
    ).toBeNull();
    if (state !== 'connected')
      expect(
        screen.getByRole('button', { name: 'Cancel connection' }),
      ).toBeTruthy();
  }
  worker.emit({
    type: 'state',
    state: 'authenticating',
    generation: worker.generation,
  });
  expect(screen.getByLabelText('Remote device password')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel connection' }));
  const oldGeneration = worker.generation - 1;
  worker.emit({
    type: 'state',
    state: 'automaticAuthenticating',
    generation: oldGeneration,
  });
  expect(screen.queryByText('Connecting with your saved password.')).toBeNull();
});

test('捕获快捷键入口真实请求网页全屏和全部键，失焦释放；不支持则不进入全屏', async () => {
  const originalKeyboard = Object.getOwnPropertyDescriptor(
    navigator,
    'keyboard',
  );
  const originalFullscreen = Object.getOwnPropertyDescriptor(
    document,
    'fullscreenElement',
  );
  const keyboard = {
    lock: jest.fn<() => Promise<void>>().mockResolvedValue(),
    unlock: jest.fn(),
  };
  Object.defineProperty(navigator, 'keyboard', {
    configurable: true,
    value: keyboard,
  });
  jest.spyOn(document, 'hasFocus').mockReturnValue(true);
  try {
    const desktop = await readyDesktop();
    const surface = screen.getByLabelText('Web Client');
    const request = jest
      .fn<() => Promise<void>>()
      .mockImplementation(async () => {
        Object.defineProperty(document, 'fullscreenElement', {
          configurable: true,
          value: surface,
        });
        document.dispatchEvent(new Event('fullscreenchange'));
      });
    surface.requestFullscreen = request;
    openTool('Keyboard');
    fireEvent.click(
      screen.getByRole('button', { name: 'Fullscreen and enable' }),
    );
    await waitFor(() => expect(keyboard.lock).toHaveBeenCalledTimes(1));
    expect(request).toHaveBeenCalledTimes(1);
    expect(keyboard.lock.mock.calls[0]).toEqual([]);
    expect(document.activeElement).toBe(desktop);
    fireEvent.blur(desktop);
    expect(keyboard.unlock).toHaveBeenCalledTimes(1);
    // 打开键鼠暂停接管，返回画布不自动重锁；明确开启才恢复。
    openTool('Keyboard');
    fireEvent.click(screen.getByRole('button', { name: 'Show session menu' }));
    act(() => desktop.focus());
    await act(async () => {
      await Promise.resolve();
    });
    expect(keyboard.lock).toHaveBeenCalledTimes(1);
    openTool('Keyboard');
    fireEvent.click(screen.getByRole('button', { name: 'Enable capture' }));
    await waitFor(() => expect(keyboard.lock).toHaveBeenCalledTimes(2));
    expect(request).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(desktop);
    Object.defineProperty(navigator, 'keyboard', {
      configurable: true,
      value: undefined,
    });
    openTool('Keyboard');
    expect(
      screen.queryByRole('button', { name: 'Fullscreen and enable' }),
    ).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText('This browser does not support shortcut capture'),
    ).toBeTruthy();
  } finally {
    if (originalKeyboard)
      Object.defineProperty(navigator, 'keyboard', originalKeyboard);
    else Reflect.deleteProperty(navigator, 'keyboard');
    if (originalFullscreen)
      Object.defineProperty(document, 'fullscreenElement', originalFullscreen);
    else Reflect.deleteProperty(document, 'fullscreenElement');
  }
});

test('锁键拒绝后菜单保留真实失败与重试，返回画布不自动重锁', async () => {
  const originalKeyboard = Object.getOwnPropertyDescriptor(
    navigator,
    'keyboard',
  );
  const originalFullscreen = Object.getOwnPropertyDescriptor(
    document,
    'fullscreenElement',
  );
  const keyboard = {
    lock: jest
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('denied'))
      .mockResolvedValue(),
    unlock: jest.fn(),
  };
  Object.defineProperty(navigator, 'keyboard', {
    configurable: true,
    value: keyboard,
  });
  jest.spyOn(document, 'hasFocus').mockReturnValue(true);
  try {
    const desktop = await readyDesktop();
    const workspace = screen.getByLabelText('Web Client');
    workspace.requestFullscreen = jest
      .fn<() => Promise<void>>()
      .mockImplementation(async () => {
        Object.defineProperty(document, 'fullscreenElement', {
          configurable: true,
          value: workspace,
        });
        document.dispatchEvent(new Event('fullscreenchange'));
      });
    openTool('Keyboard');
    fireEvent.click(
      screen.getByRole('button', { name: 'Fullscreen and enable' }),
    );
    await waitFor(() =>
      expect(
        document.querySelector('[data-keyboard-lock="denied"]'),
      ).toBeTruthy(),
    );
    act(() =>
      screen.getByRole('button', { name: 'Keyboard and mouse' }).focus(),
    );
    openTool('Keyboard');
    expect(
      screen.getByText('Shortcut capture could not be enabled'),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show session menu' }));
    act(() => desktop.focus());
    await act(async () => {
      await Promise.resolve();
    });
    expect(keyboard.lock).toHaveBeenCalledTimes(1);
    openTool('Keyboard');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(keyboard.lock).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(
        document.querySelector('[data-keyboard-lock="locked"]'),
      ).toBeTruthy(),
    );
  } finally {
    if (originalKeyboard)
      Object.defineProperty(navigator, 'keyboard', originalKeyboard);
    else Reflect.deleteProperty(navigator, 'keyboard');
    if (originalFullscreen)
      Object.defineProperty(document, 'fullscreenElement', originalFullscreen);
    else Reflect.deleteProperty(document, 'fullscreenElement');
  }
});

test('捕获入口请求全屏尚未完成时取消连接，迟到完成不恢复画面焦点或锁', async () => {
  const originalKeyboard = Object.getOwnPropertyDescriptor(
    navigator,
    'keyboard',
  );
  const originalFullscreen = Object.getOwnPropertyDescriptor(
    document,
    'fullscreenElement',
  );
  const keyboard = {
    lock: jest.fn<() => Promise<void>>().mockResolvedValue(),
    unlock: jest.fn(),
  };
  Object.defineProperty(navigator, 'keyboard', {
    configurable: true,
    value: keyboard,
  });
  jest.spyOn(document, 'hasFocus').mockReturnValue(true);
  try {
    const desktop = await readyDesktop();
    const surface = screen.getByLabelText('Web Client');
    let complete!: () => void;
    surface.requestFullscreen = () =>
      new Promise((resolve) => {
        complete = resolve;
      });
    openTool('Keyboard');
    fireEvent.click(
      screen.getByRole('button', { name: 'Fullscreen and enable' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    await act(async () => {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: surface,
      });
      document.dispatchEvent(new Event('fullscreenchange'));
      complete();
      await Promise.resolve();
    });
    expect(keyboard.lock).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(desktop);
  } finally {
    if (originalKeyboard)
      Object.defineProperty(navigator, 'keyboard', originalKeyboard);
    else Reflect.deleteProperty(navigator, 'keyboard');
    if (originalFullscreen)
      Object.defineProperty(document, 'fullscreenElement', originalFullscreen);
    else Reflect.deleteProperty(document, 'fullscreenElement');
  }
});

test.each(['form', 'blur', 'hidden'])(
  '捕获入口等待全屏期间%s，迟到完成不抢新焦点或请求锁',
  async (boundary) => {
    const originalKeyboard = Object.getOwnPropertyDescriptor(
      navigator,
      'keyboard',
    );
    const originalFullscreen = Object.getOwnPropertyDescriptor(
      document,
      'fullscreenElement',
    );
    const keyboard = {
      lock: jest.fn<() => Promise<void>>().mockResolvedValue(),
      unlock: jest.fn(),
    };
    Object.defineProperty(navigator, 'keyboard', {
      configurable: true,
      value: keyboard,
    });
    try {
      const desktop = await readyDesktop();
      const surface = screen.getByLabelText('Web Client');
      let complete!: () => void;
      surface.requestFullscreen = () =>
        new Promise((resolve) => {
          complete = resolve;
        });
      openTool('Keyboard');
      fireEvent.click(
        screen.getByRole('button', { name: 'Fullscreen and enable' }),
      );
      if (boundary === 'form') {
        const field = document.createElement('input');
        surface.append(field);
        field.focus();
      }
      const active = document.activeElement;
      const focus = jest.spyOn(desktop, 'focus');
      if (boundary === 'blur')
        jest.spyOn(document, 'hasFocus').mockReturnValue(false);
      if (boundary === 'hidden')
        jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
      await act(async () => {
        Object.defineProperty(document, 'fullscreenElement', {
          configurable: true,
          value: surface,
        });
        document.dispatchEvent(new Event('fullscreenchange'));
        complete();
        await Promise.resolve();
      });
      expect(document.activeElement).toBe(active);
      expect(focus).not.toHaveBeenCalled();
      expect(keyboard.lock).not.toHaveBeenCalled();
    } finally {
      if (originalKeyboard)
        Object.defineProperty(navigator, 'keyboard', originalKeyboard);
      else Reflect.deleteProperty(navigator, 'keyboard');
      if (originalFullscreen)
        Object.defineProperty(
          document,
          'fullscreenElement',
          originalFullscreen,
        );
      else Reflect.deleteProperty(document, 'fullscreenElement');
    }
  },
);

test('Worker失败和撤销剪贴板权限清理复制回退并拒绝迟到内容', async () => {
  await start();
  jest
    .mocked(navigator.clipboard.writeText)
    .mockRejectedValue(new Error('blocked'));
  worker.emit({
    type: 'clipboard',
    text: 'private remote text',
    generation: worker.generation,
  });
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Click to copy' })).toBeTruthy(),
  );
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: true, clipboard: false },
    generation: worker.generation,
  });
  expect(screen.queryByRole('button', { name: 'Click to copy' })).toBeNull();
  const count = jest.mocked(navigator.clipboard.writeText).mock.calls.length;
  worker.emit({
    type: 'clipboard',
    text: 'revoked',
    generation: worker.generation,
  });
  expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(count);
  act(() => worker.onerror?.());
  expect(worker.terminate).toHaveBeenCalledTimes(1);
});

test('worker connection receives only the public profile, omitting iceServers when WebRTC is disabled and forwarding server/default ICE when enabled', async () => {
  mockConfiguration = {
    ...profile,
    webrtcEnabled: false,
    iceServers: [
      { urls: 'turn:turn.example.com:3478', username: 'u', credential: 'p' },
    ],
    unexpectedToken: 'never-forward',
  } as WebClientConfiguration;
  await start();
  const sentDisabled = worker.postMessage.mock.calls.find(
    ([m]) => m.type === 'connect',
  )?.[0];
  expect(sentDisabled?.profile).toEqual({
    idServerUrl: profile.idServerUrl,
    relayServerUrl: profile.relayServerUrl,
    serverPublicKey: profile.serverPublicKey,
  });

  cleanup();
  worker.postMessage.mockClear();
  mockConfiguration = {
    ...profile,
    webrtcEnabled: true,
    unexpectedToken: 'never-forward',
  } as WebClientConfiguration;
  await start();
  const sentEnabled = worker.postMessage.mock.calls.find(
    ([m]) => m.type === 'connect',
  )?.[0];
  expect(sentEnabled?.profile).toEqual({
    idServerUrl: profile.idServerUrl,
    relayServerUrl: profile.relayServerUrl,
    serverPublicKey: profile.serverPublicKey,
    iceServers: DEFAULT_ICE_SERVERS,
  });
});

test('confirms WebRTC takeover with Console and disconnects on 403 revocation during P2P status polling', async () => {
  jest.useFakeTimers();
  try {
    mockMarkWebRtcOpen.mockResolvedValueOnce({ active: true });
    mockGetSessionStatus.mockRejectedValueOnce({ response: { status: 403 } });
    mockConfiguration = {
      ...profile,
      webrtcEnabled: true,
      iceServers: [{ urls: 'stun:stun.example.com:3478' }],
    };
    await start();
    await act(async () => {
      worker.emit({
        type: 'transport-selected',
        transport: 'webrtc',
        req: 7,
        generation: worker.generation,
      });
      await Promise.resolve();
    });
    expect(mockMarkWebRtcOpen).toHaveBeenCalledWith(
      'desktop-grant',
      expect.objectContaining({ signal: expect.any(Object) }),
    );
    expect(worker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'transport-ack',
        req: 7,
        ok: true,
      }),
    );

    await act(async () => {
      jest.advanceTimersByTime(15_000);
      await Promise.resolve();
    });
    expect(mockGetSessionStatus).toHaveBeenCalledWith(
      'desktop-grant',
      expect.objectContaining({ signal: expect.any(Object) }),
    );
    expect(worker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'disconnect' }),
    );
  } finally {
    jest.useRealTimers();
  }
});

test('WebRTC status polling fails closed on 3 consecutive transient errors and connection details show DTLS / WebRTC P2P without legacy warning', async () => {
  jest.useFakeTimers();
  try {
    mockMarkWebRtcOpen.mockResolvedValueOnce({ active: true });
    mockGetSessionStatus
      .mockRejectedValueOnce({ response: { status: 503 } })
      .mockRejectedValueOnce({ response: { status: 503 } })
      .mockRejectedValueOnce({ response: { status: 503 } });
    mockConfiguration = {
      ...profile,
      webrtcEnabled: true,
      iceServers: [{ urls: 'stun:stun.example.com:3478' }],
    };
    await readyDesktop();
    await act(async () => {
      worker.emit({
        type: 'transport-selected',
        transport: 'webrtc',
        req: 9,
        generation: worker.generation,
      });
      await Promise.resolve();
    });
    await act(async () => {
      worker.emit({
        type: 'security',
        kxVersion: 0,
        generation: worker.generation,
      });
    });

    openTool('Session');
    expect(screen.getByText('DTLS (WebRTC)')).toBeTruthy();
    expect(screen.getAllByText('P2P').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Legacy encryption')).toBeNull();

    // Two transient 503s keep the session alive; the 3rd fails closed.
    const disconnectCallsBefore = () =>
      worker.postMessage.mock.calls.filter(
        ([msg]) => (msg as { type?: string })?.type === 'disconnect',
      ).length;
    const before = disconnectCallsBefore();
    for (let i = 0; i < 2; i += 1) {
      await act(async () => {
        jest.advanceTimersByTime(15_000);
        await Promise.resolve();
      });
    }
    expect(disconnectCallsBefore()).toBe(before);
    await act(async () => {
      jest.advanceTimersByTime(15_000);
      await Promise.resolve();
    });
    expect(disconnectCallsBefore()).toBe(before + 1);
  } finally {
    jest.useRealTimers();
  }
});

test('输入撤权阻止软键盘，并在全屏容器保留卡键恢复说明', async () => {
  await readyDesktop();
  openTool('Input controls');
  openKeyboard('text');
  fireEvent.change(screen.getByLabelText('Keyboard text'), {
    target: { value: 'Do not send while revoked' },
  });
  const button = screen.getByText('Send text') as HTMLButtonElement;
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: false, clipboard: true },
    generation: worker.generation,
  });
  expect(button.disabled).toBe(true);
  const canvas = screen.getByLabelText(
    'Remote desktop. Focus to send keyboard and mouse input.',
  );
  expect(canvas.tabIndex).toBe(-1);
  expect(
    canvas
      .closest('section')
      ?.contains(
        screen.getByText(/Previously held keys or buttons may remain pressed/),
      ),
  ).toBe(true);
  const count = worker.postMessage.mock.calls.length;
  fireEvent.click(button);
  expect(worker.postMessage).toHaveBeenCalledTimes(count);
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: true, clipboard: true },
    generation: worker.generation,
  });
  expect(button.disabled).toBe(false);
});

const legacyNotice = 'Legacy encryption';
test('legacy warning survives password submission and login without blocking either', async () => {
  await start();
  worker.emit({
    type: 'state',
    state: 'authenticating',
    generation: worker.generation,
  });
  worker.emit({
    type: 'security',
    kxVersion: 0,
    generation: worker.generation,
  });
  expect(screen.getByRole('button', { name: legacyNotice })).toBeDefined();
  fireEvent.change(screen.getByLabelText('Remote device password'), {
    target: { value: 'synthetic' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  expect(worker.postMessage).toHaveBeenLastCalledWith({
    displayGeneration: 0,
    type: 'password',
    password: 'synthetic',
    remember: false,
    generation: worker.generation,
  });
  worker.emit({
    type: 'state',
    state: 'connected',
    generation: worker.generation,
  });
  worker.emit({
    type: 'peer',
    peer: { currentDisplay: 0, displays: [{ width: 1920, height: 1080 }] },
    generation: worker.generation,
  });
  expect(screen.getByRole('button', { name: legacyNotice })).toBeDefined();
  const fullscreenSurface = screen
    .getByLabelText('Remote desktop. Focus to send keyboard and mouse input.')
    .closest('section');
  expect(
    fullscreenSurface?.contains(
      screen.getByRole('button', { name: legacyNotice }),
    ),
  ).toBe(true);
});

test('disconnect and reconnect suppress old legacy notices and KX 1 has no legacy notice', async () => {
  await start();
  const previous = worker.generation;
  worker.emit({ type: 'security', kxVersion: 0, generation: previous });
  expect(screen.getByRole('button', { name: legacyNotice })).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
  expect(screen.queryByRole('button', { name: legacyNotice })).toBeNull();
  await act(async () => {
    fireEvent.click(screen.getByText('Connect'));
  });
  worker.emit({ type: 'security', kxVersion: 0, generation: previous });
  expect(screen.queryByRole('button', { name: legacyNotice })).toBeNull();
  worker.emit({
    type: 'security',
    kxVersion: 1,
    generation: worker.generation,
  });
  worker.emit({
    type: 'state',
    state: 'connected',
    generation: worker.generation,
  });
  expect(screen.queryByRole('button', { name: legacyNotice })).toBeNull();
});

test.each(['configuration', 'crash', 'failed'] as const)(
  '%s clears the old protocol notice',
  async (reason) => {
    const view = await start();
    const previous = worker;
    const generation = worker.generation;
    worker.emit({ type: 'security', kxVersion: 0, generation });
    expect(screen.getByRole('button', { name: legacyNotice })).toBeDefined();
    if (reason === 'configuration') {
      mockConfiguration = {
        ...profile,
        relayServerUrl: 'wss://example.test/another-relay',
      };
      view.rerender(React.createElement(WebClientPage));
      previous.emit({ type: 'security', kxVersion: 0, generation });
    } else if (reason === 'crash') act(() => worker.onerror?.());
    else worker.emit({ type: 'state', state: 'failed', generation });
    expect(screen.queryByRole('button', { name: legacyNotice })).toBeNull();
  },
);

test('文件会话单独认证并拒绝断开后的目录事件', async () => {
  await start();
  await openFileTool();
  const fileGeneration =
    worker.postMessage.mock.calls.at(-1)?.[0].fileGeneration;
  expect(fileGeneration).toBe(1);
  const generation = worker.generation;
  worker.emit({
    type: 'files-state',
    state: 'awaitingApproval',
    fileGeneration,
    generation,
  });
  expect(screen.queryByLabelText('File session password')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Use password' }));
  fireEvent.change(screen.getByLabelText('File session password'), {
    target: { value: 'file-only' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'files-password',
      password: 'file-only',
      fileGeneration,
    }),
  );
  worker.emit({
    type: 'files-state',
    state: 'connected',
    fileGeneration,
    generation,
  });
  worker.emit({
    type: 'files-event',
    event: { type: 'directory', path: 'C:/资料', entries: [] },
    fileGeneration,
    generation,
  });
  expect(value('Remote directory')).toBe('C:/资料');
  fireEvent.click(screen.getByRole('button', { name: 'Disconnect files' }));
  worker.emit({
    type: 'files-state',
    state: 'connected',
    fileGeneration,
    generation,
  });
  worker.emit({
    type: 'files-event',
    event: { type: 'directory', path: 'C:/迟到内容', entries: [] },
    fileGeneration,
    generation,
  });
  expect(value('Remote directory')).toBe('');
  expect(
    (screen.getByLabelText('Remote directory') as HTMLInputElement).disabled,
  ).toBe(true);
});

test('文件撤权清理后拒绝同代次迟到事件，恢复权限须重新连接', async () => {
  await start();
  await openFileTool();
  const fileGeneration = Number(
    worker.postMessage.mock.calls.find(([m]) => m.type === 'files-connect')?.[0]
      .fileGeneration,
  );
  const generation = worker.generation;
  const emit = (message: object) =>
    worker.emit({ ...message, generation, fileGeneration });
  emit({ type: 'files-state', state: 'connected' });
  emit({
    type: 'files-event',
    event: { type: 'directory', path: 'C:/Files', entries: [] },
  });
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: true, clipboard: true, audio: true, file: false },
    generation,
  });
  expect(value('Remote directory')).toBe('');
  emit({ type: 'files-state', state: 'connected' });
  emit({
    type: 'files-event',
    event: { type: 'directory', path: 'C:/Late', entries: [] },
  });
  emit({ type: 'files-error', code: 'password' });
  expect(value('Remote directory')).toBe('');
  expect(screen.queryByLabelText('File session password')).toBeNull();
  expect(
    (screen.getByLabelText('Remote directory') as HTMLInputElement).disabled,
  ).toBe(true);
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: true, clipboard: true, audio: true, file: true },
    generation,
  });
  await waitFor(() =>
    expect(
      worker.postMessage.mock.calls.filter(([m]) => m.type === 'files-connect'),
    ).toHaveLength(2),
  );
  expect(
    Number(worker.postMessage.mock.calls.at(-1)?.[0].fileGeneration),
  ).toBeGreaterThan(fileGeneration);
});

test('文件自动认证等待时不要求重输密码，认证失败后才展开输入', async () => {
  await start();
  await openFileTool();
  const fileGeneration =
    worker.postMessage.mock.calls.at(-1)?.[0].fileGeneration;
  const generation = worker.generation;
  worker.emit({
    type: 'files-state',
    state: 'authenticating',
    fileGeneration,
    generation,
  });
  expect(screen.queryByLabelText('File session password')).toBeNull();
  worker.emit({
    type: 'files-error',
    code: 'password',
    fileGeneration,
    generation,
  });
  worker.emit({
    type: 'files-state',
    state: 'awaitingApproval',
    fileGeneration,
    generation,
  });
  expect(screen.getByLabelText('File session password')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Use password' })).toBeNull();
  worker.emit({
    type: 'files-state',
    state: 'connected',
    fileGeneration,
    generation,
  });
  expect(screen.queryByLabelText('File session password')).toBeNull();
});

test('软键盘显式发送组合文本，并携带当前显示代次', async () => {
  await start();
  worker.emit({
    type: 'peer',
    peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });
  openTool('Input controls');
  openKeyboard('text');
  fireEvent.change(screen.getByLabelText('Keyboard text'), {
    target: { value: '中文输入' },
  });
  expect(
    worker.postMessage.mock.calls.some(([message]) => message.type === 'text'),
  ).toBe(false);
  fireEvent.click(screen.getAllByText('Send text')[0]);
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({
      type: 'text',
      text: '中文输入',
      displayGeneration: 0,
    }),
  );
  expect(value('Keyboard text')).toBe('');
});

test('独立审查：取消旧下载后其迟到写入失败不能取消新下载', async () => {
  let rejectOld: (error: Error) => void = () => {};
  const oldWrite = new Promise<void>((_resolve, reject) => {
    rejectOld = reject;
  });
  const writer = (write: () => Promise<void>) => ({
    write,
    close: async () => {},
    abort: async () => {},
  });
  const oldWriter = writer(() => oldWrite);
  const newWriter = writer(async () => {});
  let picks = 0;
  Object.assign(window, {
    showSaveFilePicker: async () => ({
      createWritable: async () => (++picks === 1 ? oldWriter : newWriter),
    }),
  });
  try {
    await start();
    await openFileTool();
    const generation = worker.generation;
    const fileGeneration =
      worker.postMessage.mock.calls.at(-1)?.[0].fileGeneration;
    const emit = (event: object) =>
      worker.emit({
        type: 'files-event',
        generation,
        fileGeneration,
        event,
      });
    const progress = (id: number, name: string, phase: string) =>
      emit({
        type: 'progress',
        progress: {
          id,
          name,
          phase,
          total: 1,
          transferred: 0,
          direction: 'download',
        },
      });
    worker.emit({
      type: 'files-state',
      state: 'connected',
      generation,
      fileGeneration,
    });
    emit({
      type: 'directory',
      path: 'C:/',
      entries: ['a.bin', 'b.bin'].map((name) => ({
        name,
        path: `C:/${name}`,
        size: 1,
        directory: false,
      })),
    });
    downloadFile('a.bin');
    await waitFor(() =>
      expect(worker.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          command: expect.objectContaining({ type: 'download', name: 'a.bin' }),
        }),
      ),
    );
    progress(1, 'a.bin', 'waiting');
    emit({ type: 'chunk', id: 1, sequence: 1, bytes: new Uint8Array([1]) });
    fireEvent.click(screen.getByText('Cancel transfer'));
    progress(1, 'a.bin', 'cancelled');
    downloadFile('b.bin');
    await waitFor(() =>
      expect(worker.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          command: expect.objectContaining({ type: 'download', name: 'b.bin' }),
        }),
      ),
    );
    progress(2, 'b.bin', 'waiting');
    const count = worker.postMessage.mock.calls.length;
    await act(async () => {
      rejectOld(new Error('Old writer rejected after abort'));
      await Promise.resolve();
    });
    expect(worker.postMessage.mock.calls.slice(count)).toEqual([]);
  } finally {
    Reflect.deleteProperty(window, 'showSaveFilePicker');
  }
});

test('独立审查：页面隐藏时释放软键盘修饰键', async () => {
  await start();
  worker.emit({
    type: 'peer',
    peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });
  openTool('Input controls');
  openKeyboard();
  fireEvent.click(screen.getByRole('button', { name: 'Send Left Shift key' }));
  const down = worker.postMessage.mock.calls.at(-1)?.[0];
  expect(down).toMatchObject({
    type: 'input',
    input: { keyEvent: { down: true } },
  });
  const count = worker.postMessage.mock.calls.length;
  jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  expect(worker.postMessage.mock.calls.slice(count)).toContainEqual([
    expect.objectContaining({
      type: 'input',
      input: {
        keyEvent: {
          controlKey: hbb.ControlKey.Shift,
          down: false,
          mode: hbb.KeyboardMode.Legacy,
          modifiers: undefined,
        },
      },
    }),
  ]);
});

test('独立审查：旧音频启动失败不能关闭后来启动的播放器', async () => {
  const original = Reflect.get(globalThis, 'AudioContext');
  let rejectOld: (error: Error) => void = () => {};
  const pendingResume = new Promise<void>((_resolve, reject) => {
    rejectOld = reject;
  });
  const contexts: { state: string }[] = [];
  class Context {
    state = 'running';
    currentTime = 0;
    destination = {};
    first: boolean;
    constructor() {
      this.first = contexts.length === 0;
      contexts.push(this);
    }
    async resume() {
      if (this.first) await pendingResume;
    }
    async close() {
      this.state = 'closed';
    }
    createGain() {
      return { gain: { value: 1 }, connect() {}, disconnect() {} };
    }
  }
  Object.assign(globalThis, { AudioContext: Context });
  try {
    await start();
    worker.emit({
      type: 'ready',
      secureContext: true,
      videoDecoder: true,
      audioDecoder: true,
      generation: 0,
    });
    openTool('Audio');
    fireEvent.click(screen.getByRole('switch', { name: 'Play audio' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Play audio' }));
    await waitFor(() =>
      expect(
        screen
          .getByRole('switch', { name: 'Play audio' })
          .getAttribute('aria-checked'),
      ).toBe('true'),
    );
    expect(contexts).toHaveLength(2);
    expect(contexts[1].state).toBe('running');
    await act(async () => {
      rejectOld(new Error('Previous resume rejected'));
      await Promise.resolve();
    });
    expect(contexts[1].state).toBe('running');
  } finally {
    Object.assign(globalThis, { AudioContext: original });
  }
});

test('文件窗口收起保持文件会话、目录和画布；菜单切换不触发断开', async () => {
  const desktop = await readyDesktop();
  await openFileTool();
  const fileGeneration =
    worker.postMessage.mock.calls.at(-1)?.[0].fileGeneration;
  worker.emit({
    type: 'files-state',
    state: 'connected',
    generation: worker.generation,
    fileGeneration,
  });
  worker.emit({
    type: 'files-event',
    event: { type: 'directory', path: 'C:/测试资料', entries: [] },
    generation: worker.generation,
    fileGeneration,
  });
  hideFiles();
  expect(screen.queryByRole('button', { name: 'Disconnect files' })).toBeNull();
  expect(document.activeElement).toBe(desktop);
  worker.emit({
    type: 'files-event',
    event: { type: 'directory', path: 'C:/后台更新', entries: [] },
    generation: worker.generation,
    fileGeneration,
  });
  const count = worker.postMessage.mock.calls.length;
  openTool('Audio');
  await openFileTool();
  expect(value('Remote directory')).toBe('C:/后台更新');
  expect(
    screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    ),
  ).toBe(desktop);
  expect(
    worker.postMessage.mock.calls
      .slice(count)
      .some(([m]) =>
        ['disconnect', 'files-disconnect', 'files-connect'].includes(m.type),
      ),
  ).toBe(false);
});

test('关闭键盘菜单释放修饰键且隐藏内容不能操作', async () => {
  const desktop = await readyDesktop();
  openTool('Input controls');
  openKeyboard();
  fireEvent.click(screen.getByRole('button', { name: 'Send Left Ctrl key' }));
  const count = worker.postMessage.mock.calls.length;
  fireEvent.keyDown(
    screen.getByRole('button', { name: 'Send Left Ctrl key' }),
    {
      key: 'Escape',
    },
  );
  expect(worker.postMessage.mock.calls.slice(count)).toContainEqual([
    expect.objectContaining({
      type: 'input',
      input: {
        keyEvent: {
          controlKey: hbb.ControlKey.Control,
          down: false,
          mode: hbb.KeyboardMode.Legacy,
          modifiers: undefined,
        },
      },
    }),
  ]);
  expect(
    screen.queryByRole('button', { name: 'Send Left Ctrl key' }),
  ).toBeNull();
  openTool('Input controls');
  openKeyboard();
  expect(
    screen
      .getByRole('button', { name: 'Send Left Ctrl key' })
      .getAttribute('aria-pressed'),
  ).toBe('false');
  expect(desktop).toBeTruthy();
});

test('文件窗口隐藏后仍显示属于文件会话的旧协议与错误', async () => {
  await start();
  await openFileTool();
  const fileGeneration =
    worker.postMessage.mock.calls.at(-1)?.[0].fileGeneration;
  worker.emit({
    type: 'files-security',
    kxVersion: 0,
    generation: worker.generation,
    fileGeneration,
  });
  hideFiles();
  const warning = screen.getByRole('button', {
    name: 'File connection: legacy encryption',
  });
  fireEvent.click(warning);
  expect(
    screen
      .getAllByText(/RustDesk 1.4.9 uses the older method/)
      .some((e) => !e.closest('[hidden]')),
  ).toBe(true);
  expect(
    screen.queryByRole('button', { name: 'Legacy encryption' }),
  ).toBeNull();
  worker.emit({
    type: 'files-error',
    code: 'files',
    generation: worker.generation,
    fileGeneration,
  });
  expect(screen.getByRole('button', { name: 'Session notices' })).toBeTruthy();
});

test('文件成功后清除文件提示，保留独立音频错误', async () => {
  mockTranslations = {
    'webClient.error.audio': 'Audio failure remains',
    'webClient.error.files': 'File failure clears',
  };
  const view = await start();
  const currentWorker = worker;
  try {
    await waitFor(() =>
      expect(
        currentWorker.postMessage.mock.calls.some(
          ([item]) => item.type === 'connect',
        ),
      ).toBe(true),
    );
    const desktop = currentWorker.postMessage.mock.calls.find(
      ([item]) => item.type === 'connect',
    )?.[0];
    if (!desktop) throw new Error('Missing desktop connection');
    currentWorker.emit({
      type: 'state',
      state: 'connected',
      generation: desktop.generation,
    });
    await waitFor(() =>
      expect(
        document.querySelector('[data-session-state="connected"]'),
      ).toBeTruthy(),
    );
    await openFileTool();
    await waitFor(() =>
      expect(
        currentWorker.postMessage.mock.calls.some(
          ([item]) => item.type === 'files-connect',
        ),
      ).toBe(true),
    );
    const files = currentWorker.postMessage.mock.calls.find(
      ([item]) => item.type === 'files-connect',
    )?.[0];
    if (!files) throw new Error('Missing file connection');
    const emit = (event: object) =>
      currentWorker.emit({
        generation: desktop.generation,
        fileGeneration: files.fileGeneration,
        ...event,
      });
    emit({ type: 'files-state', state: 'connected' });
    emit({ type: 'files-error', code: 'files' });
    hideFiles();
    expect(screen.getAllByText('File failure clears').length).toBeGreaterThan(
      0,
    );
    currentWorker.emit({
      type: 'warning',
      code: 'audio',
      generation: desktop.generation,
    });
    emit({
      type: 'files-event',
      event: {
        type: 'progress',
        progress: {
          id: 1,
          name: 'test.txt',
          total: 5,
          transferred: 5,
          phase: 'done',
          direction: 'download',
        },
      },
    });
    expect(screen.queryAllByText('File failure clears')).toHaveLength(0);
    expect(screen.getByText('Audio failure remains')).toBeTruthy();
  } finally {
    view.unmount();
    await act(async () => {});
  }
});

test('全屏目标包含顶部菜单和文件浮窗，打开浮窗不改变canvas节点', async () => {
  const desktop = await readyDesktop();
  const surface = screen.getByLabelText('Web Client');
  const requestFullscreen = jest.fn<() => Promise<void>>().mockResolvedValue();
  Object.assign(surface, { requestFullscreen });
  fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));
  expect(requestFullscreen).toHaveBeenCalledTimes(1);
  await openFileTool();
  expect(surface.contains(screen.getByRole('dialog'))).toBe(true);
  expect(
    surface.contains(screen.getByRole('button', { name: 'Disconnect' })),
  ).toBe(true);
  expect(
    screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    ),
  ).toBe(desktop);
});

test('未连接只显示两列设备选择，输入与设备列表独立', () => {
  render(React.createElement(WebClientPage));
  const selection = document.querySelector('[data-device-selection]');
  expect(selection?.hasAttribute('hidden')).toBe(false);
  expect(
    document.querySelector('[data-workspace]')?.hasAttribute('hidden'),
  ).toBe(true);
  expect(selection?.contains(screen.getByLabelText('Remote ID'))).toBe(true);
  expect(
    selection?.contains(
      screen.getByRole('region', { name: 'Accessible devices' }),
    ),
  ).toBe(true);
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '987654321' },
  });
  expect(
    screen.getByRole('region', { name: 'Accessible devices' }),
  ).toBeTruthy();
  expect(
    screen.queryByRole('button', { name: 'Show session menu' }),
  ).toBeNull();
});

test('全屏中的会话断开后仍可通过按钮退出全屏', async () => {
  await start();
  const surface = screen.getByLabelText('Web Client');
  const original = Object.getOwnPropertyDescriptor(
    document,
    'fullscreenElement',
  );
  const exitFullscreen = jest.fn<() => Promise<void>>().mockResolvedValue();
  const originalExit = Object.getOwnPropertyDescriptor(
    document,
    'exitFullscreen',
  );
  try {
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: surface,
    });
    Object.defineProperty(document, 'exitFullscreen', {
      configurable: true,
      value: exitFullscreen,
    });
    act(() => document.dispatchEvent(new Event('fullscreenchange')));
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    const exit = screen.getByRole('button', { name: 'Exit fullscreen' });
    expect((exit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(exit);
    expect(exitFullscreen).toHaveBeenCalledTimes(1);
  } finally {
    if (original)
      Object.defineProperty(document, 'fullscreenElement', original);
    else Reflect.deleteProperty(document, 'fullscreenElement');
    if (originalExit)
      Object.defineProperty(document, 'exitFullscreen', originalExit);
    else Reflect.deleteProperty(document, 'exitFullscreen');
  }
});

test('菜单切换与固定不重建canvas，提供剪贴板工作台且不含旧侧栏', async () => {
  const desktop = await readyDesktop();
  const count = worker.postMessage.mock.calls.length;
  openTool('Display');
  fireEvent.click(screen.getByRole('button', { name: 'Pin menu' }));
  expect(screen.getByRole('button', { name: 'Unpin menu' })).toBeTruthy();
  openTool('Clipboard');
  expect(screen.getByRole('button', { name: 'Clipboard' })).toBeTruthy();
  openTool('Audio');
  expect(
    screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    ),
  ).toBe(desktop);
  expect(document.querySelector('[data-sidebar-mode]')).toBeNull();
  expect(
    worker.postMessage.mock.calls
      .slice(count)
      .some(([m]) => m.type === 'disconnect'),
  ).toBe(false);
});

test('通话收起后的准备、等待、活动状态使用实际词典键，并仍能结束', async () => {
  const media = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
  const worklet = Object.getOwnPropertyDescriptor(
    globalThis,
    'AudioWorkletNode',
  );
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: jest.fn() },
  });
  Object.defineProperty(globalThis, 'AudioWorkletNode', {
    configurable: true,
    value: class {},
  });
  let resolveMicrophone!: (value: boolean) => void;
  jest.spyOn(Microphone.prototype, 'start').mockImplementation(
    () =>
      new Promise((resolve) => {
        resolveMicrophone = resolve;
      }),
  );
  jest.spyOn(AudioPlayer.prototype, 'start').mockResolvedValue();
  mockTranslations = {
    'webClient.callPreparing': '准备麦克风',
    'webClient.callRequesting': '等待对方接受',
    'webClient.callActive': '通话进行中',
    'webClient.callStart': '拨打',
    'webClient.callMinimize': '收起通话窗口',
    'webClient.callHangup': '结束通话',
  };
  try {
    await readyDesktop();
    worker.emit({
      type: 'ready',
      secureContext: true,
      videoDecoder: true,
      audioDecoder: true,
      voiceEncoder: true,
      generation: worker.generation,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Voice call' }));
    fireEvent.click(screen.getByRole('button', { name: /拨打$/ }));
    fireEvent.click(screen.getByRole('button', { name: '收起通话窗口' }));
    expect(document.querySelector('[data-call-status]')?.textContent).toContain(
      '准备麦克风',
    );
    await act(async () => {
      resolveMicrophone(true);
    });
    const command = worker.postMessage.mock.calls
      .map(([message]) => message)
      .find((message) => message.type === 'call-start');
    if (!command) throw new Error('Call request missing');
    expect(document.querySelector('[data-call-status]')?.textContent).toContain(
      '等待对方接受',
    );
    worker.emit({
      type: 'call-state',
      state: 'active',
      callGeneration: command.callGeneration,
      generation: worker.generation,
    });
    expect(document.querySelector('[data-call-status]')?.textContent).toContain(
      '通话进行中',
    );
    fireEvent.click(screen.getByRole('button', { name: '结束通话' }));
    expect(document.querySelector('[data-call-status]')).toBeNull();
    expect(worker.postMessage).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'call-stop',
        callGeneration: command.callGeneration,
      }),
    );
  } finally {
    if (media) Object.defineProperty(navigator, 'mediaDevices', media);
    else Reflect.deleteProperty(navigator, 'mediaDevices');
    if (worklet) Object.defineProperty(globalThis, 'AudioWorkletNode', worklet);
    else Reflect.deleteProperty(globalThis, 'AudioWorkletNode');
  }
});

test('顶部菜单按钮支持方向键、Home和End导航', async () => {
  await start();
  const pin = screen.getByRole('button', { name: 'Pin menu' });
  fireEvent.keyDown(pin, { key: 'ArrowRight' });
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Session' }),
  );
  fireEvent.keyDown(screen.getByRole('button', { name: 'Session' }), {
    key: 'End',
  });
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Disconnect' }),
  );
  fireEvent.keyDown(screen.getByRole('button', { name: 'Disconnect' }), {
    key: 'Home',
  });
  expect(document.activeElement).toBe(pin);
});

test('连接时锁定页面滚动，断开恢复原滚动设置', async () => {
  const previous = document.body.style.overflow;
  document.body.style.overflow = 'auto';
  try {
    await start();
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    expect(document.body.style.overflow).toBe('auto');
    expect(
      document.querySelector('[data-device-selection]')?.hasAttribute('hidden'),
    ).toBe(false);
  } finally {
    document.body.style.overflow = previous;
  }
});

test('Escape只关闭菜单，不劫持远端canvas的Escape', async () => {
  const desktop = await readyDesktop();
  openTool('Input controls');
  fireEvent.keyDown(desktop, { key: 'Escape' });
  expect(screen.getByRole('button', { name: 'Screen keyboard' })).toBeTruthy();
  fireEvent.keyDown(screen.getByRole('button', { name: 'Screen keyboard' }), {
    key: 'Escape',
  });
  expect(screen.queryByRole('button', { name: 'Screen keyboard' })).toBeNull();
  expect(desktop).toBeTruthy();
});

test('旧协议说明包含风险与nightly限制，不根据版本字符串隐藏或展示开发证据', async () => {
  await start();
  worker.emit({
    type: 'security',
    kxVersion: 0,
    generation: worker.generation,
  });
  worker.emit({
    type: 'peer',
    peer: { version: '1.5.0', displays: [{ width: 800, height: 600 }] },
    generation: worker.generation,
  });
  const badge = screen.getByRole('button', { name: 'Legacy encryption' });
  fireEvent.focus(badge);
  const noticeId = badge.getAttribute('aria-controls');
  const notice = noticeId && document.getElementById(noticeId);
  if (!notice) throw new Error('Legacy notice missing');
  expect(notice.querySelector('p')?.closest('[hidden]')).toBeNull();
  expect(notice.textContent).toMatch(/known risk that can weaken/);
  expect(notice.textContent).toMatch(/specific official 1.5.0 nightly/);
  expect(notice.textContent).not.toMatch(/SHA|Verified 2026/);
  expect(notice.textContent).toContain('Remote client: 1.5.0');
});

test('目录编辑与已加载路径分离，失败时上传仍使用原目录', async () => {
  await start();
  await openFileTool();
  const fileGeneration =
    worker.postMessage.mock.calls.at(-1)?.[0].fileGeneration;
  const emit = (event: object) =>
    worker.emit({
      type: 'files-event',
      generation: worker.generation,
      fileGeneration,
      event,
    });
  worker.emit({
    type: 'files-state',
    state: 'connected',
    generation: worker.generation,
    fileGeneration,
  });
  emit({
    type: 'directory',
    path: 'C:/Valid',
    entries: [
      { name: 'Folder', path: 'C:/Valid/Folder', directory: true, size: 0 },
    ],
  });
  fireEvent.change(screen.getByLabelText('Remote directory'), {
    target: { value: 'C:/Missing' },
  });
  fireEvent.keyDown(screen.getByLabelText('Remote directory'), {
    key: 'Enter',
  });
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({ command: { type: 'list', path: 'C:/Missing' } }),
  );
  emit({ type: 'error', code: 'files' });
  expect(value('Remote directory')).toBe('C:/Missing');
  const file = new File(['upload'], 'a.txt');
  fireEvent.click(screen.getByRole('button', { name: 'Upload files' }));
  fireEvent.change(screen.getByLabelText('Upload to this folder'), {
    target: { files: [file] },
  });
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({
      command: { type: 'upload', path: 'C:/Valid', files: [file] },
    }),
  );
  const before = worker.postMessage.mock.calls.length;
  fireEvent.click(screen.getByRole('button', { name: 'Folder' }));
  expect(worker.postMessage.mock.calls.length).toBe(before);
  fireEvent.doubleClick(screen.getByRole('button', { name: 'Folder' }));
  expect(worker.postMessage.mock.calls.length).toBe(before);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel transfer' }));
  fireEvent.doubleClick(screen.getByRole('button', { name: 'Folder' }));
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({
      command: { type: 'list', path: 'C:/Valid/Folder' },
    }),
  );
});
test('单击文件只选中，下载必须通过明确按钮启动', async () => {
  await start();
  await openFileTool();
  const fileGeneration =
    worker.postMessage.mock.calls.at(-1)?.[0].fileGeneration;
  worker.emit({
    type: 'files-state',
    state: 'connected',
    generation: worker.generation,
    fileGeneration,
  });
  worker.emit({
    type: 'files-event',
    generation: worker.generation,
    fileGeneration,
    event: {
      type: 'directory',
      path: 'C:/',
      entries: [
        { name: 'file.bin', path: 'C:/file.bin', size: 1, directory: false },
      ],
    },
  });
  fireEvent.click(screen.getByRole('button', { name: 'file.bin' }));
  expect(
    worker.postMessage.mock.calls.some(
      ([m]) =>
        (m.command as { type?: string } | undefined)?.type === 'download',
    ),
  ).toBe(false);
  expect(
    (
      screen.getByRole('button', {
        name: 'Save to this computer',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(false);
});
test('窗口失焦后再聚焦也拒绝旧Worker剪贴板代次和图片', async () => {
  await start();
  const oldEpoch = worker.postMessage.mock.calls
    .filter(([m]) => m.type === 'clipboard-context')
    .at(-1)?.[0].clipboardGeneration as number;
  fireEvent(window, new Event('blur'));
  worker.emit({
    type: 'clipboard',
    text: 'old conversion',
    generation: worker.generation,
    clipboardGeneration: oldEpoch,
  });
  worker.emit({
    type: 'image',
    bytes: new Uint8Array([1, 2]),
    generation: worker.generation,
    clipboardGeneration: oldEpoch,
  });
  expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  expect(navigator.clipboard.write).not.toHaveBeenCalled();
  await act(async () => {
    worker.emit({
      type: 'clipboard',
      text: 'fresh',
      generation: worker.generation,
    });
  });
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith('fresh');
});

test.each([
  'connecting',
  'securing',
  'authenticating',
  'awaitingApproval',
  'twoFactor',
])('连接中 %s 可以直接取消，并拒绝迟到的成功', async (state) => {
  const view = render(React.createElement(WebClientPage));
  await waitFor(() => expect(worker.onmessage).toBeDefined());
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await act(async () => {
    fireEvent.click(screen.getByText('Connect'));
  });
  const generation = worker.generation;
  worker.emit({ type: 'state', state, generation });
  if (state === 'authenticating' || state === 'awaitingApproval')
    fireEvent.change(screen.getByLabelText('Remote device password'), {
      target: { value: 'discard-me' },
    });
  fireEvent.click(screen.getByRole('button', { name: 'Cancel connection' }));
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'disconnect',
      generation: generation + 1,
    }),
  );
  worker.emit({ type: 'state', state: 'connected', generation });
  expect(
    view.container
      .querySelector('[data-session-state]')
      ?.getAttribute('data-session-state'),
  ).toBe('closed');
  expect(
    screen.queryByRole('button', { name: 'Cancel connection' }),
  ).toBeNull();
  expect(
    view.container.querySelector('[data-workspace]')?.hasAttribute('hidden'),
  ).toBe(true);
});

test('显示菜单实际发送选项；缩放不重建画布，只读禁用输入与粘贴', async () => {
  const desktop = await readyDesktop();
  openTool('Display');
  fireEvent.click(screen.getByRole('button', { name: 'Best quality' }));
  const fps = screen.getByRole('slider', { name: 'Frame rate limit' });
  const beforeFps = worker.postMessage.mock.calls.length;
  fireEvent.change(fps, {
    target: { value: '15' },
  });
  expect(worker.postMessage.mock.calls).toHaveLength(beforeFps);
  fireEvent.pointerUp(fps);
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({
      type: 'view-options',
      options: expect.objectContaining({ fps: 15 }),
    }),
  );
  fireEvent.click(screen.getByRole('switch', { name: 'Remote cursor' }));
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({
      type: 'view-options',
      options: {
        quality: 'best',
        customQuality: 50,
        fps: 15,
        remoteCursor: false,
      },
    }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Original size' }));
  expect(desktop.style.width).toBe('800px');
  expect(desktop.style.maxWidth).toBe('none');
  fireEvent.click(screen.getByRole('button', { name: '150%' }));
  expect(desktop.style.width).toBe('1200px');
  fireEvent.click(screen.getByRole('button', { name: 'Fit window' }));
  expect(desktop.style.maxWidth).toBe('100%');
  expect(
    screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    ),
  ).toBe(desktop);
  openTool('Session');
  expect(
    (screen.getByRole('button', { name: 'Ctrl+Alt+Del' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  mode(true);
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'read-only', enabled: true }),
  );
  expect(desktop.tabIndex).toBe(-1);
  expect(
    (
      screen.getByRole('button', {
        name: 'Lock remote screen',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  const count = worker.postMessage.mock.calls.filter(
    ([m]) => m.type === 'paste',
  ).length;
  fireEvent.paste(desktop, {
    clipboardData: { items: [], getData: () => 'must-not-send' },
  });
  expect(
    worker.postMessage.mock.calls.filter(([m]) => m.type === 'paste'),
  ).toHaveLength(count);
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: false, clipboard: true, audio: true, file: true },
    generation: worker.generation,
  });
  mode(false);
  expect(desktop.tabIndex).toBe(-1);
  expect(
    (
      screen.getByRole('button', {
        name: 'Lock remote screen',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
});

test('双栏授权目录按需上传并直接接收，重名确认与收起不影响目录', async () => {
  const write = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const close = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const abort = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const getFile = jest
    .fn<() => Promise<File>>()
    .mockResolvedValue(new File(['local'], 'local.txt'));
  const localFile = { kind: 'file', name: 'local.txt', getFile };
  const received = {
    kind: 'file',
    name: 'remote.txt',
    createWritable: jest
      .fn<() => Promise<object>>()
      .mockResolvedValue({ write, close, abort }),
  };
  const root = {
    kind: 'directory',
    name: 'Chosen',
    async *entries() {
      yield ['local.txt', localFile];
    },
    queryPermission: async () => 'granted',
    getFileHandle: jest
      .fn<(name: string, options?: { create?: boolean }) => Promise<object>>()
      .mockResolvedValue(received),
  };
  Object.assign(window, {
    showDirectoryPicker: jest
      .fn<() => Promise<object>>()
      .mockResolvedValue(root),
  });
  try {
    await start();
    await openFileTool();
    const fileGeneration = Number(
      worker.postMessage.mock.calls.find(
        ([m]) => m.type === 'files-connect',
      )![0].fileGeneration,
    );
    worker.emit({
      type: 'files-state',
      state: 'connected',
      generation: worker.generation,
      fileGeneration,
    });
    const emit = (event: object) =>
      worker.emit({
        type: 'files-event',
        event,
        generation: worker.generation,
        fileGeneration,
      });
    emit({
      type: 'directory',
      path: 'C:/Files',
      entries: [
        {
          name: 'remote.txt',
          path: 'C:/Files/remote.txt',
          size: 1,
          directory: false,
        },
      ],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Choose folder' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'local.txt' })).toBeTruthy(),
    );
    expect(getFile).not.toHaveBeenCalled();
    expect(screen.queryByText('File upload and download')).toBeNull();
    expect(
      screen
        .getByRole('button', { name: 'Upload files' })
        .closest('[data-file-pane]')
        ?.getAttribute('data-file-pane'),
    ).toBe('remote');
    expect(
      screen.getByRole('button', { name: 'Save to this computer' }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'local.txt' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Send to remote folder' }),
    );
    await waitFor(() =>
      expect(worker.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          command: expect.objectContaining({
            type: 'upload',
            path: 'C:/Files',
          }),
        }),
      ),
    );
    expect(getFile).toHaveBeenCalledTimes(1);
    emit({
      type: 'progress',
      progress: {
        id: 1,
        name: 'local.txt',
        direction: 'upload',
        phase: 'done',
        total: 5,
        transferred: 5,
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'remote.txt' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Receive in local folder' }),
    );
    await waitFor(() =>
      expect(
        screen.getByText(/A local file with this name exists/),
      ).toBeTruthy(),
    );
    expect(received.createWritable).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Overwrite local file' }),
    );
    await waitFor(() =>
      expect(worker.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          command: {
            type: 'download',
            name: 'remote.txt',
            size: 1,
            path: 'C:/Files/remote.txt',
          },
        }),
      ),
    );
    emit({
      type: 'progress',
      progress: {
        id: 2,
        name: 'remote.txt',
        direction: 'download',
        phase: 'waiting',
        total: 1,
        transferred: 0,
      },
    });
    emit({ type: 'chunk', id: 2, sequence: 1, bytes: new Uint8Array([7]) });
    await waitFor(() =>
      expect(worker.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          command: { type: 'consumed', id: 2, sequence: 1, ok: true },
        }),
      ),
    );
    emit({ type: 'download-done', id: 2, sequence: 2 });
    await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
    expect(write).toHaveBeenCalledTimes(1);
    expect(abort).not.toHaveBeenCalled();
    const count = worker.postMessage.mock.calls.filter(
      ([m]) => m.type === 'files-connect',
    ).length;
    hideFiles();
    await openFileTool();
    expect(value('Path within the selected local folder')).toBe('/');
    expect(
      worker.postMessage.mock.calls.filter(([m]) => m.type === 'files-connect'),
    ).toHaveLength(count);
  } finally {
    Reflect.deleteProperty(window, 'showDirectoryPicker');
  }
});

test('密码输入与统一动作组分开；取消与主操作同组且空密码不能发送', async () => {
  const view = await start();
  worker.emit({
    type: 'state',
    state: 'authenticating',
    generation: worker.generation,
  });
  const password = screen.getByLabelText('Remote device password');
  const actions = view.container.querySelector('[data-stage-actions]');
  const connect = screen.getByRole('button', {
    name: 'Connect',
  }) as HTMLButtonElement;
  const cancel = screen.getByRole('button', { name: 'Cancel connection' });
  expect(actions?.contains(connect)).toBe(true);
  expect(actions?.contains(cancel)).toBe(true);
  expect(actions?.contains(password)).toBe(false);
  expect(connect.disabled).toBe(true);
  const count = worker.postMessage.mock.calls.length;
  fireEvent.click(connect);
  expect(worker.postMessage).toHaveBeenCalledTimes(count);
  fireEvent.keyDown(password, { key: 'Enter', code: 'Enter' });
  expect(worker.postMessage).toHaveBeenCalledTimes(count);
  fireEvent.change(password, { target: { value: 'test-password' } });
  expect(connect.disabled).toBe(false);
  fireEvent.keyDown(password, { key: 'Enter', code: 'Enter' });
  expect(worker.postMessage).toHaveBeenCalledTimes(count + 1);
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({ type: 'password', password: 'test-password' }),
  );
  expect((password as HTMLInputElement).value).toBe('');
  expect(connect.disabled).toBe(true);
  fireEvent.click(cancel);
  expect(screen.queryByLabelText('Remote device password')).toBeNull();
});

test('2FA 状态只要求验证码并发送 auth_2fa，不复用密码表单', async () => {
  await start();
  worker.emit({
    type: 'state',
    state: 'twoFactor',
    generation: worker.generation,
  });
  expect(screen.queryByLabelText('Remote device password')).toBeNull();
  expect(
    screen.queryByRole('checkbox', { name: 'Remember password' }),
  ).toBeNull();
  const code = screen.getByLabelText('Verification code');
  const verify = screen.getByRole('button', {
    name: 'Verify',
  }) as HTMLButtonElement;
  expect(verify.disabled).toBe(true);
  fireEvent.change(code, { target: { value: ' 123456 ' } });
  expect(verify.disabled).toBe(false);
  fireEvent.keyDown(code, { key: 'Enter', code: 'Enter' });
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({ type: '2fa', code: '123456' }),
  );
  expect((code as HTMLInputElement).value).toBe('');
  worker.emit({
    type: 'error',
    code: 'twoFactor',
    generation: worker.generation,
  });
  expect(
    screen.getAllByText(
      'The remote device rejected this verification code. Try again.',
    ).length,
  ).toBeGreaterThan(0);
});

test('文件表头固定在条目滚动区之外；上传保存位于远端栏且目标仍使用已加载目录', async () => {
  const view = await start();
  await openFileTool();
  const fileConnect = worker.postMessage.mock.calls.find(
    ([m]) => m.type === 'files-connect',
  )?.[0];
  if (!fileConnect) throw new Error('Missing file connection');
  const fileGeneration = fileConnect.fileGeneration;
  worker.emit({
    type: 'files-state',
    state: 'connected',
    generation: worker.generation,
    fileGeneration,
  });
  worker.emit({
    type: 'files-event',
    generation: worker.generation,
    fileGeneration,
    event: {
      type: 'directory',
      path: 'C:/Loaded',
      entries: [
        {
          name: 'report.txt',
          path: 'C:/Loaded/report.txt',
          size: 100,
          directory: false,
        },
      ],
    },
  });
  for (const pane of ['local', 'remote']) {
    const header = view.container.querySelector(`[data-file-header="${pane}"]`);
    const list = view.container.querySelector(`[data-file-list="${pane}"]`);
    expect(header?.parentElement).toBe(list?.parentElement);
    expect(list?.contains(header)).toBe(false);
  }
  expect(view.container.querySelector('[data-file-fallback]')).toBeNull();
  expect(
    screen
      .getByRole('button', { name: 'Upload files' })
      .closest('[data-file-pane]')
      ?.getAttribute('data-file-pane'),
  ).toBe('remote');
  fireEvent.change(screen.getByLabelText('Remote directory'), {
    target: { value: 'C:/Unloaded' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Upload files' }));
  fireEvent.change(screen.getByLabelText('Upload to this folder'), {
    target: { files: [new File(['x'], 'x.txt')] },
  });
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      command: expect.objectContaining({ type: 'upload', path: 'C:/Loaded' }),
    }),
  );
});

test('关闭剪贴板同步废弃读取中的PNG、远端重试和旧内容，恢复只接受新代次', async () => {
  const desktop = await readyDesktop();
  let finish!: (value: ArrayBuffer) => void;
  fireEvent.paste(desktop, {
    clipboardData: {
      items: [
        {
          kind: 'file',
          type: 'image/png',
          getAsFile: () => ({
            size: 2,
            arrayBuffer: () =>
              new Promise<ArrayBuffer>((resolve) => {
                finish = resolve;
              }),
          }),
        },
      ],
      getData: () => '',
    },
  });
  const oldEpoch = Number(
    worker.postMessage.mock.calls
      .filter(([m]) => m.type === 'clipboard-context')
      .at(-1)?.[0].clipboardGeneration,
  );
  openTool('Clipboard');
  fireEvent.click(screen.getByRole('switch', { name: 'Clipboard sync' }));
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'clipboard-context',
      enabled: false,
    }),
  );
  await act(async () => finish(new Uint8Array([1, 2]).buffer));
  expect(
    worker.postMessage.mock.calls.filter(([m]) => m.type === 'paste'),
  ).toHaveLength(0);
  worker.emit({
    type: 'clipboard',
    text: 'blocked',
    generation: worker.generation,
  });
  expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('switch', { name: 'Clipboard sync' }));
  worker.emit({
    type: 'clipboard',
    text: 'old',
    clipboardGeneration: oldEpoch,
    generation: worker.generation,
  });
  expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  worker.emit({
    type: 'clipboard',
    text: 'fresh',
    generation: worker.generation,
  });
  await waitFor(() =>
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('fresh'),
  );
  worker.emit({
    type: 'permissions',
    permissions: { keyboard: true, clipboard: false, audio: true, file: true },
    generation: worker.generation,
  });
  expect(
    (
      screen.getByRole('switch', {
        name: 'Clipboard sync',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
});

test('键鼠映射切换先按原身份释放软修饰键，新按键映射且只读禁用设置', async () => {
  await readyDesktop();
  openTool('Keyboard');
  fireEvent.click(screen.getByRole('switch', { name: 'Swap Ctrl/Command' }));
  openKeyboard();
  fireEvent.click(screen.getByRole('button', { name: 'Send Left Ctrl key' }));
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'input',
      input: {
        keyEvent: {
          controlKey: hbb.ControlKey.Meta,
          down: true,
          mode: hbb.KeyboardMode.Legacy,
          modifiers: undefined,
        },
      },
    }),
  );
  openTool('Keyboard');
  fireEvent.click(screen.getByRole('switch', { name: 'Swap Ctrl/Command' }));
  const keys = worker.postMessage.mock.calls.filter(
    ([m]) => m.type === 'input',
  );
  expect(keys.at(-1)?.[0].input).toEqual({
    keyEvent: {
      controlKey: hbb.ControlKey.Meta,
      down: false,
      mode: hbb.KeyboardMode.Legacy,
      modifiers: undefined,
    },
  });
  openKeyboard();
  fireEvent.click(screen.getByRole('button', { name: 'Send Left Ctrl key' }));
  expect(worker.postMessage.mock.calls.at(-1)?.[0].input).toEqual({
    keyEvent: {
      controlKey: hbb.ControlKey.Control,
      down: true,
      mode: hbb.KeyboardMode.Legacy,
      modifiers: undefined,
    },
  });
  mode(true);
  openTool('Keyboard');
  expect(
    (
      screen.getByRole('switch', {
        name: 'Reverse mouse wheel',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
});

test('顶部常驻延迟与帧率在可见且连接时按秒请求，关闭质量监测浮窗不中断顶部指标，断开停止轮询', async () => {
  jest.useFakeTimers();
  try {
    await readyDesktop();
    worker.emit({
      type: 'transport-selected',
      generation: worker.generation,
      transport: 'relay',
    });
    const request = () =>
      worker.postMessage.mock.calls
        .filter(([m]) => m.type === 'metrics')
        .at(-1)?.[0].request;
    const metrics = () =>
      worker.emit({
        type: 'metrics',
        generation: worker.generation,
        request: request(),
        displayGeneration: 0,
        decoded: 900,
        videoBytes: 1000,
        delay: 42,
      });
    metrics();
    expect(
      screen.queryByRole('complementary', { name: 'Quality monitor' }),
    ).toBeNull();
    expect(screen.getByText(/42ms/)).toBeDefined();

    openTool('Display');
    fireEvent.click(screen.getByRole('button', { name: 'Quality monitor' }));
    expect(
      screen.getByRole('complementary', { name: 'Quality monitor' }),
    ).toBeDefined();
    expect(screen.getByText('42 ms')).toBeDefined();
    act(() => jest.advanceTimersByTime(1000));
    worker.emit({
      type: 'frame',
      generation: worker.generation,
      displayGeneration: 0,
      frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    });
    worker.emit({
      type: 'metrics',
      generation: worker.generation,
      request: request(),
      displayGeneration: 0,
      decoded: 9900,
      videoBytes: 126000,
      delay: 42,
    });
    expect(screen.getByText('1.0 FPS')).toBeDefined();
    expect(screen.getByText('1.00 Mbps')).toBeDefined();
    expect(screen.getByText(/42ms · 1fps/)).toBeDefined();
    const count = worker.postMessage.mock.calls.filter(
      ([m]) => m.type === 'metrics',
    ).length;
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    fireEvent(document, new Event('visibilitychange'));
    act(() => jest.advanceTimersByTime(3000));
    expect(
      worker.postMessage.mock.calls.filter(([m]) => m.type === 'metrics'),
    ).toHaveLength(count);
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    fireEvent(document, new Event('visibilitychange'));
    metrics();
    expect(screen.queryByText('1.0 FPS')).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Close quality monitor' }),
    );
    expect(
      screen.queryByRole('complementary', { name: 'Quality monitor' }),
    ).toBeNull();
    expect(screen.getByText(/42ms/)).toBeDefined();
    const closed = worker.postMessage.mock.calls.filter(
      ([m]) => m.type === 'metrics',
    ).length;
    act(() => jest.advanceTimersByTime(2000));
    expect(
      worker.postMessage.mock.calls.filter(([m]) => m.type === 'metrics')
        .length,
    ).toBeGreaterThan(closed);
    fireEvent.click(screen.getByRole('button', { name: 'Show session menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    const afterDisconnect = worker.postMessage.mock.calls.filter(
      ([m]) => m.type === 'metrics',
    ).length;
    act(() => jest.advanceTimersByTime(3000));
    expect(
      worker.postMessage.mock.calls.filter(([m]) => m.type === 'metrics'),
    ).toHaveLength(afterDisconnect);
  } finally {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    cleanup();
    jest.useRealTimers();
  }
});

test('配置清理Worker时同时停止质量轮询，不留下空计时器', async () => {
  jest.useFakeTimers();
  try {
    const view = await start();
    openTool('Display');
    fireEvent.click(screen.getByRole('button', { name: 'Quality monitor' }));
    expect(jest.getTimerCount()).toBeGreaterThan(0);
    mockConfiguration = { enabled: false };
    view.rerender(React.createElement(WebClientPage));
    act(() => jest.advanceTimersByTime(3000));
    expect(
      screen.queryByRole('complementary', { name: 'Quality monitor' }),
    ).toBeNull();
    expect(jest.getTimerCount()).toBe(0);
  } finally {
    cleanup();
    jest.useRealTimers();
  }
});

test('聊天纯文本、未读和浮窗关闭保留消息，断开清理历史', async () => {
  await readyDesktop();
  worker.emit({
    type: 'chat',
    text: '<script>hello</script>',
    incoming: true,
    generation: worker.generation,
  });
  const open = screen.getByRole('button', { name: 'Chat' });
  expect(open.textContent).toContain('1');
  fireEvent.click(open);
  expect(screen.getByText('<script>hello</script>')).toBeTruthy();
  expect(document.querySelector('[data-chat-dialog] script')).toBeNull();
  fireEvent.change(screen.getByLabelText('Message'), {
    target: { value: '网页消息' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  const command = worker.postMessage.mock.calls
    .map(([m]) => m as Record<string, unknown>)
    .find((m) => m.type === 'chat');
  expect(command).toMatchObject({ text: '网页消息' });
  worker.emit({
    type: 'chat',
    text: '网页消息',
    incoming: false,
    ok: true,
    request: command?.request,
    generation: worker.generation,
  });
  expect(screen.getByText('网页消息')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog', { name: 'Chat' })).toBeNull();
  fireEvent.click(open);
  expect(screen.getByText('网页消息')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
  expect(screen.queryByText('网页消息')).toBeNull();
});

test('显示编码按双方能力提供，监测使用真实收到格式而非偏好', async () => {
  await readyDesktop();
  worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    videoCapabilities: {
      vp9: true,
      vp8: true,
      av1: false,
      vp9_444: true,
      av1_444: false,
    },
    generation: 0,
  });
  worker.emit({
    type: 'encoding',
    encoding: { vp8: true, av1: true, i444: { vp9: true } },
    generation: worker.generation,
  });
  worker.emit({
    type: 'video-format',
    format: { codec: 'vp8', chroma: '4:2:0' },
    displayGeneration: 0,
    generation: worker.generation,
  });
  openTool('Display');
  fireEvent.click(
    screen.getByText('Codec and true color', { selector: 'summary' }),
  );
  const selector = screen.getByLabelText('Codec');
  expect(
    (selector.querySelector('option[value="av1"]') as HTMLOptionElement)
      .disabled,
  ).toBe(true);
  fireEvent.change(selector, { target: { value: 'vp9' } });
  fireEvent.click(screen.getByRole('switch', { name: 'True color 4:4:4' }));
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'codec', prefer: 'vp9', trueColor: true }),
  );
  expect(screen.getByText(/VP8 4:2:0/)).toBeTruthy();
});

test('记住密码默认未勾选，账号范围随连接发Worker，主动勾选与清除各发真实命令', async () => {
  mockAccount = 'fixture-account';
  await start();
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'connect', account: 'fixture-account' }),
  );
  worker.emit({
    type: 'state',
    state: 'authenticating',
    generation: worker.generation,
  });
  const checkbox = screen.getByRole('checkbox', {
    name: 'Remember password',
  }) as HTMLInputElement;
  expect(checkbox.checked).toBe(false);
  expect(checkbox.disabled).toBe(false);
  fireEvent.click(checkbox);
  fireEvent.change(screen.getByLabelText('Remote device password'), {
    target: { value: 'fixture secret' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({
      type: 'password',
      remember: true,
      password: 'fixture secret',
    }),
  );
  worker.emit({
    type: 'state',
    state: 'connected',
    generation: worker.generation,
  });
  worker.emit({
    type: 'credential-status',
    status: 'saved',
    generation: worker.generation,
  });
  openTool('Session');
  expect(
    screen.getByText('Device password saved in this browser'),
  ).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Forget password' }));
  expect(
    worker.postMessage.mock.calls.filter(([m]) => m.type === 'forget-password'),
  ).toHaveLength(1);
  worker.emit({
    type: 'credential-status',
    status: 'forgotten',
    generation: worker.generation,
  });
  expect(screen.getByText('Saved password cleared.')).toBeDefined();
});

test('entry WebRTC toggle appears only when admin enables it, omits iceServers when off, and persists preference', async () => {
  window.localStorage.clear();
  try {
    mockConfiguration = { ...profile, webrtcEnabled: false };
    render(React.createElement(WebClientPage));
    await waitFor(() => expect(worker.onmessage).toBeDefined());
    expect(
      screen.queryByRole('switch', { name: 'Prefer WebRTC P2P direct' }),
    ).toBeNull();
    cleanup();

    mockConfiguration = { ...profile, webrtcEnabled: true };
    render(React.createElement(WebClientPage));
    await waitFor(() => expect(worker.onmessage).toBeDefined());
    worker.emit({
      type: 'ready',
      secureContext: true,
      videoDecoder: true,
      generation: 0,
    });
    const toggle = screen.getByRole('switch', {
      name: 'Prefer WebRTC P2P direct',
    });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(window.localStorage.getItem('rustdesk.webClient.preferWebRtc')).toBe(
      '0',
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    });
    const connectCmd = worker.postMessage.mock.calls
      .map(([m]) => m as Record<string, unknown>)
      .find((m) => m.type === 'connect');
    expect(connectCmd?.profile).toBeDefined();
    expect(
      (connectCmd?.profile as Record<string, unknown> | undefined)?.iceServers,
    ).toBeUndefined();
    expect(screen.getByText('Connecting via encrypted relay…')).toBeTruthy();
  } finally {
    window.localStorage.clear();
  }
});

test('HUD displays equal-citizen transport badge when connected and toggles Quality Monitor on click', async () => {
  window.localStorage.clear();
  try {
    mockConfiguration = { ...profile, webrtcEnabled: true };
    await readyDesktop();
    worker.emit({
      type: 'transport-selected',
      transport: 'relay',
      fallbackReason: 'timeout',
      generation: worker.generation,
    });
    const badge = screen.getByRole('button', {
      name: 'Connection: Relay',
    });
    expect(badge.getAttribute('data-transport')).toBe('relay');
    expect(badge.getAttribute('aria-pressed')).toBe('false');
    expect(
      screen.queryByRole('complementary', { name: 'Quality monitor' }),
    ).toBeNull();

    fireEvent.click(badge);
    expect(badge.getAttribute('aria-pressed')).toBe('true');
    const monitor = screen.getByRole('complementary', {
      name: 'Quality monitor',
    });
    expect(monitor.textContent).toContain('Encrypted relay');
    fireEvent.click(badge);
    expect(
      screen.queryByRole('complementary', { name: 'Quality monitor' }),
    ).toBeNull();
  } finally {
    window.localStorage.clear();
  }
});

test('亮色/暗色主题同步至远控工作区，支持顶部与左右垂直停靠切换', async () => {
  mockNavTheme = 'realDark';
  await readyDesktop();
  const workbench = screen.getByLabelText('Web Client');
  expect(workbench.getAttribute('data-wc-theme')).toBe('dark');

  openTool('Session');
  const toolbar = document.querySelector(
    '[data-session-toolbar]',
  ) as HTMLElement;
  expect(toolbar.getAttribute('data-dock-edge')).toBe('top');
  fireEvent.click(screen.getByRole('button', { name: 'Left' }));
  expect(toolbar.getAttribute('data-dock-edge')).toBe('left');
  fireEvent.click(screen.getByRole('button', { name: 'Right' }));
  expect(toolbar.getAttribute('data-dock-edge')).toBe('right');
});

test('原生协议控制：隐私模式与屏蔽输入回执同步、断开锁屏、二次确认重启、宏绕过键位交换及剪贴板工作台', async () => {
  await readyDesktop();
  worker.emit({
    type: 'peer',
    peer: {
      version: '1.4.9',
      hostname: 'WIN-LAB',
      platform: 'Windows',
      sasEnabled: true,
      features: { privacyMode: true },
      currentDisplay: 0,
      displays: [{ x: 0, y: 0, width: 800, height: 600 }],
    },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });

  openTool('Session');
  const privacySwitch = screen.getByRole('switch', { name: 'Privacy mode' });
  fireEvent.click(privacySwitch);
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'privacy-mode', enabled: true }),
  );
  // Privacy mode stays unchecked until confirmed by worker receipt
  expect(privacySwitch.getAttribute('aria-checked')).toBe('false');
  worker.emit({
    type: 'privacy-mode-state',
    status: 'on',
    generation: worker.generation,
  });
  expect(privacySwitch.getAttribute('aria-checked')).toBe('true');

  // Peer exits privacy mode -> switch resets and notice appears
  worker.emit({
    type: 'privacy-mode-state',
    status: 'off-by-peer',
    details: 'local keyboard',
    generation: worker.generation,
  });
  expect(privacySwitch.getAttribute('aria-checked')).toBe('false');
  expect(
    screen.getAllByText(
      /The remote user exited privacy mode\. \(local keyboard\)/,
    ).length,
  ).toBeGreaterThan(0);

  // Block remote input updates on requested and reverts with notice on failure
  const blockSwitch = screen.getByRole('switch', {
    name: 'Block remote input',
  });
  fireEvent.click(blockSwitch);
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'block-input', enabled: true }),
  );
  worker.emit({
    type: 'block-input-state',
    status: 'requested',
    requested: true,
    generation: worker.generation,
  });
  expect(blockSwitch.getAttribute('aria-checked')).toBe('true');
  worker.emit({
    type: 'block-input-state',
    status: 'on-failed',
    details: 'driver busy',
    generation: worker.generation,
  });
  expect(blockSwitch.getAttribute('aria-checked')).toBe('false');
  expect(
    screen.getAllByText(/Failed to block remote input\. \(driver busy\)/)
      .length,
  ).toBeGreaterThan(0);

  fireEvent.click(screen.getByRole('switch', { name: 'Lock on disconnect' }));
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'lock-after-session-end',
      enabled: true,
    }),
  );

  // Quick macro sends raw-input bypassing swapControlCommand mapping
  openTool('Keyboard');
  fireEvent.click(screen.getByRole('switch', { name: 'Swap Ctrl/Command' }));
  fireEvent.click(screen.getByRole('button', { name: /Task Manager/ }));
  expect(worker.postMessage).toHaveBeenLastCalledWith(
    expect.objectContaining({
      type: 'raw-input',
      input: {
        keyEvent: expect.objectContaining({
          controlKey: hbb.ControlKey.Escape,
          press: true,
          modifiers: [hbb.ControlKey.Control, hbb.ControlKey.Shift],
        }),
      },
    }),
  );

  // Restart requires 2-step confirmation + 3-second continuous hold
  openTool('Session');
  jest.useFakeTimers();
  try {
    fireEvent.click(screen.getByRole('button', { name: 'Restart device' }));
    expect(
      worker.postMessage.mock.calls.some(([m]) => m.type === 'restart-remote'),
    ).toBe(false);
    fireEvent.click(
      screen.getByRole('button', { name: 'Continue to restart' }),
    );
    const holdBtn = screen.getByRole('button', {
      name: 'Hold 3 seconds to restart',
    });
    fireEvent.pointerDown(holdBtn, { button: 0, pointerType: 'mouse' });
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    fireEvent.pointerUp(holdBtn);
    expect(
      worker.postMessage.mock.calls.some(([m]) => m.type === 'restart-remote'),
    ).toBe(false);
    fireEvent.pointerDown(holdBtn, { button: 0, pointerType: 'mouse' });
    act(() => {
      jest.advanceTimersByTime(3050);
    });
    expect(worker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'restart-remote' }),
    );
  } finally {
    jest.useRealTimers();
  }

  // Clipboard Workbench push
  openTool('Clipboard');
  fireEvent.change(screen.getByLabelText('Send text to remote'), {
    target: { value: 'hello remote' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Copy to remote' }));
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'clipboard-push', text: 'hello remote' }),
  );
});

test('多标签并发远控会话：可同时连接两台设备并在标签间无缝切换与独立关闭', async () => {
  await readyDesktop();
  const firstWorker = worker;

  const secondWorker = new TestWorker();
  mockCreateWorker.mockResolvedValueOnce(secondWorker as unknown as Worker);
  mockAuthorize.mockResolvedValueOnce({
    ...mockGrant(),
    sessionGuid: 'desktop-grant-2',
  });

  openTool('New session');
  const idInput = screen.getByLabelText('Remote ID');
  fireEvent.change(idInput, { target: { value: '987654321' } });
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));

  await waitFor(() => expect(secondWorker.onmessage).toBeDefined());
  secondWorker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(secondWorker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', id: '987654321' }),
    ),
  );
  secondWorker.emit({
    type: 'state',
    state: 'connected',
    generation: secondWorker.generation,
  });

  const tablist = screen.getByRole('tablist', { name: 'Remote sessions' });
  expect(tablist.textContent).toContain('123456789');
  expect(tablist.textContent).toContain('987654321');

  expect(
    firstWorker.postMessage.mock.calls.some(([m]) => m.type === 'disconnect'),
  ).toBe(false);

  fireEvent.click(screen.getByRole('tab', { name: /123456789/ }));
  fireEvent.click(
    screen.getByRole('button', { name: 'Close session 987654321' }),
  );
  await waitFor(() => expect(secondWorker.terminate).toHaveBeenCalledTimes(1));
  expect(
    firstWorker.postMessage.mock.calls.some(([m]) => m.type === 'disconnect'),
  ).toBe(false);
});

test('回归守护：账号切换清理多标签、主会话失败保留重连恢复、切标签中断后台重启按住计时', async () => {
  mockConfiguration = {
    ...profile,
    webrtcEnabled: true,
    iceServers: [{ urls: 'stun:stun.example.com:3478' }],
  };
  const view = await start();
  const firstWorker = worker;

  // 1. Primary failure stays on ConnectionStage with Retry via relay & Back to devices
  firstWorker.emit({
    type: 'error',
    code: 'transport',
    generation: firstWorker.generation,
  });
  firstWorker.emit({
    type: 'state',
    state: 'failed',
    generation: firstWorker.generation,
  });
  expect(screen.getByRole('button', { name: 'Retry via relay' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Back to devices' })).toBeTruthy();

  // Back to devices clears stale error and returns to Lobby with Ready status
  fireEvent.click(screen.getByRole('button', { name: 'Back to devices' }));
  expect(
    document.querySelector('[data-device-selection]')?.hasAttribute('hidden'),
  ).toBe(false);

  // 2. Reconnect primary + open tab 2, verify switching tabs cancels restart hold
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  firstWorker.emit({
    type: 'state',
    state: 'connected',
    generation: firstWorker.generation,
  });
  firstWorker.emit({
    type: 'peer',
    peer: {
      version: '1.4.9',
      hostname: 'HOST-1',
      platform: 'Windows',
      currentDisplay: 0,
      displays: [{ x: 0, y: 0, width: 800, height: 600 }],
    },
    generation: firstWorker.generation,
  });
  firstWorker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: firstWorker.generation,
  });

  const secondWorker = new TestWorker();
  mockCreateWorker.mockResolvedValueOnce(secondWorker as unknown as Worker);
  mockAuthorize.mockResolvedValueOnce({
    ...mockGrant(),
    sessionGuid: 'desktop-grant-2',
  });
  openTool('New session');
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '987654321' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  await waitFor(() => expect(secondWorker.onmessage).toBeDefined());
  secondWorker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(secondWorker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', id: '987654321' }),
    ),
  );
  secondWorker.emit({
    type: 'state',
    state: 'connected',
    generation: secondWorker.generation,
  });

  // Switch to tab 1, start holding restart, then Ctrl+Alt+2 switches away before 3s
  fireEvent.click(screen.getByRole('tab', { name: /HOST-1/ }));
  openTool('Session');
  jest.useFakeTimers();
  try {
    fireEvent.click(screen.getByRole('button', { name: 'Restart device' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Continue to restart' }),
    );
    const holdBtn = screen.getByRole('button', {
      name: 'Hold 3 seconds to restart',
    });
    fireEvent.keyDown(holdBtn, { key: 'Enter' });
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    fireEvent.keyDown(window, { key: '2', ctrlKey: true, altKey: true });
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(
      firstWorker.postMessage.mock.calls.some(
        ([m]) => m.type === 'restart-remote',
      ),
    ).toBe(false);
  } finally {
    jest.useRealTimers();
  }

  // 3. Switching account tears down all extra tabs cleanly
  const nextPrimaryWorker = new TestWorker();
  mockCreateWorker.mockResolvedValueOnce(
    nextPrimaryWorker as unknown as Worker,
  );
  mockAccount = 'another-account';
  view.rerender(React.createElement(WebClientPage));
  await waitFor(() => expect(secondWorker.terminate).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole('tablist', { name: 'Remote sessions' })).toBeNull();
});

test('进入全屏自动开启 Keyboard Lock；打开键鼠暂停或被拒绝后失焦重聚不循环重试', async () => {
  const originalKeyboard = Object.getOwnPropertyDescriptor(
    navigator,
    'keyboard',
  );
  const originalFullscreen = Object.getOwnPropertyDescriptor(
    document,
    'fullscreenElement',
  );
  const keyboard = {
    lock: jest
      .fn<() => Promise<void>>()
      .mockResolvedValueOnce()
      .mockRejectedValueOnce(new Error('denied')),
    unlock: jest.fn(),
  };
  Object.defineProperty(navigator, 'keyboard', {
    configurable: true,
    value: keyboard,
  });
  jest.spyOn(document, 'hasFocus').mockReturnValue(true);
  try {
    const desktop = await readyDesktop();
    const surface = screen.getByLabelText('Web Client');
    surface.requestFullscreen = jest
      .fn<() => Promise<void>>()
      .mockImplementation(async () => {
        Object.defineProperty(document, 'fullscreenElement', {
          configurable: true,
          value: surface,
        });
        document.dispatchEvent(new Event('fullscreenchange'));
      });
    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));
    await waitFor(() => expect(keyboard.lock).toHaveBeenCalledTimes(1));
    expect(document.activeElement).toBe(desktop);

    // Opening Keyboard panel pauses capture; returning focus does not auto re-lock
    openTool('Keyboard');
    fireEvent.click(screen.getByRole('button', { name: 'Show session menu' }));
    act(() => desktop.focus());
    await act(async () => {
      await Promise.resolve();
    });
    expect(keyboard.lock).toHaveBeenCalledTimes(1);

    // Exit & re-enter fullscreen when keyboard.lock rejects -> blur/focus must NOT retry loop
    act(() => {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: null,
      });
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    fireEvent.click(screen.getByRole('button', { name: 'Show session menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));
    await waitFor(() => expect(keyboard.lock).toHaveBeenCalledTimes(2));
    fireEvent.blur(desktop);
    act(() => desktop.focus());
    await act(async () => {
      await Promise.resolve();
    });
    expect(keyboard.lock).toHaveBeenCalledTimes(2);
  } finally {
    if (originalKeyboard)
      Object.defineProperty(navigator, 'keyboard', originalKeyboard);
    else Reflect.deleteProperty(navigator, 'keyboard');
    if (originalFullscreen)
      Object.defineProperty(document, 'fullscreenElement', originalFullscreen);
    else Reflect.deleteProperty(document, 'fullscreenElement');
  }
});

test('远端显示切换缓冲、Windows 多会话切换 closed 自动重连保留界面并支持取消', async () => {
  await readyDesktop();
  // 1. Mid-session display transition overlay and seamless recovery
  worker.emit({
    type: 'display-transition',
    active: true,
    generation: worker.generation,
  });
  expect(screen.getByText('Remote desktop is switching')).toBeTruthy();
  worker.emit({
    type: 'peer',
    peer: {
      platform: 'Windows',
      displays: [{ width: 1280, height: 720 }],
      currentDisplay: 0,
    },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 1280, displayHeight: 720, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });
  expect(screen.queryByText('Remote desktop is switching')).toBeNull();

  // 2. Multi-Windows session prompt -> selecting another SID + closed keeps ConnectionStage visible with header & Cancel button
  worker.emit({
    type: 'windows-sessions',
    info: {
      currentSid: 1,
      sessions: [
        { sid: 1, name: 'Console' },
        { sid: 2, name: 'RDP-Tcp#1' },
      ],
    },
    generation: worker.generation,
  });
  expect(screen.getByText('Select Windows session')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /RDP-Tcp#1/ }));
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'select-windows-session', sid: 2 }),
  );
  worker.emit({
    type: 'windows-session-switching',
    sid: 2,
    generation: worker.generation,
  });

  jest.useFakeTimers();
  try {
    worker.emit({
      type: 'state',
      state: 'closed',
      generation: worker.generation,
    });
    expect(screen.getByText('Reconnecting (1/3)')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Cancel reconnect' }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel reconnect' }));
    expect(screen.queryByText('Reconnecting (1/3)')).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

test('面板粘滞修饰键点亮后在角落提示且可一键清除，开启 Swap Ctrl/Command 时仍保持远端 Win 语义', async () => {
  const actual = jest.requireActual<
    typeof import('@/features/web-client/input/input')
  >('@/features/web-client/input/input');
  const { mapInput } = jest.requireActual<
    typeof import('@/features/web-client/input/mapping')
  >('@/features/web-client/input/mapping');
  const desktop = (await readyDesktop()) as HTMLCanvasElement;
  openTool('Keyboard');
  fireEvent.click(screen.getByRole('switch', { name: 'Swap Ctrl/Command' }));
  const winBtn = document.querySelector(
    '[data-sticky-modifier="Meta"]',
  ) as HTMLButtonElement;
  expect(winBtn).toBeTruthy();
  fireEvent.click(winBtn);
  expect(winBtn.getAttribute('aria-pressed')).toBe('true');
  const focusDesktopBtn = screen.getByRole('button', { name: 'Focus desktop' });
  fireEvent.click(focusDesktopBtn);
  expect(document.activeElement).toBe(desktop);
  const stickyToast = document.querySelector('[data-sticky-modifiers-toast]');
  expect(stickyToast?.textContent).toContain('Win + …');

  // Verify pre-inverted sticky Meta passes through swapControlCommand as canonical remote Meta (Win)
  const sent: InputMessage[] = [];
  const stickySource = mockLastStickyModifiers as ConstructorParameters<
    typeof actual.RemoteInput
  >[5];
  expect(stickySource).toBeTruthy();
  const realInput = new actual.RemoteInput(
    desktop,
    { x: 0, y: 0, width: 800, height: 600 },
    (msg) =>
      sent.push(
        mapInput(msg, {
          reverseWheel: false,
          swapButtons: false,
          swapControlCommand: true,
        }),
      ),
    undefined,
    'MacIntel',
    stickySource,
  );
  try {
    desktop.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'KeyE', key: 'e' }),
    );
    expect(sent.map((m) => m.keyEvent)).toMatchObject([
      { controlKey: hbb.ControlKey.Meta, down: true },
      { chr: 'e'.codePointAt(0), down: true, modifiers: [hbb.ControlKey.Meta] },
    ]);
  } finally {
    realInput.dispose();
  }
  await waitFor(() =>
    expect(document.querySelector('[data-sticky-modifiers-toast]')).toBeNull(),
  );
});

test('Windows 会话切换重连后按目标 SID 自动确认；SID 不匹配时保留选择器并告警', async () => {
  const sessions = [
    { sid: 1, name: 'Console' },
    { sid: 2, name: 'RDP-Tcp#1' },
  ];
  await readyDesktop();
  worker.emit({
    type: 'windows-sessions',
    info: { currentSid: 1, sessions },
    generation: worker.generation,
  });
  fireEvent.click(screen.getByRole('button', { name: /RDP-Tcp#1/ }));
  worker.emit({
    type: 'windows-session-switching',
    sid: 2,
    generation: worker.generation,
  });
  worker.emit({
    type: 'state',
    state: 'closed',
    generation: worker.generation,
  });
  expect(screen.getByText('Reconnecting (1/3)')).toBeTruthy();

  worker.postMessage.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Reconnect now' }));
  await waitFor(() =>
    expect(worker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect' }),
    ),
  );
  worker.emit({
    type: 'state',
    state: 'connected',
    generation: worker.generation,
  });
  worker.emit({
    type: 'windows-sessions',
    info: { currentSid: 2, sessions },
    generation: worker.generation,
  });
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'select-windows-session',
      sid: 2,
      generation: worker.generation,
    }),
  );
  expect(screen.queryByText('Select Windows session')).toBeNull();
  worker.emit({
    type: 'peer',
    peer: {
      platform: 'Windows',
      displays: [{ width: 800, height: 600 }],
      currentDisplay: 0,
    },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });

  // Trigger a second switch where the peer remains on SID 1 after reconnect
  worker.emit({
    type: 'windows-sessions',
    info: { currentSid: 1, sessions },
    generation: worker.generation,
  });
  fireEvent.click(screen.getByRole('button', { name: /RDP-Tcp#1/ }));
  worker.emit({
    type: 'windows-session-switching',
    sid: 2,
    generation: worker.generation,
  });
  worker.emit({
    type: 'state',
    state: 'closed',
    generation: worker.generation,
  });
  worker.postMessage.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Reconnect now' }));
  await waitFor(() =>
    expect(worker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect' }),
    ),
  );
  worker.emit({
    type: 'state',
    state: 'connected',
    generation: worker.generation,
  });
  worker.emit({
    type: 'windows-sessions',
    info: { currentSid: 1, sessions },
    generation: worker.generation,
  });
  expect(worker.postMessage).not.toHaveBeenCalledWith(
    expect.objectContaining({ type: 'select-windows-session' }),
  );
  expect(screen.getByText('Select Windows session')).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toContain('SID 2');
  expect(screen.getByRole('alert').textContent).toContain('SID 1');
});

test('自动重连保留仅查看状态，且首帧前反复掉线不重置重试次数直至达到上限', async () => {
  await readyDesktop();
  mode(true);
  expect(
    screen
      .getByRole('button', { name: 'View only' })
      .getAttribute('aria-pressed'),
  ).toBe('true');

  // Drop 1 -> Reconnecting (1/3)
  worker.emit({
    type: 'state',
    state: 'failed',
    generation: worker.generation,
  });
  worker.emit({
    type: 'error',
    code: 'transport',
    generation: worker.generation,
  });
  expect(screen.getByText('Reconnecting (1/3)')).toBeTruthy();

  // Attempt 1 & Attempt 2 receive connected + non-empty peer, but drop before any frame
  for (const expectedNext of ['Reconnecting (2/3)', 'Reconnecting (3/3)']) {
    worker.postMessage.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Reconnect now' }));
    await waitFor(() =>
      expect(worker.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'connect', readOnly: true }),
      ),
    );
    worker.emit({
      type: 'state',
      state: 'connected',
      generation: worker.generation,
    });
    worker.emit({
      type: 'peer',
      peer: {
        platform: 'Windows',
        displays: [{ width: 800, height: 600 }],
        currentDisplay: 0,
      },
      generation: worker.generation,
    });
    worker.emit({
      type: 'state',
      state: 'failed',
      generation: worker.generation,
    });
    worker.emit({
      type: 'error',
      code: 'transport',
      generation: worker.generation,
    });
    expect(screen.getByText(expectedNext)).toBeTruthy();
  }

  // Attempt 3 drops before frame -> exhausted, no longer reconnecting
  worker.postMessage.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Reconnect now' }));
  await waitFor(() =>
    expect(worker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', readOnly: true }),
    ),
  );
  worker.emit({
    type: 'state',
    state: 'connected',
    generation: worker.generation,
  });
  worker.emit({
    type: 'peer',
    peer: {
      platform: 'Windows',
      displays: [{ width: 800, height: 600 }],
      currentDisplay: 0,
    },
    generation: worker.generation,
  });
  // Verify View only stayed active on the recovered connected pane
  openTool('Session');
  expect(
    screen
      .getByRole('button', { name: 'View only' })
      .getAttribute('aria-pressed'),
  ).toBe('true');
  worker.emit({
    type: 'state',
    state: 'failed',
    generation: worker.generation,
  });
  worker.emit({
    type: 'error',
    code: 'transport',
    generation: worker.generation,
  });
  expect(screen.queryByText(/Reconnecting \(/)).toBeNull();
});

test('重连倒计时期间返回大厅重新打开同一设备会聚焦原标签，不会创建第二个 Worker', async () => {
  await readyDesktop();
  const initialConnect = worker.postMessage.mock.calls
    .map((args) => args[0])
    .find((cmd) => cmd?.type === 'connect');
  expect(initialConnect?.id).toBeTruthy();
  if (!initialConnect?.id) throw new Error('Expected connect command');
  const createdBefore = mockCreateWorker.mock.calls.length;

  worker.emit({
    type: 'state',
    state: 'failed',
    generation: worker.generation,
  });
  worker.emit({
    type: 'error',
    code: 'transport',
    generation: worker.generation,
  });
  expect(screen.getByText('Reconnecting (1/3)')).toBeTruthy();

  openTool('New session');
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: initialConnect.id },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));

  expect(mockCreateWorker).toHaveBeenCalledTimes(createdBefore);
  expect(screen.getByText('Reconnecting (1/3)')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel reconnect' }));
});

test('Windows 会话切换忽略旧桌面残帧、固定 15 秒首帧超时且不重复计次，遇到 unsupported 时取消重连', async () => {
  const sessions = [
    { sid: 1, name: 'Console' },
    { sid: 2, name: 'RDP-Tcp#1' },
  ];
  await readyDesktop();
  worker.emit({
    type: 'windows-sessions',
    info: { currentSid: 1, sessions },
    generation: worker.generation,
  });
  fireEvent.click(screen.getByRole('button', { name: /RDP-Tcp#1/ }));

  jest.useFakeTimers();
  try {
    worker.emit({
      type: 'windows-session-switching',
      sid: 2,
      generation: worker.generation,
    });
    // Old-desktop queued frame on the outgoing generation must NOT clear target SID or deadline
    worker.emit({
      type: 'frame',
      frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
      displayGeneration: 0,
      generation: worker.generation,
    });
    // Repeated peer geometry at 10s must NOT reset the 15s deadline
    act(() => {
      jest.advanceTimersByTime(10_000);
    });
    worker.emit({
      type: 'peer',
      peer: {
        platform: 'Windows',
        displays: [{ width: 1024, height: 768 }],
        currentDisplay: 0,
      },
      generation: worker.generation,
    });
    act(() => {
      jest.advanceTimersByTime(5_000);
    });
    expect(screen.getByText('Reconnecting (1/3)')).toBeTruthy();

    // Synthetic closed acknowledgment adopting the timeout disconnect generation must NOT double-count
    worker.emit({
      type: 'state',
      state: 'closed',
      generation: worker.generation,
    });
    expect(screen.getByText('Reconnecting (1/3)')).toBeTruthy();

    // Advance to reconnect attempt 1 and emit closed + non-recoverable error: unsupported -> cancels retry
    worker.postMessage.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Reconnect now' }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(worker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect' }),
    );
    worker.emit({
      type: 'state',
      state: 'connected',
      generation: worker.generation,
    });
    worker.emit({
      type: 'state',
      state: 'closed',
      generation: worker.generation,
    });
    expect(screen.getByText('Reconnecting (2/3)')).toBeTruthy();
    worker.emit({
      type: 'error',
      code: 'unsupported',
      generation: worker.generation,
    });
    expect(screen.queryByText(/Reconnecting \(/)).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

test('桌面会话工具栏按权限展示悬浮摄像头入口，打开默认空闲且仅点击弹窗内连接后启动独立 camera Worker，断开桌面即回收', async () => {
  await readyDesktop();
  expect(screen.queryByRole('button', { name: 'Remote camera' })).toBeNull();

  cleanup();
  mockConfiguration = { ...profile, cameraSupported: true };
  mockPermissions = [
    'web_client.connect',
    'web_client.file_transfer',
    'web_client.view_camera',
  ];

  await readyDesktop();
  const createdBefore = mockCreateWorker.mock.calls.length;
  const cameraBtn = screen.getByRole('button', { name: 'Remote camera' });
  fireEvent.click(cameraBtn);
  const dialog = screen.getByRole('dialog');
  expect(dialog.hasAttribute('data-camera-dialog')).toBe(true);
  expect(dialog.hidden).toBe(false);
  expect(mockCreateWorker).toHaveBeenCalledTimes(createdBefore);

  const camWorker = new TestWorker();
  mockCreateWorker.mockResolvedValueOnce(camWorker as unknown as Worker);
  mockAuthorize.mockResolvedValueOnce({
    ...mockGrant(),
    sessionGuid: 'floating-cam-grant',
    kind: 'camera',
  } as ReturnType<typeof mockGrant>);
  const connectButtons = screen.getAllByRole('button', {
    name: 'Connect camera',
  });
  fireEvent.click(connectButtons[connectButtons.length - 1]);
  await waitFor(() => expect(camWorker.onmessage).toBeDefined());
  camWorker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(camWorker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', mode: 'camera' }),
    ),
  );

  // Disconnecting parent desktop session shuts down the floating camera worker
  fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
  expect(camWorker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'shutdown' }),
  );
  expect(document.querySelector('[data-camera-dialog]')).toBeNull();
});

test('独立 camera 标签不展示悬浮摄像头按钮；桌面会话中撤销 view_camera 权限仅清理悬浮摄像头而不踢断桌面', async () => {
  mockConfiguration = { ...profile, cameraSupported: true };
  mockPermissions = [
    'web_client.connect',
    'web_client.file_transfer',
    'web_client.view_camera',
  ];
  mockSearch = '?id=123456789&mode=camera';
  await readyDesktop();
  expect(screen.queryByRole('button', { name: 'Remote camera' })).toBeNull();

  cleanup();
  mockSearch = '?id=123456789';
  worker = new TestWorker();
  mockCreateWorker.mockResolvedValue(worker as unknown as Worker);
  const view = await start();
  worker.emit({
    type: 'peer',
    peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });

  fireEvent.click(screen.getByRole('button', { name: 'Remote camera' }));
  const camWorker = new TestWorker();
  mockCreateWorker.mockResolvedValueOnce(camWorker as unknown as Worker);
  mockAuthorize.mockResolvedValueOnce({
    ...mockGrant(),
    sessionGuid: 'floating-cam-revoke-grant',
    kind: 'camera',
  } as ReturnType<typeof mockGrant>);
  const connectButtons = screen.getAllByRole('button', {
    name: 'Connect camera',
  });
  fireEvent.click(connectButtons[connectButtons.length - 1]);
  await waitFor(() => expect(camWorker.onmessage).toBeDefined());
  camWorker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(camWorker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', mode: 'camera' }),
    ),
  );

  // Revoking web_client.view_camera tears down the floating camera while keeping desktop alive
  mockPermissions = ['web_client.connect', 'web_client.file_transfer'];
  view.rerender(React.createElement(WebClientPage));
  expect(camWorker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'shutdown' }),
  );
  await waitFor(() =>
    expect(mockEnd).toHaveBeenCalledWith('floating-cam-revoke-grant'),
  );
  expect(document.querySelector('[data-camera-dialog]')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Remote camera' })).toBeNull();
  expect(
    worker.postMessage.mock.calls.some(([m]) => m.type === 'disconnect'),
  ).toBe(false);
});

test('后台摄像头在工具栏折叠后保留常驻恢复与断开控件，切标签后在原标签区分等待认证与已开始预览', async () => {
  mockConfiguration = { ...profile, cameraSupported: true };
  mockPermissions = [
    'web_client.connect',
    'web_client.file_transfer',
    'web_client.view_camera',
  ];
  mockSearch = '?id=123456789';
  worker = new TestWorker();
  mockCreateWorker.mockResolvedValue(worker as unknown as Worker);
  await start();
  worker.emit({
    type: 'peer',
    peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });

  fireEvent.click(screen.getByRole('button', { name: 'Remote camera' }));
  const camWorker = new TestWorker();
  mockCreateWorker.mockResolvedValueOnce(camWorker as unknown as Worker);
  mockAuthorize.mockResolvedValueOnce({
    ...mockGrant(),
    sessionGuid: 'floating-cam-bg-grant',
    kind: 'camera',
  } as ReturnType<typeof mockGrant>);
  const connectButtons = screen.getAllByRole('button', {
    name: 'Connect camera',
  });
  fireEvent.click(connectButtons[connectButtons.length - 1]);
  await waitFor(() => expect(camWorker.onmessage).toBeDefined());
  camWorker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(camWorker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', mode: 'camera' }),
    ),
  );
  camWorker.emit({
    type: 'state',
    state: 'authenticating',
    generation: camWorker.generation,
  });

  // Minimize camera window and collapse toolbar; persistent status pill stays visible outside hidden menu
  fireEvent.click(
    screen.getByRole('button', { name: 'Minimize camera window' }),
  );
  expect(
    document.querySelector('[data-camera-dialog]')?.hasAttribute('hidden'),
  ).toBe(true);
  const toolbar = document.querySelector('[data-session-toolbar]');
  expect(toolbar).toBeTruthy();
  if (toolbar?.getAttribute('data-expanded') === 'true') {
    fireEvent.click(screen.getByRole('button', { name: 'Show session menu' }));
  }
  expect(toolbar?.getAttribute('data-expanded')).toBe('false');
  const pill = document.querySelector('[data-camera-pill]');
  expect(pill?.getAttribute('data-camera-status')).toBe('awaitingAuth');
  expect(pill?.closest('[hidden]')).toBeNull();
  const toolbarLiveStatus = document.querySelector('[data-camera-live-status]');
  expect(toolbarLiveStatus?.getAttribute('aria-live')).toBe('polite');
  expect(toolbarLiveStatus?.textContent).toBe('Camera awaiting auth');

  // Open a second desktop tab and verify lobby + tab 1 announce awaitingAuth, then transition to live
  fireEvent.click(screen.getByRole('button', { name: 'Show session menu' }));
  const tab2Worker = new TestWorker();
  mockCreateWorker.mockResolvedValueOnce(tab2Worker as unknown as Worker);
  mockAuthorize.mockResolvedValueOnce({
    ...mockGrant(),
    sessionGuid: 'desktop-tab2-grant',
  });
  fireEvent.click(screen.getByRole('button', { name: 'New session' }));
  const lobbyLiveStatus = document.querySelector(
    '[data-lobby-camera-live-status]',
  );
  expect(lobbyLiveStatus?.getAttribute('aria-live')).toBe('polite');
  expect(lobbyLiveStatus?.textContent).toBe('123456789: Camera awaiting auth');
  const idInput = screen.getByLabelText('Remote ID');
  fireEvent.change(idInput, { target: { value: '987654321' } });
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  await waitFor(() => expect(tab2Worker.onmessage).toBeDefined());
  tab2Worker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });

  const tab1Item = document.querySelector('[data-session-tab="123456789"]');
  expect(tab1Item?.getAttribute('data-camera-status')).toBe('awaitingAuth');
  expect(
    tab1Item
      ?.querySelector('[data-camera-status="awaitingAuth"]')
      ?.getAttribute('aria-label'),
  ).toBe('Camera awaiting auth');

  camWorker.emit({
    type: 'state',
    state: 'connected',
    generation: camWorker.generation,
  });
  camWorker.emit({
    type: 'frame',
    frame: { displayWidth: 640, displayHeight: 480, close: jest.fn() },
    displayGeneration: 0,
    generation: camWorker.generation,
  });
  expect(tab1Item?.getAttribute('data-camera-status')).toBe('live');
  expect(
    tab1Item
      ?.querySelector('[data-camera-status="live"]')
      ?.getAttribute('aria-label'),
  ).toBe('Camera live');

  // Switch back to tab 1, restore from persistent pill, then disconnect from persistent pill
  const tab1Btn = tab1Item?.querySelector('[role="tab"]');
  expect(tab1Btn).toBeTruthy();
  if (tab1Btn) fireEvent.click(tab1Btn);
  expect(toolbarLiveStatus?.textContent).toBe('Camera live');
  fireEvent.click(
    screen.getByRole('button', { name: /Camera live.*Show camera window/ }),
  );
  expect(
    document.querySelector('[data-camera-dialog]')?.hasAttribute('hidden'),
  ).toBe(false);
  expect(toolbarLiveStatus?.textContent).toBe('');
  fireEvent.click(
    screen.getByRole('button', { name: 'Minimize camera window' }),
  );
  const disconnectPillBtn = document.querySelector(
    '[data-camera-pill] [aria-label="Disconnect camera"]',
  );
  expect(disconnectPillBtn).toBeTruthy();
  if (disconnectPillBtn) fireEvent.click(disconnectPillBtn);
  expect(camWorker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'shutdown' }),
  );
  await waitFor(() =>
    expect(mockEnd).toHaveBeenCalledWith('floating-cam-bg-grant'),
  );
  expect(document.querySelector('[data-camera-pill]')).toBeNull();
  expect(tab1Item?.getAttribute('data-camera-status')).toBeNull();
});

test('复用已有桌面标签时应用最新显式 can_view_camera 布尔值并在元数据缺失时保留原值', async () => {
  mockConfiguration = { ...profile, cameraSupported: true };
  mockPermissions = [
    'web_client.connect',
    'web_client.file_transfer',
    'web_client.view_camera',
  ];
  mockSearch = '?id=123456789';
  let deviceCameraAllowed = false;
  mockGetDevices.mockImplementation(async () => ({
    data: [
      {
        guid: 'dev-1',
        id: '123456789',
        is_online: true,
        info: { device_name: 'Office PC', os: 'Windows' },
        can_view_camera: deviceCameraAllowed,
      } as API.DeviceItem,
    ],
    total: 1,
  }));

  worker = new TestWorker();
  mockCreateWorker.mockResolvedValue(worker as unknown as Worker);
  await start();
  worker.emit({
    type: 'peer',
    peer: { displays: [{ width: 800, height: 600 }], currentDisplay: 0 },
    generation: worker.generation,
  });
  worker.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: worker.generation,
  });

  // Pin menu so the 1.6s auto-collapse timer never hides toolbar buttons during async device list reloads
  fireEvent.click(screen.getByRole('button', { name: 'Pin menu' }));
  // Manual ID connect initially shows floating camera button
  expect(screen.getByRole('button', { name: 'Remote camera' })).toBeTruthy();
  const authorizeCallsBefore = mockAuthorize.mock.calls.length;

  // Return to lobby and click the same device whose API row says can_view_camera: false
  fireEvent.click(screen.getByRole('button', { name: 'New session' }));
  const connectDeviceBtn = await screen.findByRole('button', {
    name: /Connect.*Office PC/,
  });
  fireEvent.click(connectDeviceBtn);
  expect(mockAuthorize).toHaveBeenCalledTimes(authorizeCallsBefore);
  expect(screen.queryByRole('button', { name: 'Remote camera' })).toBeNull();

  // Re-entering via manual ID (missing canViewCamera metadata) preserves false
  fireEvent.click(screen.getByRole('button', { name: 'New session' }));
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  expect(mockAuthorize).toHaveBeenCalledTimes(authorizeCallsBefore);
  expect(screen.queryByRole('button', { name: 'Remote camera' })).toBeNull();

  // Device list now explicitly grants can_view_camera: true -> reused tab shows camera button
  deviceCameraAllowed = true;
  fireEvent.click(screen.getByRole('button', { name: 'New session' }));
  const connectAllowedBtn = await screen.findByRole('button', {
    name: /Connect.*Office PC/,
  });
  fireEvent.click(connectAllowedBtn);
  expect(mockAuthorize).toHaveBeenCalledTimes(authorizeCallsBefore);
  expect(screen.getByRole('button', { name: 'Remote camera' })).toBeTruthy();
});
