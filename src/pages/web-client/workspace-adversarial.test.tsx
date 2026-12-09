/** @jest-environment jsdom */
import '@/features/web-client/input/dom-test-encoding';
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
import { hbb } from '@/features/web-client/protocol';
import { SessionToolbar } from './toolbar';

type Children = import('react').PropsWithChildren;
type ReactNode = import('react').ReactNode;
type InputProps = import('react').InputHTMLAttributes<HTMLInputElement>;
type TextAreaProps =
  import('react').TextareaHTMLAttributes<HTMLTextAreaElement>;
type ButtonProps = import('react').ButtonHTMLAttributes<HTMLButtonElement>;
type KeyboardEvent = import('react').KeyboardEvent;

const profile = {
  enabled: true as const,
  idServerUrl: 'wss://example.test/id',
  relayServerUrl: 'wss://example.test/relay',
  serverPublicKey: 'pk',
  webrtcEnabled: true,
  cameraSupported: true,
  iceServers: [{ urls: 'stun:stun.example.com:3478' }],
};

let mockSearch = '';
let mockAccount: string | undefined = 'acct-1';
let mockIsAdmin = false;
let mockOwner: { guid: string; is_admin?: boolean } | undefined;
function mockCurrentUser() {
  if (!mockAccount) return undefined;
  if (mockOwner?.guid !== mockAccount || mockOwner?.is_admin !== mockIsAdmin) {
    mockOwner = { guid: mockAccount, is_admin: mockIsAdmin };
  }
  return mockOwner;
}
let mockConfiguration:
  | (Omit<typeof profile, 'cameraSupported'> & { cameraSupported?: boolean })
  | { enabled: false } = profile;
let mockPermissions = ['web_client.connect', 'web_client.file_transfer'];
const mockAuthorize =
  jest.fn<
    (
      id: string,
      mode?: 'desktop' | 'camera',
    ) => Promise<Record<string, unknown>>
  >();
const mockEnd = jest.fn<() => Promise<{ ended: boolean }>>();
const mockCreateWorker = jest.fn<() => Promise<Worker>>();
const mockChooseRecording = jest.fn<() => Promise<unknown>>();

jest.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({
      defaultMessage,
    }: {
      id: string;
      defaultMessage: string;
    }) => defaultMessage,
  }),
  useLocation: () => ({ search: mockSearch }),
  useModel: (name: string) =>
    name === '@@initialState'
      ? {
          initialState: {
            currentUser: mockCurrentUser(),
            settings: { navTheme: 'light' },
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
  const ReactMod = jest.requireActual<typeof import('react')>('react');
  const Box = ({ children }: Children) =>
    ReactMod.createElement('div', null, children);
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
    ReactMod.createElement('input', {
      ...props,
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key === 'Enter') onPressEnter?.();
      },
    });
  const TextArea = ({
    autoSize: _autoSize,
    ...props
  }: TextAreaProps & { autoSize?: unknown }) =>
    ReactMod.createElement('textarea', props);
  const Modal = ({
    open,
    title,
    children,
    footer,
  }: Children & { open: boolean; title: ReactNode; footer: ReactNode }) =>
    open
      ? ReactMod.createElement(
          'div',
          { role: 'dialog', 'aria-modal': true, 'aria-label': title },
          children,
          footer,
        )
      : null;
  return {
    theme: { useToken: () => ({ token: {} }) },
    Card: Box,
    Space: Box,
    Tag: Box,
    Spin: Box,
    Popover: Box,
    Modal,
    Checkbox: ({ children, ...props }: InputProps & Children) =>
      ReactMod.createElement(
        'label',
        null,
        ReactMod.createElement('input', { ...props, type: 'checkbox' }),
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
      disabled?: boolean;
    }) =>
      ReactMod.createElement('button', {
        ...props,
        role: 'switch',
        'aria-checked': checked,
        onClick: () => {
          if (!props.disabled) onChange(!checked);
        },
      }),
    Typography: { Paragraph: Box, Text: Box },
    Button: ({
      children,
      type: _type,
      danger: _danger,
      icon: _icon,
      block: _block,
      size: _size,
      ...props
    }: ButtonProps & {
      danger?: boolean;
      icon?: unknown;
      block?: boolean;
      size?: string;
    }) => ReactMod.createElement('button', props, children),
    Alert: ({ message }: { message: string }) =>
      ReactMod.createElement('div', null, message),
    Input: Object.assign(Field, { Password: Field, TextArea }),
  };
});

