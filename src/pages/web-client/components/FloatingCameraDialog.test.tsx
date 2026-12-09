import '../../../features/web-client/input/dom-test-encoding';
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
import { RemoteInput } from '@/features/web-client/input/input';
import { FloatingCameraDialog } from './FloatingCameraDialog';

type WorkerEvent = import('@/features/web-client/worker/contract').WorkerEvent;
type EnabledWebClientConfig =
  import('../hooks/useSessionLifecycle').EnabledWebClientConfig;

class MockWorker {
  generation = 0;
  onmessage: ((event: MessageEvent<WorkerEvent>) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  postMessage = jest.fn((cmd: { type?: string; generation?: number }) => {
    if (
      (cmd.type === 'connect' ||
        cmd.type === 'disconnect' ||
        cmd.type === 'shutdown') &&
      typeof cmd.generation === 'number'
    ) {
      this.generation = cmd.generation;
    }
    if (cmd.type === 'shutdown' && typeof cmd.generation === 'number') {
      const gen = cmd.generation;
      queueMicrotask(() => {
        this.onmessage?.({
          data: { type: 'shutdown-complete', generation: gen },
        } as MessageEvent<WorkerEvent>);
      });
    }
  });
  terminate = jest.fn();
  emit(message: WorkerEvent) {
    act(() => {
      this.onmessage?.({ data: message } as MessageEvent<WorkerEvent>);
    });
  }
}

const mockCreateWorker = jest.fn<() => Promise<Worker>>();
const mockCreateSession = jest.fn<(...args: unknown[]) => Promise<unknown>>();
const mockEndSession = jest
  .fn<(...args: unknown[]) => Promise<unknown>>()
  .mockResolvedValue(undefined);
const mockReportEvent = jest
  .fn<(...args: unknown[]) => Promise<unknown>>()
  .mockResolvedValue(undefined);
const mockAuthError = jest.fn<(...args: unknown[]) => void>();

jest.mock('@/features/web-client/worker/create-worker', () => ({
  createSessionWorker: () => mockCreateWorker(),
}));

jest.mock('@/services/rustdesk-console/webClient', () => ({
  createWebClientSession: (...args: unknown[]) => mockCreateSession(...args),
  endWebClientSession: (...args: unknown[]) => mockEndSession(...args),
  reportWebClientEvent: (...args: unknown[]) => mockReportEvent(...args),
  handleWebClientAuthError: (...args: unknown[]) => mockAuthError(...args),
  webClientHttpStatus: (cause: { response?: { status?: number } }) =>
    cause?.response?.status,
}));

const CONFIG: EnabledWebClientConfig = {
  enabled: true,
  cameraSupported: true,
  webrtcEnabled: true,
  iceServers: [{ urls: 'stun:stun.example.test:3478' }],
  serverPublicKey: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
  idServerUrl: 'wss://console.test/id',
  relayServerUrl: 'wss://console.test/relay',
};

const text = (
  key: string,
  fallback: string,
  values?: Record<string, string | number>,
) => {
  if (key.startsWith('error.') || key.startsWith('state.')) return key;
  return values
    ? fallback.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''))
    : fallback;
};

const drawImage = jest.fn();
let createdWorkers: MockWorker[] = [];

beforeEach(() => {
  createdWorkers = [];
  drawImage.mockReset();
  mockCreateWorker.mockReset().mockImplementation(async () => {
    const w = new MockWorker();
    createdWorkers.push(w);
    return w as unknown as Worker;
  });
  mockCreateSession.mockReset().mockResolvedValue({
    sessionGuid: 'cam-grant-1',
    kind: 'camera',
    gatewayPath: '/api/web-client/socket',
    tickets: { rendezvous: 'ticket-r', relay: 'ticket-l' },
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  });
  mockEndSession.mockClear();
  mockReportEvent.mockClear();
  mockAuthError.mockClear();
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
    clearRect: jest.fn(),
  } as unknown as CanvasRenderingContext2D);
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

