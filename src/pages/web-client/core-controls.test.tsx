/** @jest-environment jsdom */
import '@/features/web-client/input/dom-test-encoding';
import { afterEach, describe, expect, jest, test } from '@jest/globals';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import React, { useRef } from 'react';
import {
  DEFAULT_INPUT_MAPPING,
  mapInput,
} from '@/features/web-client/input/mapping';
import { hbb } from '@/features/web-client/protocol';
import type { SessionCommand } from '@/features/web-client/worker/contract';
import { executeRemoteMacro, REMOTE_MACROS } from './remote-macros';
import {
  captureCanvasScreenshot,
  copyScreenshotBlob,
  triggerScreenshotDownload,
} from './screenshot';
import {
  readIslandDock,
  resolveDockSnap,
  useIslandDock,
} from './use-island-dock';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  jest.restoreAllMocks();
});

describe('remote-macros', () => {
  test('dispatches atomic raw-input events preserving remote key semantics without releasing held modifiers', () => {
    const dispatched: SessionCommand[] = [];
    const post = (cmd: SessionCommand) => dispatched.push(cmd);

    expect(REMOTE_MACROS.map((m) => m.id)).toEqual([
      'ctrlAltDel',
      'lockScreen',
      'taskManager',
      'showDesktop',
      'runDialog',
      'altTab',
      'printScreen',
      'metaKey',
      'fileExplorer',
      'closeWindow',
      'closeTab',
      'newTab',
    ]);

    executeRemoteMacro('ctrlAltDel', post);
    expect(dispatched).toHaveLength(1);
    expect(dispatched[0]).toEqual({
      type: 'raw-input',
      input: {
        keyEvent: {
          controlKey: hbb.ControlKey.CtrlAltDel,
          down: true,
          mode: hbb.KeyboardMode.Legacy,
        },
      },
    });

    dispatched.length = 0;
    executeRemoteMacro('lockScreen', post);
    expect(dispatched[0]).toEqual({
      type: 'raw-input',
      input: {
        keyEvent: {
          controlKey: hbb.ControlKey.LockScreen,
          down: true,
          mode: hbb.KeyboardMode.Legacy,
        },
      },
    });

    dispatched.length = 0;
    executeRemoteMacro('taskManager', post);
    expect(dispatched).toEqual([
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.Escape,
            press: true,
            mode: hbb.KeyboardMode.Legacy,
            modifiers: [hbb.ControlKey.Control, hbb.ControlKey.Shift],
          },
        },
      },
    ]);

    dispatched.length = 0;
    executeRemoteMacro('showDesktop', post);
    expect(dispatched).toEqual([
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            chr: 'd'.codePointAt(0),
            press: true,
            mode: hbb.KeyboardMode.Legacy,
            modifiers: [hbb.ControlKey.Meta],
          },
        },
      },
    ]);

    dispatched.length = 0;
    executeRemoteMacro('metaKey', post);
    executeRemoteMacro('fileExplorer', post);
    executeRemoteMacro('closeWindow', post);
    executeRemoteMacro('closeTab', post);
    executeRemoteMacro('newTab', post);
    expect(dispatched).toEqual([
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.Meta,
            down: true,
            mode: hbb.KeyboardMode.Legacy,
          },
        },
      },
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.Meta,
            down: false,
            mode: hbb.KeyboardMode.Legacy,
          },
        },
      },
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            chr: 'e'.codePointAt(0),
            press: true,
            mode: hbb.KeyboardMode.Legacy,
            modifiers: [hbb.ControlKey.Meta],
          },
        },
      },
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.F4,
            press: true,
            mode: hbb.KeyboardMode.Legacy,
            modifiers: [hbb.ControlKey.Alt],
          },
        },
      },
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            chr: 'w'.codePointAt(0),
            press: true,
            mode: hbb.KeyboardMode.Legacy,
            modifiers: [hbb.ControlKey.Control],
          },
        },
      },
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            chr: 't'.codePointAt(0),
            press: true,
            mode: hbb.KeyboardMode.Legacy,
            modifiers: [hbb.ControlKey.Control],
          },
        },
      },
    ]);

    dispatched.length = 0;
    executeRemoteMacro('runDialog', post);
    expect(dispatched).toEqual([
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            chr: 'r'.codePointAt(0),
            press: true,
            mode: hbb.KeyboardMode.Legacy,
            modifiers: [hbb.ControlKey.Meta],
          },
        },
      },
    ]);

    dispatched.length = 0;
    executeRemoteMacro('altTab', post);
    expect(dispatched).toEqual([
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.Tab,
            press: true,
            mode: hbb.KeyboardMode.Legacy,
            modifiers: [hbb.ControlKey.Alt],
          },
        },
      },
    ]);

    dispatched.length = 0;
    executeRemoteMacro('printScreen', post);
    expect(dispatched).toEqual([
      {
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.Snapshot,
            press: true,
            mode: hbb.KeyboardMode.Legacy,
          },
        },
      },
    ]);
  });

  test('remote macros preserve canonical Ctrl/Win semantics across page Ctrl/Command swap boundary', () => {
    const runThroughPageBoundary = (id: 'taskManager' | 'runDialog') => {
      const sent: hbb.IKeyEvent[] = [];
      const post = (command: SessionCommand) => {
        const mapped =
          command.type === 'input'
            ? mapInput(command.input, {
                ...DEFAULT_INPUT_MAPPING,
                swapControlCommand: true,
              })
            : command.type === 'raw-input'
              ? command.input
              : undefined;
        if (mapped?.keyEvent) sent.push(mapped.keyEvent);
      };
      executeRemoteMacro(id, post);
      return sent;
    };

    const taskKeys = runThroughPageBoundary('taskManager');
    expect(
      taskKeys.find(
        (key) => key.controlKey === hbb.ControlKey.Escape && key.press,
      )?.modifiers,
    ).toEqual([hbb.ControlKey.Control, hbb.ControlKey.Shift]);

    const runKeys = runThroughPageBoundary('runDialog');
    expect(
      runKeys.find((key) => key.chr === 'r'.codePointAt(0) && key.press)
        ?.modifiers,
    ).toEqual([hbb.ControlKey.Meta]);
  });
});