jest.mock('@/services/rustdesk-console/webClient', () => ({
  createWebClientSession: (id: string, mode?: 'desktop' | 'camera') =>
    mockAuthorize(id, mode),
  createWebClientFileSession: jest.fn(),
  endWebClientSession: () => mockEnd(),
  reportWebClientEvent: jest.fn<() => Promise<void>>().mockResolvedValue(),
  getWebClientDevices: jest
    .fn<() => Promise<{ data: unknown[]; total: number }>>()
    .mockResolvedValue({
      data: [
        {
          guid: 'dev-1',
          id: '111111111',
          is_online: true,
          info: { device_name: 'Office-A', os: 'Windows 11' },
        },
      ],
      total: 1,
    }),
  getWebClientDeviceGroups: jest
    .fn<() => Promise<{ data: unknown[] }>>()
    .mockResolvedValue({
      data: [],
    }),
  getWebClientSessionStatus: jest.fn(),
  markWebClientWebRtcOpen: jest.fn(),
  webClientHttpStatus: () => undefined,
  handleWebClientAuthError: jest.fn(),
}));

jest.mock('@/features/web-client/worker/create-worker', () => ({
  createSessionWorker: () => mockCreateWorker(),
}));

jest.mock('@/features/web-client/media/recording-save', () => ({
  chooseRecording: () => mockChooseRecording(),
}));

// NOTE: Real RemoteInput is deliberately NOT mocked here so keyboard capture/bubble
// interactions are verified against the real canvas input listener chain.
import WebClientPage from './index';

class FakeWorker {
  onmessage?: (event: MessageEvent) => void;
  onerror?: () => void;
  generation = 0;
  postMessage = jest.fn<
    (message: {
      type: string;
      generation: number;
      [key: string]: unknown;
    }) => void
  >((message) => {
    if (message.type === 'connect') this.generation = message.generation;
    if (message.type === 'shutdown') {
      queueMicrotask(() => {
        this.onmessage?.({
          data: { type: 'shutdown-complete', generation: message.generation },
        } as MessageEvent);
      });
    }
  });
  terminate = jest.fn();
  emit(data: Record<string, unknown>) {
    act(() => {
      this.onmessage?.({ data } as MessageEvent);
    });
  }
}

let workers: FakeWorker[] = [];
let grantSeq = 0;

function makeGrant() {
  return {
    sessionGuid: `grant-${++grantSeq}`,
    gatewayPath: '/api/web-client/socket',
    tickets: { rendezvous: 'ticket-r', relay: 'ticket-l' },
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  };
}

function makeReadyDesktop(w: FakeWorker, hostname: string) {
  w.emit({ type: 'state', state: 'connected', generation: w.generation });
  w.emit({
    type: 'peer',
    peer: {
      version: '1.4.9',
      hostname,
      platform: 'Windows',
      sasEnabled: true,
      features: { privacyMode: true },
      currentDisplay: 0,
      displays: [{ x: 0, y: 0, width: 800, height: 600 }],
    },
    generation: w.generation,
  });
  w.emit({
    type: 'frame',
    frame: { displayWidth: 800, displayHeight: 600, close: jest.fn() },
    displayGeneration: 0,
    generation: w.generation,
  });
}

function openVisibleTool(label: string) {
  const buttons = screen
    .getAllByRole('button', { name: 'Show session menu' })
    .filter((el) => !el.closest('[hidden]'));
  if (buttons[0]?.getAttribute('aria-expanded') !== 'true') {
    fireEvent.click(buttons[0]);
  }
  const targets = screen
    .getAllByRole('button', { name: label })
    .filter((el) => !el.closest('[hidden]'));
  fireEvent.click(targets[0]);
}

beforeEach(() => {
  window.localStorage.clear();
  mockSearch = '';
  mockAccount = 'acct-1';
  mockIsAdmin = false;
  mockConfiguration = profile;
  mockPermissions = ['web_client.connect', 'web_client.file_transfer'];
  workers = [];
  grantSeq = 0;
  mockAuthorize.mockReset().mockImplementation(async () => makeGrant());
  mockEnd.mockReset().mockResolvedValue({ ended: true });
  mockCreateWorker.mockReset().mockImplementation(async () => {
    const w = new FakeWorker();
    workers.push(w);
    return w as unknown as Worker;
  });
  mockChooseRecording.mockReset();
  jest.spyOn(document, 'hasFocus').mockReturnValue(true);
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: () => ({ drawImage: jest.fn(), clearRect: jest.fn() }),
  });
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
  window.localStorage.clear();
});