async function connectDialog(
  overrides: {
    open?: boolean;
    visible?: boolean;
    targetId?: string;
    deviceName?: string;
    account?: string;
    onRestoreFocus?: () => void;
  } = {},
) {
  const onMinimize = jest.fn();
  const onClose = jest.fn();
  const onRestoreFocus = overrides.onRestoreFocus ?? jest.fn();
  const onStatusChange = jest.fn();
  const parentKeyDown = jest.fn();
  const baseProps = {
    open: true,
    visible: true,
    targetId: '123456789',
    deviceName: 'Office PC',
    configuration: CONFIG,
    account: 'user-1',
    onMinimize,
    onClose,
    onRestoreFocus,
    onStatusChange,
    text,
    ...overrides,
  };
  const renderTree = (next?: Partial<typeof baseProps>) =>
    React.createElement(
      'div',
      { onKeyDown: parentKeyDown },
      React.createElement(FloatingCameraDialog, { ...baseProps, ...next }),
    );
  const view = render(renderTree());
  return {
    view,
    rerenderProps: (next: Partial<typeof baseProps>) =>
      view.rerender(renderTree(next)),
    onMinimize,
    onClose,
    onRestoreFocus,
    onStatusChange,
    parentKeyDown,
  };
}

async function emitReadyWorker(
  index = 0,
  waitConnect = true,
  caps = { secureContext: true, videoDecoder: true },
) {
  await waitFor(() => expect(createdWorkers.length).toBeGreaterThan(index));
  const camWorker = createdWorkers[index];
  camWorker.emit({
    type: 'ready',
    ...caps,
    audioDecoder: false,
    generation: 0,
  });
  if (waitConnect) {
    await waitFor(() =>
      expect(camWorker.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'connect', mode: 'camera' }),
      ),
    );
  }
  return camWorker;
}

test('默认以空闲状态打开且不创建 Worker 或申请授权；点击连接后强制走中继 camera 模式并支持多摄像头切换、最小化保活与关闭清理', async () => {
  const { view, onMinimize, onClose, onStatusChange } = await connectDialog();
  expect(mockCreateWorker).not.toHaveBeenCalled();
  expect(mockCreateSession).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Minimize camera window' }),
  );

  const connectButtons = screen.getAllByRole('button', {
    name: 'Connect camera',
  });
  fireEvent.click(connectButtons[connectButtons.length - 1]);

  await waitFor(() => expect(createdWorkers).toHaveLength(1));
  const camWorker = createdWorkers[0];
  camWorker.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    audioDecoder: false,
    generation: 0,
  });

  await waitFor(() =>
    expect(mockCreateSession).toHaveBeenCalledWith('123456789', 'camera'),
  );
  await waitFor(() =>
    expect(camWorker.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'connect',
        id: '123456789',
        mode: 'camera',
      }),
    ),
  );
  const connectCmd = camWorker.postMessage.mock.calls
    .map((c) => c[0] as { type?: string; profile?: { iceServers?: unknown } })
    .find((c) => c.type === 'connect');
  expect(connectCmd?.profile?.iceServers).toBeUndefined();

  camWorker.emit({
    type: 'state',
    state: 'connected',
    generation: camWorker.generation,
  });
  camWorker.emit({
    type: 'peer',
    peer: {
      platform: 'Windows',
      currentDisplay: 0,
      displays: [
        { name: 'Integrated Camera', width: 640, height: 480 },
        { name: 'USB Webcam', width: 1280, height: 720 },
      ],
    },
    generation: camWorker.generation,
  });
  const closeFrame = jest.fn();
  camWorker.emit({
    type: 'frame',
    frame: {
      displayWidth: 640,
      displayHeight: 480,
      close: closeFrame,
    } as unknown as VideoFrame,
    displayGeneration: 0,
    generation: camWorker.generation,
  });
  expect(drawImage).toHaveBeenCalledTimes(1);
  expect(closeFrame).toHaveBeenCalledTimes(1);
  expect(onStatusChange).toHaveBeenLastCalledWith('live');
  expect(
    camWorker.postMessage.mock.calls.some(
      (call) => (call[0] as { type?: string })?.type === 'metrics',
    ),
  ).toBe(false);

  const selector = screen.getByLabelText('Select camera');
  fireEvent.change(selector, { target: { value: '1' } });
  expect(camWorker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'select-display', index: 1 }),
  );

  // Minimize hides dialog without shutting down the active camera worker
  fireEvent.click(
    screen.getByRole('button', { name: 'Minimize camera window' }),
  );
  expect(onMinimize).toHaveBeenCalledWith(true);
  expect(camWorker.postMessage).not.toHaveBeenCalledWith(
    expect.objectContaining({ type: 'shutdown' }),
  );

  // Escape calls preventDefault and triggers minimize
  const esc = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  screen.getByRole('dialog').dispatchEvent(esc);
  expect(esc.defaultPrevented).toBe(true);
  expect(onMinimize).toHaveBeenCalledTimes(2);
  fireEvent.keyUp(window, { key: 'Escape', code: 'Escape' });

  // Close stops worker, cancels grant, and returns dialog to idle
  const closeBtn = screen.getByRole('button', { name: 'Close camera window' });
  act(() => {
    closeBtn.focus();
  });
  fireEvent.click(closeBtn);
  expect(onClose).toHaveBeenCalledWith(true);
  expect(camWorker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'shutdown' }),
  );
  await waitFor(() =>
    expect(mockEndSession).toHaveBeenCalledWith('cam-grant-1'),
  );
  expect(onStatusChange).toHaveBeenLastCalledWith('idle');
  expect(
    screen.getAllByRole('button', { name: 'Connect camera' }).length,
  ).toBeGreaterThan(0);

  view.unmount();
});

