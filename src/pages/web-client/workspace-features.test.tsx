/** @jest-environment jsdom */
import '@/features/web-client/input/dom-test-encoding';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import React from 'react';
import { RestartConfirmModal } from './components/RestartConfirmModal';
import { SessionToolbar } from './toolbar';
import { formatBytes, formatDuration } from './types';
import { readIslandDock, resolveDockSnap } from './use-island-dock';

const less = jest.requireActual<{
  render(
    input: string,
    options: { filename: string },
  ): Promise<{ css: string }>;
}>('less');

const text = (_key: string, fallback: string) => fallback;

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

test('resolveDockSnap supports top horizontal drag and left/right vertical snap with clamped bounds', () => {
  const bounds = { left: 0, top: 0, width: 1200, height: 800 };

  expect(resolveDockSnap(600, 20, bounds)).toEqual({
    edge: 'top',
    offset: 0.5,
  });

  expect(resolveDockSnap(10, 20, bounds)).toEqual({
    edge: 'top',
    offset: 0.1,
  });

  expect(resolveDockSnap(40, 400, bounds)).toEqual({
    edge: 'left',
    offset: 0.5,
  });

  expect(resolveDockSnap(1160, 200, bounds)).toEqual({
    edge: 'right',
    offset: 0.25,
  });

  expect(resolveDockSnap(1190, 795, bounds)).toEqual({
    edge: 'right',
    offset: 0.9,
  });
});

test('SessionToolbar supports left/right vertical docking, persistence, and vertical arrow navigation', () => {
  const onDockEdgeChange = jest.fn();
  const view = render(
    <SessionToolbar
      text={text}
      onSelect={() => {}}
      onFiles={() => {}}
      onDisconnect={() => {}}
      onFullscreen={() => {}}
      onQuality={() => {}}
      fullscreen={false}
      connected
      busy={false}
      audio={false}
      fileAllowed
      dockEdgeOverride="left"
      onDockEdgeChange={onDockEdgeChange}
    >
      <span>panel</span>
    </SessionToolbar>,
  );

  const root = document.querySelector('[data-session-toolbar]') as HTMLElement;
  expect(root.getAttribute('data-dock-edge')).toBe('left');
  expect(readIslandDock().edge).toBe('left');

  fireEvent.click(screen.getByRole('button', { name: 'Show session menu' }));
  const pin = screen.getByRole('button', { name: 'Pin menu' });
  act(() => {
    pin.focus();
  });
  fireEvent.keyDown(pin, { key: 'ArrowDown' });
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Session' }),
  );
  fireEvent.keyDown(screen.getByRole('button', { name: 'Session' }), {
    key: 'ArrowUp',
  });
  expect(document.activeElement).toBe(pin);

  view.rerender(
    <SessionToolbar
      text={text}
      onSelect={() => {}}
      onFiles={() => {}}
      onDisconnect={() => {}}
      onFullscreen={() => {}}
      onQuality={() => {}}
      fullscreen={false}
      connected
      busy={false}
      audio={false}
      fileAllowed
      dockEdgeOverride="right"
      onDockEdgeChange={onDockEdgeChange}
    >
      <span>panel</span>
    </SessionToolbar>,
  );
  expect(root.getAttribute('data-dock-edge')).toBe('right');
  expect(readIslandDock().edge).toBe('right');
});

test('SessionToolbar drag to side edge with controlled dockEdgeOverride settles without bounce', () => {
  const originalPointerEvent = window.PointerEvent;
  Object.defineProperty(window, 'PointerEvent', {
    configurable: true,
    value: MouseEvent,
  });
  try {
    const onChangeSpy = jest.fn();
    function ControlledHost() {
      const [edge, setEdge] = React.useState<'top' | 'left' | 'right'>('top');
      return (
        <div
          style={{ width: 1200, height: 800 }}
          ref={(node) => {
            if (node) {
              node.getBoundingClientRect = () =>
                ({
                  left: 0,
                  top: 0,
                  right: 1200,
                  bottom: 800,
                  width: 1200,
                  height: 800,
                  x: 0,
                  y: 0,
                  toJSON: () => {},
                }) as DOMRect;
            }
          }}
        >
          <SessionToolbar
            text={text}
            onSelect={() => {}}
            onFiles={() => {}}
            onDisconnect={() => {}}
            onFullscreen={() => {}}
            onQuality={() => {}}
            fullscreen={false}
            connected
            busy={false}
            audio={false}
            fileAllowed
            dockEdgeOverride={edge}
            onDockEdgeChange={(next) => {
              onChangeSpy(next);
              setEdge(next);
            }}
          >
            <span>panel</span>
          </SessionToolbar>
        </div>
      );
    }
    render(<ControlledHost />);
    const root = document.querySelector(
      '[data-session-toolbar]',
    ) as HTMLElement;
    const grip = screen.getByRole('button', {
      name: 'Drag to move or dock toolbar',
    });
    expect(root.getAttribute('data-dock-edge')).toBe('top');

    fireEvent.pointerDown(grip, { button: 0, clientX: 600, clientY: 20 });
    fireEvent.pointerMove(grip, { clientX: 20, clientY: 360 });
    fireEvent.pointerUp(grip, { clientX: 20, clientY: 360 });

    expect(root.getAttribute('data-dock-edge')).toBe('left');
    expect(readIslandDock().edge).toBe('left');
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy).toHaveBeenCalledWith('left');
  } finally {
    Object.defineProperty(window, 'PointerEvent', {
      configurable: true,
      value: originalPointerEvent,
    });
  }
});