test('[P1] 断开或关闭额外标签时等待录像保存完成（writer.close），不触发 writer.abort 丢稿', async () => {
  let resolveClose!: () => void;
  const sink = {
    write: jest.fn<() => Promise<void>>().mockResolvedValue(),
    duration: jest.fn(),
    close: jest.fn<() => Promise<void>>(
      () =>
        new Promise((resolve) => {
          resolveClose = resolve;
        }),
    ),
    abort: jest.fn<() => Promise<void>>().mockResolvedValue(),
  };
  mockChooseRecording.mockResolvedValueOnce({
    sink,
    streaming: true,
    maxBytes: 10 * 1024 * 1024,
  });

  render(React.createElement(WebClientPage));
  await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
  workers[0].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });

  // Launch primary tab (111111111)
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '111111111' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  makeReadyDesktop(workers[0], 'HOST-1');

  // Launch extra tab (222222222)
  openVisibleTool('New session');
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '222222222' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  await waitFor(() => expect(workers[1]?.onmessage).toBeDefined());
  workers[1].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(workers[1].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', id: '222222222' }),
    ),
  );
  makeReadyDesktop(workers[1], 'HOST-2');

  // Start recording on extra tab
  openVisibleTool('Record screen');
  await waitFor(() =>
    expect(workers[1].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'record-start' }),
    ),
  );
  const recordGen = Number(
    workers[1].postMessage.mock.calls.find(
      ([m]) => m.type === 'record-start',
    )?.[0].recordingGeneration,
  );
  const recordSessionGen = workers[1].generation;

  // Click Close session on extra tab while recording is active
  fireEvent.click(screen.getByRole('button', { name: 'Close session HOST-2' }));

  // Tab immediately leaves tablist, worker receives record-stop + disconnect,
  // but sink.abort is NOT called and worker is NOT terminated yet.
  expect(
    workers[1].postMessage.mock.calls.some(([m]) => m.type === 'record-stop'),
  ).toBe(true);
  expect(sink.abort).not.toHaveBeenCalled();
  expect(workers[1].terminate).not.toHaveBeenCalled();

  // Worker flushes final chunk and record-done -> sink.close completes, THEN worker terminates
  workers[1].emit({
    type: 'record-chunk',
    recordingGeneration: recordGen,
    sequence: 1,
    bytes: new Uint8Array([1, 2, 3]),
    generation: recordSessionGen,
  });
  workers[1].emit({
    type: 'record-done',
    recordingGeneration: recordGen,
    reason: 'user',
    duration: 2400,
    generation: recordSessionGen,
  });

  await waitFor(() => expect(sink.close).toHaveBeenCalledTimes(1));
  expect(sink.abort).not.toHaveBeenCalled();
  expect(workers[1].terminate).not.toHaveBeenCalled();
  await act(async () => {
    resolveClose();
  });
  await waitFor(() => expect(workers[1].terminate).toHaveBeenCalledTimes(1));
});

test('[P1] 额外标签点击“断开”时同样等待录像落盘（writer.close），不触发 writer.abort', async () => {
  let resolveClose!: () => void;
  const sink = {
    write: jest.fn<() => Promise<void>>().mockResolvedValue(),
    duration: jest.fn(),
    close: jest.fn<() => Promise<void>>(
      () =>
        new Promise((resolve) => {
          resolveClose = resolve;
        }),
    ),
    abort: jest.fn<() => Promise<void>>().mockResolvedValue(),
  };
  mockChooseRecording.mockResolvedValueOnce({
    sink,
    streaming: true,
    maxBytes: 10 * 1024 * 1024,
  });

  render(React.createElement(WebClientPage));
  await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
  workers[0].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });

  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '111111111' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  makeReadyDesktop(workers[0], 'HOST-1');

  openVisibleTool('New session');
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '222222222' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  await waitFor(() => expect(workers[1]?.onmessage).toBeDefined());
  workers[1].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(workers[1].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', id: '222222222' }),
    ),
  );
  makeReadyDesktop(workers[1], 'HOST-2');

  openVisibleTool('Record screen');
  await waitFor(() =>
    expect(workers[1].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'record-start' }),
    ),
  );
  const recordGen = Number(
    workers[1].postMessage.mock.calls.find(
      ([m]) => m.type === 'record-start',
    )?.[0].recordingGeneration,
  );
  const recordSessionGen = workers[1].generation;

  // Click Disconnect in the extra tab's toolbar while recording is active
  openVisibleTool('Disconnect');

  expect(
    workers[1].postMessage.mock.calls.some(([m]) => m.type === 'record-stop'),
  ).toBe(true);
  expect(sink.abort).not.toHaveBeenCalled();
  expect(workers[1].terminate).not.toHaveBeenCalled();

  workers[1].emit({
    type: 'record-chunk',
    recordingGeneration: recordGen,
    sequence: 1,
    bytes: new Uint8Array([4, 5, 6]),
    generation: recordSessionGen,
  });
  workers[1].emit({
    type: 'record-done',
    recordingGeneration: recordGen,
    reason: 'user',
    duration: 1800,
    generation: recordSessionGen,
  });

  await waitFor(() => expect(sink.close).toHaveBeenCalledTimes(1));
  expect(sink.abort).not.toHaveBeenCalled();
  expect(workers[1].terminate).not.toHaveBeenCalled();
  await act(async () => {
    resolveClose();
  });
  await waitFor(() => expect(workers[1].terminate).toHaveBeenCalledTimes(1));
});