test('认证表单阻断键盘冒泡、展示 cameraDenied 告警并在 Worker 崩溃后重试时重建 Worker', async () => {
  const { parentKeyDown } = await connectDialog();
  fireEvent.click(screen.getAllByRole('button', { name: 'Connect camera' })[1]);
  await waitFor(() => expect(createdWorkers).toHaveLength(1));
  const first = createdWorkers[0];
  first.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    audioDecoder: false,
    generation: 0,
  });
  await waitFor(() =>
    expect(first.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'connect' }),
    ),
  );

  first.emit({
    type: 'state',
    state: 'authenticating',
    generation: first.generation,
  });
  // Wrong password stays in authenticating and must surface inline role="alert"
  first.emit({
    type: 'error',
    code: 'password',
    generation: first.generation,
  });
  expect(screen.getByRole('alert').textContent).toBe('error.password');
  const pwdInput = screen.getByLabelText('Remote device password');
  expect(pwdInput.getAttribute('aria-invalid')).toBe('true');
  fireEvent.keyDown(pwdInput, { key: 'a', code: 'KeyA' });
  expect(parentKeyDown).not.toHaveBeenCalled();
  fireEvent.change(pwdInput, { target: { value: 'secret' } });
  expect(screen.queryByRole('alert')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
  expect(first.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'password', password: 'secret' }),
  );

  // 2FA form shows inline error alert and submits verification code
  first.emit({
    type: 'state',
    state: 'twoFactor',
    generation: first.generation,
  });
  first.emit({
    type: 'error',
    code: 'twoFactor',
    generation: first.generation,
  });
  expect(screen.getByRole('alert').textContent).toBe('error.twoFactor');
  const codeInput = screen.getByLabelText('Verification code');
  fireEvent.change(codeInput, { target: { value: '654321' } });
  fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
  expect(first.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: '2fa', code: '654321' }),
  );

  // Windows multi-session picker inside floating camera
  first.emit({
    type: 'state',
    state: 'connected',
    generation: first.generation,
  });
  first.emit({
    type: 'windows-sessions',
    info: {
      currentSid: 1,
      sessions: [
        { sid: 1, name: 'Console' },
        { sid: 2, name: 'RDP-Tcp#1' },
      ],
    },
    generation: first.generation,
  });
  fireEvent.click(screen.getByRole('button', { name: /RDP-Tcp#1/ }));
  expect(first.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'select-windows-session', sid: 2 }),
  );

  // Drop file onto floating camera window prevents browser navigation
  const dropEvent = new Event('drop', { bubbles: true, cancelable: true });
  Object.defineProperty(dropEvent, 'dataTransfer', {
    value: { types: ['Files'], files: [{}] },
  });
  screen.getByRole('dialog').dispatchEvent(dropEvent);
  expect(dropEvent.defaultPrevented).toBe(true);

  first.emit({
    type: 'state',
    state: 'failed',
    generation: first.generation,
  });
  first.emit({
    type: 'error',
    code: 'cameraDenied',
    generation: first.generation,
  });
  expect(screen.getByRole('alert').textContent).toBe('error.cameraDenied');

  // Simulate worker crash and verify Retry terminates old worker and connects replacement
  act(() => {
    first.onerror?.(new Event('error'));
  });
  expect(first.terminate).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(createdWorkers).toHaveLength(2));
  const second = createdWorkers[1];
  second.emit({
    type: 'ready',
    secureContext: true,
    videoDecoder: true,
    audioDecoder: false,
    generation: 0,
  });
  await waitFor(() =>
    expect(second.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'connect',
        id: '123456789',
        mode: 'camera',
      }),
    ),
  );
});