describe('screenshot utilities', () => {
  test('captureCanvasScreenshot guards empty/tainted canvases and formats safe filenames', async () => {
    const emptyCanvas = document.createElement('canvas');
    emptyCanvas.width = 0;
    emptyCanvas.height = 0;
    expect(await captureCanvasScreenshot(emptyCanvas, '123')).toBeUndefined();

    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    const origCreate = URL.createObjectURL;
    URL.createObjectURL = jest.fn(() => 'blob:mock-shot');
    try {
      canvas.toBlob = jest.fn(() => {
        throw new Error('SecurityError');
      });
      expect(await captureCanvasScreenshot(canvas, '123')).toBeUndefined();

      const fakeBlob = new Blob(['png'], { type: 'image/png' });
      canvas.toBlob = jest.fn((cb: BlobCallback) => {
        // Simulate async display reset while encoding — snapshot dimensions stay intact
        canvas.width = 0;
        canvas.height = 0;
        cb(fakeBlob);
      });
      const shot = await captureCanvasScreenshot(canvas, '123 456/bad');
      expect(shot).toBeDefined();
      expect(shot?.previewUrl).toBe('blob:mock-shot');
      expect(shot?.width).toBe(1920);
      expect(shot?.height).toBe(1080);
      expect(shot?.fileName).toMatch(/^rustdesk-123456bad-\d{8}-\d{6}\.png$/);

      const clickSpy = jest
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => {});
      if (shot) triggerScreenshotDownload(shot);
      expect(clickSpy).toHaveBeenCalledTimes(1);
    } finally {
      URL.createObjectURL = origCreate;
    }
  });

  test('copyScreenshotBlob returns false when ClipboardItem or clipboard.write is unavailable', async () => {
    const blob = new Blob(['png'], { type: 'image/png' });
    expect(await copyScreenshotBlob(blob)).toBe(false);
  });
});