test('[P2] 真实 RemoteInput 下 Ctrl+Alt+2 切换标签不泄漏数字键至旧远端，且释放旧远端修饰键', async () => {
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
  workers[0].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });

  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '111111111' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  makeReadyDesktop(workers[0], 'HOST-1');

  openVisibleTool('New session');
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '222222222' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  await waitFor(() => expect(workers[1]?.onmessage).toBeDefined());
  workers[1].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(workers[1].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', id: '222222222' }),
    ),
  );
  makeReadyDesktop(workers[1], 'HOST-2');

  // Switch to Tab 1 and focus its canvas
  fireEvent.click(screen.getByRole('tab', { name: /HOST-1/ }));
  const canvases = screen.getAllByLabelText(
    'Remote desktop. Focus to send keyboard and mouse input.',
  );
  const tab1Canvas = canvases[0];
  tab1Canvas.focus();
  workers[0].postMessage.mockClear();

  // Hold Ctrl + Alt, then press 2 on Tab 1 canvas
  fireEvent.keyDown(tab1Canvas, {
    key: 'Control',
    code: 'ControlLeft',
    ctrlKey: true,
  });
  fireEvent.keyDown(tab1Canvas, {
    key: 'Alt',
    code: 'AltLeft',
    ctrlKey: true,
    altKey: true,
  });
  fireEvent.keyDown(tab1Canvas, {
    key: '2',
    code: 'Digit2',
    ctrlKey: true,
    altKey: true,
  });

  // Tab 2 is now selected
  expect(
    screen.getByRole('tab', { name: /HOST-2/ }).getAttribute('aria-selected'),
  ).toBe('true');

  // Old remote MUST NOT receive Digit2 ('2' / chr 50), and MUST receive key-up release for held modifiers
  const tab1KeyEvents = workers[0].postMessage.mock.calls
    .filter(([m]) => m.type === 'input')
    .map(
      ([m]) =>
        (
          m.input as {
            keyEvent?: { chr?: number; controlKey?: number; down?: boolean };
          }
        ).keyEvent,
    );
  expect(tab1KeyEvents.some((ev) => ev?.chr === '2'.codePointAt(0))).toBe(
    false,
  );
  expect(
    tab1KeyEvents.some(
      (ev) => ev?.controlKey === hbb.ControlKey.Control && ev.down === false,
    ),
  ).toBe(true);

  // Auto-repeat of Ctrl+Alt+2 on the already-active Tab 2 must also be suppressed (no '2' leak)
  const tab2Canvas = canvases[1];
  tab2Canvas.focus();
  workers[1].postMessage.mockClear();
  fireEvent.keyDown(tab2Canvas, {
    key: '2',
    code: 'Digit2',
    ctrlKey: true,
    altKey: true,
    repeat: true,
  });
  expect(
    workers[1].postMessage.mock.calls.some(([m]) => m.type === 'input'),
  ).toBe(false);

  // AltGr+1 (European layouts set ctrlKey && altKey + modifierState AltGraph) must NOT hijack tab switch
  fireEvent.keyDown(tab2Canvas, {
    key: '@',
    code: 'Digit1',
    ctrlKey: true,
    altKey: true,
    modifierAltGraph: true,
  });
  expect(
    screen.getByRole('tab', { name: /HOST-2/ }).getAttribute('aria-selected'),
  ).toBe('true');
});