test('SessionToolbar ignores global Ctrl+Alt+Shift hotkey when inactive background tab', () => {
  render(
    <SessionToolbar
      active={false}
      text={text}
      onSelect={() => {}}
      onFiles={() => {}}
      onDisconnect={() => {}}
      onFullscreen={() => {}}
      onQuality={() => {}}
      fullscreen={false}
      connected
      busy={false}
      audio={false}
      fileAllowed
    >
      <span>panel</span>
    </SessionToolbar>,
  );
  const root = document.querySelector('[data-session-toolbar]') as HTMLElement;
  expect(root.getAttribute('data-expanded')).toBe('false');
  fireEvent.keyDown(window, {
    key: 'Shift',
    ctrlKey: true,
    altKey: true,
    shiftKey: true,
  });
  expect(root.getAttribute('data-expanded')).toBe('false');
});

test('RestartConfirmModal enforces two-step confirmation and full 3-second hold', () => {
  jest.useFakeTimers();
  try {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    const view = render(
      <RestartConfirmModal
        open
        deviceName="WIN-LAB"
        onCancel={onCancel}
        onConfirm={onConfirm}
        text={text}
      />,
    );

    expect(screen.getByText('WIN-LAB')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Continue to restart' }),
    );

    const holdBtn = screen.getByRole('button', {
      name: 'Hold 3 seconds to restart',
    });
    fireEvent.pointerDown(holdBtn, { button: 0, pointerType: 'mouse' });
    act(() => {
      jest.advanceTimersByTime(1200);
    });
    fireEvent.pointerUp(holdBtn);
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(
      screen.getByRole('button', { name: 'Continue to restart' }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'Continue to restart' }),
    );
    const holdAgain = screen.getByRole('button', {
      name: 'Hold 3 seconds to restart',
    });
    fireEvent.pointerDown(holdAgain, { button: 0, pointerType: 'mouse' });
    act(() => {
      jest.advanceTimersByTime(3050);
    });
    expect(onConfirm).toHaveBeenCalledTimes(1);

    view.rerender(
      <RestartConfirmModal
        open={false}
        deviceName="WIN-LAB"
        onCancel={onCancel}
        onConfirm={onConfirm}
        text={text}
      />,
    );
    view.rerender(
      <RestartConfirmModal
        open
        deviceName="WIN-LAB"
        onCancel={onCancel}
        onConfirm={onConfirm}
        text={text}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Continue to restart' }),
    ).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
});

test('formatBytes and formatDuration format human-readable bytes and durations', () => {
  expect(formatBytes(0)).toBe('0 B');
  expect(formatBytes(1536)).toBe('1.5 KiB');
  expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MiB');
  expect(formatBytes(undefined)).toBe('—');
  expect(formatDuration(5)).toBe('00:05');
  expect(formatDuration(125)).toBe('02:05');
  expect(formatDuration(3665)).toBe('1:01:05');
});

test('workspace.less and session-tools.less compile cleanly with intact CSS math and forward selectors', async () => {
  const workspacePath = path.resolve(__dirname, 'styles/workspace.less');
  const toolsPath = path.resolve(__dirname, 'session-tools.less');

  const workspaceOut = await less.render(
    fs.readFileSync(workspacePath, 'utf8'),
    {
      filename: workspacePath,
    },
  );
  const toolsOut = await less.render(fs.readFileSync(toolsPath, 'utf8'), {
    filename: toolsPath,
  });

  expect(workspaceOut.css).toContain('min(368px, calc(100% - 32px))');
  expect(workspaceOut.css).toMatch(
    /\.controlIsland\[data-dock-edge=['"]left['"]\]\s+\.toolbarPopover/,
  );
  expect(workspaceOut.css).toMatch(
    /\.controlIsland\[data-dock-edge=['"]right['"]\]\s+\.legacyPopover/,
  );
  expect(workspaceOut.css).toContain('.authForm .stageActions');
  expect(workspaceOut.css).toMatch(
    /\.dockVisualGroup\s+button\[aria-pressed=['"]true['"]\]\s+\.dockPreviewScreen/,
  );
  expect(toolsOut.css).toContain('.callAvatarRing');
  expect(toolsOut.css).toContain('.screenKeyboard');
});