test('Worker 能力校验不支持（idle + unsupported）时状态为 idle 且展示错误告警', async () => {
  const { onStatusChange } = await connectDialog();
  fireEvent.click(screen.getAllByRole('button', { name: 'Connect camera' })[1]);
  await waitFor(() => expect(createdWorkers).toHaveLength(1));
  createdWorkers[0].emit({
    type: 'ready',
    secureContext: false,
    videoDecoder: false,
    audioDecoder: false,
    generation: 0,
  });
  expect(screen.getByRole('alert').textContent).toBe('error.unsupported');
  expect(onStatusChange).toHaveBeenLastCalledWith('idle');
  expect(screen.getByRole('button', { name: 'Connect camera' })).toBeTruthy();
});

test('长按 Escape 收起浮窗完整消费按下到释放且不向远端桌面 RemoteInput 泄漏按键，失焦时清理守卫', () => {
  const sendInput = jest.fn();
  function Harness() {
    const [open, setOpen] = React.useState(true);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    React.useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const input = new RemoteInput(
        canvas,
        { x: 0, y: 0, width: 1280, height: 720 },
        sendInput,
      );
      return () => input.dispose();
    }, []);
    const restoreCanvas = () => canvasRef.current?.focus();
    return React.createElement(
      'div',
      null,
      React.createElement('canvas', {
        ref: canvasRef,
        tabIndex: 0,
        'data-testid': 'desktop-canvas',
      }),
      React.createElement(
        'button',
        { type: 'button', onClick: () => setOpen(true) },
        'Reopen',
      ),
      React.createElement(FloatingCameraDialog, {
        open,
        visible: true,
        targetId: '123456789',
        configuration: CONFIG,
        account: 'user-1',
        onMinimize: (owned: boolean) => {
          setOpen(false);
          if (owned) restoreCanvas();
        },
        onClose: (owned: boolean) => {
          setOpen(false);
          if (owned) restoreCanvas();
        },
        onRestoreFocus: restoreCanvas,
        text,
      }),
    );
  }

  render(React.createElement(Harness));
  const canvas = screen.getByTestId('desktop-canvas');
  const minimizeBtn = screen.getByRole('button', {
    name: 'Minimize camera window',
  });
  expect(document.activeElement).toBe(minimizeBtn);

  // Initial Escape keydown hides dialog without prematurely focusing canvas
  fireEvent.keyDown(minimizeBtn, { key: 'Escape', code: 'Escape' });
  expect(
    document.querySelector('[data-camera-dialog]')?.hasAttribute('hidden'),
  ).toBe(true);
  expect(document.activeElement).not.toBe(canvas);

  // Held Escape repeats + keyup are completely swallowed; RemoteInput receives nothing
  fireEvent.keyDown(canvas, { key: 'Escape', code: 'Escape', repeat: true });
  fireEvent.keyDown(window, { key: 'Escape', code: 'Escape', repeat: true });
  expect(sendInput).not.toHaveBeenCalled();

  fireEvent.keyUp(window, { key: 'Escape', code: 'Escape' });
  expect(sendInput).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(canvas);

  // A subsequent fresh Escape press on the desktop canvas works normally
  fireEvent.keyDown(canvas, { key: 'Escape', code: 'Escape' });
  fireEvent.keyUp(canvas, { key: 'Escape', code: 'Escape' });
  expect(sendInput).toHaveBeenCalledTimes(2);

  // Window blur while holding Escape clears the guard without stealing focus
  sendInput.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Reopen' }));
  const minimizeAgain = screen.getByRole('button', {
    name: 'Minimize camera window',
  });
  fireEvent.keyDown(minimizeAgain, { key: 'Escape', code: 'Escape' });
  fireEvent(window, new Event('blur'));
  fireEvent.keyUp(window, { key: 'Escape', code: 'Escape' });
  expect(document.activeElement).not.toBe(canvas);
});