test('[P2] 换设备清除旧名称并展示 ID、剪贴板字节校验与防丢稿、全屏恢复焦点、撤权可关断开锁屏', async () => {
  const originalRequestFs = HTMLElement.prototype.requestFullscreen;
  let fsElement: Element | null = null;
  const originalFsDesc = Object.getOwnPropertyDescriptor(
    document,
    'fullscreenElement',
  );
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => fsElement,
  });
  HTMLElement.prototype.requestFullscreen = jest.fn(async function (
    this: HTMLElement,
  ) {
    fsElement = this;
  });

  try {
    render(React.createElement(WebClientPage));
    await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
    workers[0].emit({
      type: 'ready',
      secureContext: true,
      videoDecoder: true,
      generation: 0,
    });

    // Connect to named device Office-A from DevicePicker card, then disconnect
    await waitFor(() => expect(screen.getByText('Office-A')).toBeTruthy());
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Office-A/ }));
    });
    makeReadyDesktop(workers[0], 'OFFICE-A-HOST');
    openVisibleTool('Disconnect');

    // Connect manually by ID to 333333333 (no metadata name)
    fireEvent.change(screen.getByLabelText('Remote ID'), {
      target: { value: '333333333' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    });
    makeReadyDesktop(workers[0], 'HOST-B');

    // Restart modal must show HOST-B (333333333), never stale Office-A
    openVisibleTool('Session');
    fireEvent.click(screen.getByRole('button', { name: 'Restart device' }));
    const dialog = screen.getByRole('dialog', {
      name: 'Confirm remote restart',
    });
    expect(dialog.textContent).toContain('HOST-B (333333333)');
    expect(dialog.textContent).not.toContain('Office-A');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    // Lock on disconnect: enable, then revoke keyboard -> switch remains enabled to turn OFF
    openVisibleTool('Session');
    const lockSwitch = screen.getByRole('switch', {
      name: 'Lock on disconnect',
    }) as HTMLButtonElement;
    fireEvent.click(lockSwitch);
    expect(lockSwitch.getAttribute('aria-checked')).toBe('true');
    workers[0].emit({
      type: 'permissions',
      permissions: {
        keyboard: false,
        clipboard: true,
        audio: true,
        file: true,
      },
      generation: workers[0].generation,
    });
    expect(lockSwitch.disabled).toBe(false);
    fireEvent.click(lockSwitch);
    expect(workers[0].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'lock-after-session-end',
        enabled: false,
      }),
    );
    expect(lockSwitch.disabled).toBe(true);

    // Restore keyboard permission for clipboard + fullscreen checks
    workers[0].emit({
      type: 'permissions',
      permissions: { keyboard: true, clipboard: true, audio: true, file: true },
      generation: workers[0].generation,
    });

    // Clipboard workbench: 350k CJK chars exceeds 1 MiB UTF-8 -> blocked & draft preserved
    openVisibleTool('Clipboard');
    const editor = screen.getByLabelText(
      'Send text to remote',
    ) as HTMLTextAreaElement;
    const hugeCjk = '汉'.repeat(350_000);
    fireEvent.change(editor, { target: { value: hugeCjk } });
    const pasteCallsBefore = workers[0].postMessage.mock.calls.filter(
      ([m]) => m.type === 'paste',
    ).length;
    fireEvent.click(screen.getByRole('button', { name: 'Paste remotely' }));
    expect(
      workers[0].postMessage.mock.calls.filter(([m]) => m.type === 'paste'),
    ).toHaveLength(pasteCallsBefore);
    expect(editor.value).toBe(hugeCjk);

    // Normal paste stays in draft while sending; disabled against double-send; clears on 'sent'
    fireEvent.change(editor, { target: { value: 'valid text' } });
    const pasteBtn = screen.getByRole('button', {
      name: 'Paste remotely',
    }) as HTMLButtonElement;
    fireEvent.click(pasteBtn);
    expect(pasteBtn.disabled).toBe(true);
    expect(editor.value).toBe('valid text');
    workers[0].emit({
      type: 'paste-status',
      status: 'failed',
      generation: workers[0].generation,
    });
    expect(editor.value).toBe('valid text');
    expect(pasteBtn.disabled).toBe(false);
    fireEvent.click(pasteBtn);
    workers[0].emit({
      type: 'paste-status',
      status: 'sent',
      generation: workers[0].generation,
    });
    expect(editor.value).toBe('');

    // Close Clipboard panel so toolbar is not open, focus Fullscreen button, click it -> canvas receives focus
    fireEvent.click(screen.getByRole('button', { name: 'Close Clipboard' }));
    const fsBtn = screen.getByRole('button', { name: 'Fullscreen' });
    fsBtn.focus();
    await act(async () => {
      fireEvent.click(fsBtn);
    });
    const desktopCanvas = screen.getByLabelText(
      'Remote desktop. Focus to send keyboard and mouse input.',
    );
    expect(document.activeElement).toBe(desktopCanvas);
  } finally {
    HTMLElement.prototype.requestFullscreen = originalRequestFs;
    if (originalFsDesc)
      Object.defineProperty(document, 'fullscreenElement', originalFsDesc);
    else Reflect.deleteProperty(document, 'fullscreenElement');
  }
});