describe('use-island-dock', () => {
  test('resolveDockSnap snaps to top, left, right edges while prioritizing top corner clearance', () => {
    const bounds = { left: 0, top: 0, width: 1200, height: 800 };
    expect(resolveDockSnap(600, 20, bounds)).toEqual({
      edge: 'top',
      offset: 0.5,
    });
    expect(resolveDockSnap(20, 400, bounds)).toEqual({
      edge: 'left',
      offset: 0.5,
    });
    expect(resolveDockSnap(1160, 600, bounds)).toEqual({
      edge: 'right',
      offset: 0.75,
    });
    // Near top-left corner (y <= topInset + 52) stays on top edge instead of flickering left
    expect(resolveDockSnap(10, 30, bounds)).toEqual({
      edge: 'top',
      offset: 0.1,
    });
    expect(resolveDockSnap(10, 80, bounds, 36)).toEqual({
      edge: 'top',
      offset: 0.1,
    });
    // Narrow container (<168px) does not let left edge steal right-side snaps
    const narrow = { left: 0, top: 0, width: 120, height: 600 };
    expect(resolveDockSnap(95, 300, narrow)).toEqual({
      edge: 'right',
      offset: 0.5,
    });
  });

  test('readIslandDock falls back cleanly on corrupt storage and clamps offsets', () => {
    expect(readIslandDock()).toEqual({ edge: 'top', offset: 0.5 });
    window.localStorage.setItem('rustdesk.webClient.islandDock', '{bad-json');
    expect(readIslandDock()).toEqual({ edge: 'top', offset: 0.5 });
    window.localStorage.setItem(
      'rustdesk.webClient.islandDock',
      JSON.stringify({ edge: 'right', offset: 2.5 }),
    );
    expect(readIslandDock()).toEqual({ edge: 'right', offset: 0.9 });
  });

  test('useIslandDock clamps vertical/horizontal bounds, persists only on pointerup, and releases on visibilitychange', () => {
    const originalPointer = window.PointerEvent;
    Object.defineProperty(window, 'PointerEvent', {
      configurable: true,
      value: MouseEvent,
    });
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem');
    let consumed = false;
    function Harness() {
      const ref = useRef<HTMLDivElement>(null);
      const dock = useIslandDock(ref, 36);
      return (
        <div
          data-testid="parent"
          style={{ width: 1000, height: 720 }}
          ref={(el) => {
            if (el) {
              el.getBoundingClientRect = () =>
                ({
                  left: 0,
                  top: 0,
                  width: 1000,
                  height: 720,
                }) as DOMRect;
            }
          }}
        >
          <div
            ref={(el) => {
              ref.current = el;
              if (el) {
                el.getBoundingClientRect = () =>
                  ({
                    left: 0,
                    top: 0,
                    width: 48,
                    height: 240,
                  }) as DOMRect;
              }
            }}
            data-testid="dock"
            data-edge={dock.edge}
            style={dock.positionStyle}
          >
            <button
              type="button"
              data-testid="grip"
              {...dock.dragHandlers}
              onClick={() => {
                consumed = dock.consumeJustDragged();
              }}
            >
              grip
            </button>
            <button type="button" onClick={() => dock.setEdge('right')}>
              right
            </button>
            <button type="button" onClick={() => dock.nudge(0.1)}>
              nudge
            </button>
            <span data-testid="offset">{dock.offset.toFixed(2)}</span>
          </div>
        </div>
      );
    }

    try {
      render(<Harness />);
      const grip = screen.getByTestId('grip');
      const dock = screen.getByTestId('dock');
      expect(dock.getAttribute('data-edge')).toBe('top');

      // Drag near top-left below topInset+52 -> clamps top so 240px tall vertical island stays >= topInset+8
      fireEvent.pointerDown(grip, { button: 0, clientX: 500, clientY: 20 });
      fireEvent.pointerMove(grip, { clientX: 20, clientY: 96 });
      // No synchronous localStorage writes during pointermove
      expect(setItemSpy).not.toHaveBeenCalled();
      expect(dock.getAttribute('data-edge')).toBe('left');
      // topInset(36) + halfH(120) + margin(8) = 164px (top edge at 44px, never clipped off-screen!)
      expect(dock.style.top).toBe('164px');

      fireEvent.pointerUp(grip, { clientX: 20, clientY: 96 });
      expect(setItemSpy).toHaveBeenCalledTimes(1);

      fireEvent.click(grip);
      expect(consumed).toBe(true);
      fireEvent.click(grip);
      expect(consumed).toBe(false);

      // visibilitychange ends drag without persisting cancelled state
      setItemSpy.mockClear();
      fireEvent.pointerDown(grip, { button: 0, clientX: 20, clientY: 360 });
      fireEvent.pointerMove(grip, { clientX: 980, clientY: 360 });
      jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
      act(() => {
        fireEvent(document, new Event('visibilitychange'));
      });
      expect(setItemSpy).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: 'right' }));
      expect(dock.getAttribute('data-edge')).toBe('right');
      fireEvent.click(screen.getByRole('button', { name: 'nudge' }));
      expect(screen.getByTestId('offset').textContent).toBe('0.60');
    } finally {
      Object.defineProperty(window, 'PointerEvent', {
        configurable: true,
        value: originalPointer,
      });
    }
  });

  test('useIslandDock tracks delayed mounts, node replacements, and callback ref attachments with ResizeObserver', () => {
    const observers: MockResizeObserver[] = [];
    const originalObserver = globalThis.ResizeObserver;
    class MockResizeObserver implements ResizeObserver {
      readonly targets = new Set<Element>();
      disconnected = false;
      constructor(readonly callback: ResizeObserverCallback) {
        observers.push(this);
      }
      observe(target: Element) {
        this.targets.add(target);
      }
      unobserve(target: Element) {
        this.targets.delete(target);
      }
      disconnect() {
        this.disconnected = true;
        this.targets.clear();
      }
    }
    globalThis.ResizeObserver = MockResizeObserver;
    window.localStorage.setItem(
      'rustdesk.webClient.islandDock',
      JSON.stringify({ edge: 'top', offset: 0.9 }),
    );

    function RefObjectHarness({
      visible,
      generation = 1,
      selfWidth = 200,
    }: {
      visible: boolean;
      generation?: number;
      selfWidth?: number;
    }) {
      const ref = useRef<HTMLDivElement>(null);
      const dock = useIslandDock(ref, 36);
      return (
        <div
          ref={(el) => {
            if (el) {
              el.getBoundingClientRect = () =>
                ({ left: 0, top: 0, width: 500, height: 720 }) as DOMRect;
            }
          }}
        >
          {visible && (
            <div
              key={generation}
              data-testid="dock"
              ref={(el) => {
                ref.current = el;
                if (el) {
                  el.getBoundingClientRect = () =>
                    ({
                      left: 0,
                      top: 0,
                      width: selfWidth,
                      height: 40,
                    }) as DOMRect;
                }
              }}
              style={dock.positionStyle}
            />
          )}
        </div>
      );
    }

    function CallbackRefHarness({
      visible,
      selfWidth = 200,
    }: {
      visible: boolean;
      selfWidth?: number;
    }) {
      const dock = useIslandDock(undefined, 36);
      return (
        <div
          ref={(el) => {
            if (el) {
              el.getBoundingClientRect = () =>
                ({ left: 0, top: 0, width: 500, height: 720 }) as DOMRect;
            }
          }}
        >
          {visible && (
            <div
              data-testid="cb-dock"
              ref={(el) => {
                if (el) {
                  el.getBoundingClientRect = () =>
                    ({
                      left: 0,
                      top: 0,
                      width: selfWidth,
                      height: 40,
                    }) as DOMRect;
                }
                dock.setContainer(el);
              }}
              style={dock.positionStyle}
            />
          )}
        </div>
      );
    }

    try {
      const view = render(<RefObjectHarness visible={false} />);
      expect(observers).toHaveLength(0);

      view.rerender(<RefObjectHarness visible />);
      const firstNode = screen.getByTestId('dock');
      expect(firstNode.style.left).toBe('392px');
      expect(observers.at(-1)?.targets.has(firstNode)).toBe(true);

      const firstObserver = observers.at(-1);
      view.rerender(
        <RefObjectHarness visible generation={2} selfWidth={400} />,
      );
      const secondNode = screen.getByTestId('dock');
      expect(secondNode).not.toBe(firstNode);
      expect(firstObserver?.disconnected).toBe(true);
      expect(observers.at(-1)?.targets.has(secondNode)).toBe(true);
      expect(secondNode.style.left).toBe('292px');

      view.unmount();

      const cbView = render(<CallbackRefHarness visible={false} />);
      cbView.rerender(<CallbackRefHarness visible selfWidth={300} />);
      // 500px workspace, 300px island -> center at 342px keeps right edge at 492px
      expect(screen.getByTestId('cb-dock').style.left).toBe('342px');
    } finally {
      globalThis.ResizeObserver = originalObserver;
    }
  });

  test('useIslandDock preserves topInset clearance in compact viewports when vertical dock fits and centers when overflowing', () => {
    window.localStorage.setItem(
      'rustdesk.webClient.islandDock',
      JSON.stringify({ edge: 'left', offset: 0.32 }),
    );
    function CompactHarness({ parentH }: { parentH: number }) {
      const dock = useIslandDock(undefined, 36);
      return (
        <div
          ref={(el) => {
            if (el) {
              el.getBoundingClientRect = () =>
                ({ left: 0, top: 0, width: 1000, height: parentH }) as DOMRect;
            }
          }}
        >
          <div
            key={parentH}
            data-testid="compact-dock"
            ref={(el) => {
              if (el) {
                el.getBoundingClientRect = () =>
                  ({ left: 0, top: 0, width: 48, height: 240 }) as DOMRect;
              }
              dock.setContainer(el);
            }}
            style={dock.positionStyle}
          />
        </div>
      );
    }

    // parentH=300, selfH=240, topInset=36: fits inside [44..292], center clamps to 164px (top=44px, bottom=284px)
    const view = render(<CompactHarness parentH={300} />);
    expect(screen.getByTestId('compact-dock').style.top).toBe('164px');

    // parentH=200, selfH=240, topInset=36: cannot fit -> centers in usable range (36+200)/2 = 118px
    view.rerender(<CompactHarness parentH={200} />);
    expect(screen.getByTestId('compact-dock').style.top).toBe('118px');
  });
});