test('会话配额耗尽（HTTP 429）映射为 sessionLimit 且不误报网络中断或触发自动重连', async () => {
  mockCreateSession.mockRejectedValueOnce({ response: { status: 429 } });
  const { onStatusChange } = await connectDialog();
  fireEvent.click(screen.getAllByRole('button', { name: 'Connect camera' })[1]);
  await emitReadyWorker(0, false);

  await waitFor(() =>
    expect(screen.getByRole('alert').textContent).toBe('error.sessionLimit'),
  );
  expect(screen.queryByText(/Reconnecting/)).toBeNull();
  expect(onStatusChange).toHaveBeenLastCalledWith('idle');
});

test('浮窗隐藏时跳过 drawImage 但仍释放帧、回执 drawn:false 并保持首帧健康判断；恢复后正常绘制', async () => {
  const { rerenderProps, onStatusChange } = await connectDialog();
  fireEvent.click(screen.getAllByRole('button', { name: 'Connect camera' })[1]);
  const camWorker = await emitReadyWorker();
  camWorker.emit({
    type: 'state',
    state: 'connected',
    generation: camWorker.generation,
  });

  rerenderProps({ open: false });
  const hiddenClose = jest.fn();
  camWorker.emit({
    type: 'frame',
    frame: {
      displayWidth: 640,
      displayHeight: 480,
      close: hiddenClose,
    } as unknown as VideoFrame,
    displayGeneration: 0,
    generation: camWorker.generation,
  });
  expect(drawImage).not.toHaveBeenCalled();
  expect(hiddenClose).toHaveBeenCalledTimes(1);
  expect(camWorker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'rendered',
      displayGeneration: 0,
      drawn: false,
    }),
  );
  expect(onStatusChange).toHaveBeenLastCalledWith('live');

  rerenderProps({ open: true });
  const visibleClose = jest.fn();
  camWorker.emit({
    type: 'frame',
    frame: {
      displayWidth: 640,
      displayHeight: 480,
      close: visibleClose,
    } as unknown as VideoFrame,
    displayGeneration: 0,
    generation: camWorker.generation,
  });
  expect(drawImage).toHaveBeenCalledTimes(1);
  expect(visibleClose).toHaveBeenCalledTimes(1);
  expect(camWorker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'rendered',
      displayGeneration: 0,
      drawn: true,
    }),
  );
});

test('认证阶段切换在浮窗拥有焦点时衔接焦点且不抢占外部焦点；旧版加密说明点击浮窗其他位置可收起', async () => {
  const { onStatusChange } = await connectDialog();
  const externalBtn = document.createElement('button');
  document.body.appendChild(externalBtn);
  try {
    const centerConnectBtn = screen.getAllByRole('button', {
      name: 'Connect camera',
    })[1];
    act(() => centerConnectBtn.focus());
    fireEvent.click(centerConnectBtn);
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Cancel connection' }),
    );

    const camWorker = await emitReadyWorker();
    camWorker.emit({
      type: 'security',
      kxVersion: 0,
      generation: camWorker.generation,
    });
    camWorker.emit({
      type: 'state',
      state: 'authenticating',
      generation: camWorker.generation,
    });
    expect(onStatusChange).toHaveBeenLastCalledWith('awaitingAuth');
    const pwdInput = screen.getByLabelText('Remote device password');
    expect(document.activeElement).toBe(pwdInput);

    fireEvent.change(pwdInput, { target: { value: 'secret' } });
    fireEvent.keyDown(pwdInput, { key: 'Enter', code: 'Enter' });
    camWorker.emit({
      type: 'state',
      state: 'twoFactor',
      generation: camWorker.generation,
    });
    expect(document.activeElement).toBe(
      screen.getByLabelText('Verification code'),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Legacy encryption' }));
    expect(screen.getByRole('note')).toBeTruthy();
    fireEvent.pointerDown(
      screen.getByRole('button', { name: 'Move camera window' }),
    );
    expect(screen.queryByRole('note')).toBeNull();

    act(() => externalBtn.focus());
    camWorker.emit({
      type: 'state',
      state: 'authenticating',
      generation: camWorker.generation,
    });
    expect(document.activeElement).toBe(externalBtn);
  } finally {
    externalBtn.remove();
  }
});