test('[P2] 8 个会话全部失败返回大厅时，所有失败会话可见且可关闭释放名额恢复连接', async () => {
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
  workers[0].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });

  const lobby = document.querySelector<HTMLElement>(
    'section[data-device-selection]',
  );
  if (!lobby) throw new Error('Lobby section missing');
  const idInput = screen.getByLabelText('Remote ID');
  const findConnectButton = () =>
    Array.from(lobby.querySelectorAll<HTMLButtonElement>('button')).find(
      (btn) => btn.textContent === 'Connect',
    );
  for (let i = 1; i <= 8; i += 1) {
    const id = String(100000000 + i);
    fireEvent.change(idInput, { target: { value: id } });
    const connectButton = findConnectButton();
    if (!connectButton) throw new Error('Connect button missing');
    await act(async () => {
      fireEvent.click(connectButton);
    });
    const idx = i - 1;
    await waitFor(() => expect(workers[idx]?.onmessage).toBeDefined());
    if (idx > 0) {
      workers[idx].emit({
        type: 'ready',
        secureContext: true,
        videoDecoder: true,
        generation: 0,
      });
      await waitFor(() =>
        expect(workers[idx].postMessage).toHaveBeenCalledWith(
          expect.objectContaining({ type: 'connect', id }),
        ),
      );
    }
    if (i === 1) {
      makeReadyDesktop(workers[idx], 'HOST-1');
    } else {
      workers[idx].emit({
        type: 'state',
        state: 'connecting',
        generation: workers[idx].generation,
      });
    }
    if (i < 8) {
      const tabNew = document.querySelector<HTMLButtonElement>(
        '[data-session-tabs] button[title="New session"]',
      );
      if (tabNew) {
        fireEvent.click(tabNew);
      } else {
        openVisibleTool('New session');
      }
    }
  }

  for (let i = 0; i < 8; i += 1) {
    workers[i].emit({
      type: 'state',
      state: 'failed',
      generation: workers[i].generation,
    });
  }

  // On tab 8 (failed), click "Back to devices" to return to Lobby
  const visibleBackBtn = Array.from(
    document.querySelectorAll<HTMLButtonElement>('button'),
  ).find(
    (btn) => btn.textContent === 'Back to devices' && !btn.closest('[hidden]'),
  );
  if (!visibleBackBtn) throw new Error('Back to devices button missing');
  fireEvent.click(visibleBackBtn);

  // All 8 failed tabs are visible in Lobby banner and Connect is disabled at limit
  const banner = lobby.querySelector<HTMLElement>(
    'section[aria-label="Active sessions"]',
  );
  if (!banner) throw new Error('Active sessions banner missing');
  expect(banner.textContent).toContain('(8/8)');
  const connectBtn = findConnectButton();
  expect(connectBtn?.disabled).toBe(true);

  // Close one failed tab directly from Lobby -> count drops to 7/8 and Connect re-enables
  const closeBtn = banner.querySelector<HTMLButtonElement>(
    'button[aria-label="Close session 100000008"]',
  );
  if (!closeBtn) throw new Error('Close session button missing');
  fireEvent.click(closeBtn);
  expect(banner.textContent).toContain('(7/8)');
  fireEvent.change(idInput, {
    target: { value: '999999999' },
  });
  expect(findConnectButton()?.disabled).toBe(false);
});

test('[P3] Ctrl+Alt+Shift 热键在固定或打开面板时也能正常收起控制岛（且忽略 AltGraph）', () => {
  const onSelect = jest.fn();
  const Host = () => {
    const [tool, setTool] = React.useState<'session' | undefined>('session');
    return React.createElement(
      SessionToolbar,
      {
        text: (_k, fb) => fb,
        tool,
        onSelect: (next) => {
          onSelect(next);
          setTool(next as 'session' | undefined);
        },
        onFiles: () => {},
        onDisconnect: () => {},
        onFullscreen: () => {},
        onQuality: () => {},
        fullscreen: false,
        connected: true,
        busy: false,
        audio: false,
        fileAllowed: true,
      },
      React.createElement('span', null, 'panel'),
    );
  };
  render(React.createElement(Host));

  const root = document.querySelector('[data-session-toolbar]') as HTMLElement;
  expect(root.getAttribute('data-expanded')).toBe('true');

  // Pin toolbar; AltGraph+Shift must NOT collapse it
  fireEvent.click(screen.getByRole('button', { name: 'Pin menu' }));
  expect(screen.getByRole('button', { name: 'Unpin menu' })).toBeTruthy();
  fireEvent.keyDown(window, {
    key: 'Shift',
    ctrlKey: true,
    altKey: true,
    shiftKey: true,
    modifierAltGraph: true,
  });
  expect(root.getAttribute('data-expanded')).toBe('true');

  // Real Ctrl+Alt+Shift closes tool, unpins, and collapses data-expanded to false
  fireEvent.keyDown(window, {
    key: 'Shift',
    ctrlKey: true,
    altKey: true,
    shiftKey: true,
  });
  expect(onSelect).toHaveBeenCalledWith(undefined);
  expect(root.getAttribute('data-expanded')).toBe('false');
  expect(
    screen.getByRole('button', { name: 'Pin menu', hidden: true }),
  ).toBeTruthy();
});

test('[PR2] 无 web_client.view_camera 权限时隐藏模式切换并拒绝 mode=camera 自动连接', async () => {
  mockSearch = '?id=444444444&connect=1&mode=camera';
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
  workers[0].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  expect(screen.queryByRole('group', { name: 'Connection mode' })).toBeNull();
  expect(mockAuthorize).not.toHaveBeenCalled();
  expect(
    workers[0].postMessage.mock.calls.some(([m]) => m.type === 'connect'),
  ).toBe(false);

  // Manual Connect in Lobby still connects as desktop (not blocked by URL mode=camera)
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  expect(mockAuthorize).toHaveBeenCalledWith('444444444', undefined);
});

test('[P1/P2] mode=camera 链接保留摄像头模式并屏蔽键鼠输入；非法 ID 失败不回退重试旧设备', async () => {
  mockPermissions = [
    'web_client.connect',
    'web_client.file_transfer',
    'web_client.view_camera',
  ];
  mockSearch = '?id=444444444&connect=1&mode=camera';
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
  workers[0].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(workers[0].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'connect',
        id: '444444444',
        mode: 'camera',
      }),
    ),
  );
  expect(mockAuthorize).toHaveBeenCalledWith('444444444', 'camera');

  // Retry after failure must still preserve mode: 'camera'
  workers[0].emit({
    type: 'state',
    state: 'failed',
    generation: workers[0].generation,
  });
  workers[0].postMessage.mockClear();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  });
  await waitFor(() =>
    expect(workers[0].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'connect',
        id: '444444444',
        mode: 'camera',
      }),
    ),
  );

  // Camera mode suppresses canvas keyboard input
  makeReadyDesktop(workers[0], 'CAM-HOST');
  const camCanvas = screen.getByLabelText(
    'Remote desktop. Focus to send keyboard and mouse input.',
  );
  camCanvas.focus();
  workers[0].postMessage.mockClear();
  fireEvent.keyDown(camCanvas, { key: 'a', code: 'KeyA' });
  expect(
    workers[0].postMessage.mock.calls.some(([m]) => m.type === 'input'),
  ).toBe(false);

  // Disconnect and submit invalid ID 'bad!' -> failure card shows 'bad!', Retry never authorizes '444444444'
  openVisibleTool('Disconnect');
  mockAuthorize.mockClear();
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: 'bad!' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  const stageCard = document.querySelector('.stageCard');
  expect(stageCard?.textContent).toContain('bad!');
  expect(stageCard?.textContent).not.toContain('CAM-HOST');
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  });
  expect(mockAuthorize).not.toHaveBeenCalled();
});

test('[P2] 摄像头申请授权期间被撤权时，回收迟到授权并退出 connecting 进入 failed/authorization', async () => {
  mockPermissions = ['web_client.connect', 'web_client.view_camera'];
  let resolveGrant!: (value: Record<string, unknown>) => void;
  mockAuthorize.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveGrant = resolve;
      }),
  );

  const view = render(React.createElement(WebClientPage));
  await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
  workers[0].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });

  // Switch to camera mode: WebRTC toggle is hidden for camera (controlled relay only)
  fireEvent.click(screen.getByRole('button', { name: 'Camera' }));
  expect(
    screen.queryByRole('switch', { name: 'Prefer WebRTC P2P direct' }),
  ).toBeNull();

  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '555555555' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  expect(mockAuthorize).toHaveBeenCalledWith('555555555', 'camera');

  // Revoke camera permission while keeping desktop connect permission before grant resolves
  mockPermissions = ['web_client.connect'];
  view.rerender(React.createElement(WebClientPage));

  await act(async () => {
    resolveGrant({ ...makeGrant(), kind: 'camera' });
  });

  await waitFor(() => expect(mockEnd).toHaveBeenCalledTimes(1));
  expect(
    workers[0].postMessage.mock.calls.some(([m]) => m.type === 'connect'),
  ).toBe(false);
  // Session must exit 'connecting' cleanly into 'failed' so Retry / Lobby stay usable
  expect(
    document
      .querySelector('[data-session-state]')
      ?.getAttribute('data-session-state'),
  ).toBe('failed');
  expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
});

test('[P2/P3] 摄像头走受控中继不传 iceServers、旧后端对超管隐藏入口、同设备双会话与显示面板区分模式', async () => {
  // 1. Old backend (cameraSupported absent): even super admin hides camera entry & blocks ?mode=camera
  mockIsAdmin = true;
  mockConfiguration = {
    enabled: true,
    idServerUrl: 'wss://example.test/id',
    relayServerUrl: 'wss://example.test/relay',
    serverPublicKey: 'pk',
    webrtcEnabled: true,
    iceServers: [{ urls: 'stun:stun.example.com:3478' }],
  };
  mockSearch = '?id=444444444&connect=1&mode=camera';
  const oldView = render(React.createElement(WebClientPage));
  await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
  workers[0].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  expect(screen.queryByRole('group', { name: 'Connection mode' })).toBeNull();
  expect(mockAuthorize).not.toHaveBeenCalled();
  oldView.unmount();

  // 2. New backend: camera connects without iceServers, hides Retry via Relay & Remote cursor, and Lobby/TabBar distinguish mode
  workers = [];
  mockConfiguration = profile;
  mockSearch = '';
  mockAuthorize.mockImplementation(async (_id, mode) => ({
    ...makeGrant(),
    kind: mode === 'camera' ? 'camera' : 'desktop',
  }));
  render(React.createElement(WebClientPage));
  await waitFor(() => expect(workers[0]?.onmessage).toBeDefined());
  workers[0].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });

  // Select Camera mode, then click primary action of a device without can_view_camera: must stay Desktop
  fireEvent.click(screen.getByRole('button', { name: 'Camera' }));
  await act(async () => {
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Connect: Office-A (111111111)',
      }),
    );
  });
  expect(mockAuthorize).toHaveBeenCalledWith('111111111', undefined);
  makeReadyDesktop(workers[0], 'Office-A');
  openVisibleTool('Disconnect');
  mockAuthorize.mockClear();
  workers[0].postMessage.mockClear();

  // Open camera tab for 444444444 via manual ID with Camera mode selected
  fireEvent.click(screen.getByRole('button', { name: 'Camera' }));
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '444444444' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  });
  await waitFor(() =>
    expect(workers[0].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', mode: 'camera' }),
    ),
  );
  const cameraConnectCall = workers[0].postMessage.mock.calls.find(
    ([m]) => m.type === 'connect',
  )?.[0] as { profile?: { iceServers?: unknown } };
  expect(cameraConnectCall?.profile?.iceServers).toBeUndefined();

  // Failure stage on camera mode must not offer "Retry via Relay" (already on relay)
  workers[0].emit({
    type: 'state',
    state: 'failed',
    generation: workers[0].generation,
  });
  expect(screen.queryByRole('button', { name: 'Retry via Relay' })).toBeNull();

  // Connect camera cleanly and verify Display panel hides dead Remote cursor toggle
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  });
  makeReadyDesktop(workers[0], 'DUAL-HOST');
  openVisibleTool('Display');
  expect(screen.queryByRole('switch', { name: 'Remote cursor' })).toBeNull();
  expect(screen.getByRole('switch', { name: 'Zoom cursor' })).toBeTruthy();

  // Open desktop session for the SAME device -> Lobby shows distinct chips & close buttons
  openVisibleTool('New session');
  fireEvent.click(screen.getByRole('button', { name: 'Desktop' }));
  fireEvent.change(screen.getByLabelText('Remote ID'), {
    target: { value: '444444444' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  await waitFor(() => expect(workers[1]?.onmessage).toBeDefined());
  workers[1].emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    generation: 0,
  });
  await waitFor(() =>
    expect(workers[1].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect', id: '444444444' }),
    ),
  );
  makeReadyDesktop(workers[1], 'DUAL-HOST');

  // WorkspaceTabBar close buttons must distinguish camera vs desktop for the same device
  expect(
    screen.getAllByRole('button', {
      name: 'Close session DUAL-HOST · Camera',
    }).length,
  ).toBeGreaterThanOrEqual(1);
  expect(
    screen.getAllByRole('button', { name: 'Close session DUAL-HOST' }).length,
  ).toBeGreaterThanOrEqual(1);

  openVisibleTool('New session');
  expect(
    screen.getAllByRole('button', {
      name: 'Close session DUAL-HOST · Camera',
    }).length,
  ).toBeGreaterThanOrEqual(1);
  expect(
    screen.getAllByRole('button', { name: 'Close session DUAL-HOST' }).length,
  ).toBeGreaterThanOrEqual(1);
});
