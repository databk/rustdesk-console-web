import { useCallback, useEffect, useRef, useState } from 'react';
import { IMAGE_LIMITS } from '@/features/web-client/clipboard/image';
import {
  RemoteClipboardSync,
  writeRemoteClipboard,
} from '@/features/web-client/clipboard/remote-sync';
import { MAX_TEXT_BYTES } from '@/features/web-client/clipboard/text';
import {
  type RemoteDisplay,
  RemoteInput,
} from '@/features/web-client/input/input';
import {
  type KeyboardLockState,
  RemoteKeyboardLock,
} from '@/features/web-client/input/keyboard-lock';
import {
  DEFAULT_INPUT_MAPPING,
  type InputMapping,
  mapControlKey,
} from '@/features/web-client/input/mapping';
import { shouldGuideShortcut } from '@/features/web-client/input/shortcut-guide';
import {
  RemoteTouch,
  type TouchMode,
  type Viewport,
} from '@/features/web-client/input/touch';
import type { RemoteCursor } from '@/features/web-client/media/cursor';
import { hbb } from '@/features/web-client/protocol';
import type {
  SessionCommand,
  WorkerEvent,
} from '@/features/web-client/worker/contract';
import type { ScreenKeyboardHandle } from '../screen-keyboard';
import type { TextFn } from '../types';
import {
  exceedsTextByteLimit,
  requestWorkspaceFullscreen,
  resolveInputCaptureInfo,
} from './session-control-feedback';

export type StickyModifierKey = 'Control' | 'Alt' | 'Meta' | 'Shift';

const STICKY_TO_CONTROL_KEY: Record<StickyModifierKey, hbb.ControlKey> = {
  Control: hbb.ControlKey.Control,
  Alt: hbb.ControlKey.Alt,
  Meta: hbb.ControlKey.Meta,
  Shift: hbb.ControlKey.Shift,
};

export const SHORTCUT_HINT_DISMISSED_KEY = 'webClient.shortcutHintDismissed';
const SHORTCUT_HINT_AUTO_DISMISS_MS = 8000;

function readShortcutHintDismissed(): boolean {
  try {
    return (
      globalThis.localStorage?.getItem(SHORTCUT_HINT_DISMISSED_KEY) === '1'
    );
  } catch {
    return false;
  }
}

function writeShortcutHintDismissed(): void {
  try {
    globalThis.localStorage?.setItem(SHORTCUT_HINT_DISMISSED_KEY, '1');
  } catch {
    // Ignore restricted storage environments.
  }
}

export function useSessionInputClipboard({
  post,
  generation,
  displayEpoch,
  inputMappingRef,
  screenKeyboardRef,
  surfaceRef,
  canvas,
  cursorRenderer,
  display,
  displayReady,
  connected,
  visible,
  inputAllowed,
  readOnly,
  permissions,
  configurationEnabled,
  setError,
  onCloseTool,
  onStopAudio,
  onEndCall,
  setViewport,
  viewportRef,
  text,
}: {
  post: (command: SessionCommand, owner?: number) => void;
  generation: React.MutableRefObject<number>;
  displayEpoch: React.MutableRefObject<number>;
  inputMappingRef: React.MutableRefObject<InputMapping>;
  screenKeyboardRef: React.RefObject<ScreenKeyboardHandle | null>;
  surfaceRef: React.RefObject<HTMLElement | null>;
  canvas: React.RefObject<HTMLCanvasElement | null>;
  cursorRenderer: React.MutableRefObject<RemoteCursor | undefined>;
  display?: RemoteDisplay;
  displayReady: boolean;
  connected: boolean;
  visible: boolean;
  inputAllowed: boolean;
  readOnly: boolean;
  permissions: { keyboard: boolean; clipboard: boolean };
  configurationEnabled: boolean;
  setError: (code: string) => void;
  onCloseTool: () => void;
  onStopAudio: () => void;
  onEndCall: () => void;
  setViewport: React.Dispatch<React.SetStateAction<Viewport>>;
  viewportRef: React.MutableRefObject<Viewport>;
  text: TextFn;
}) {
  const [keyboardLockState, setKeyboardLockState] =
    useState<KeyboardLockState>('idle');
  const keyboardLock = useRef<RemoteKeyboardLock | undefined>(undefined);
  const keyboardCaptureEnabledRef = useRef(false);
  const wasFullscreenRef = useRef(false);
  const [shortcutGuide, setShortcutGuide] = useState<number>();
  const shortcutGuideOwner = useRef<number | undefined>(undefined);
  const shortcutGuideShown = useRef<number | undefined>(undefined);
  const shortcutGuideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const [stickyModifiers, setStickyModifiers] = useState<StickyModifierKey[]>(
    [],
  );
  const stickyModifiersRef = useRef<StickyModifierKey[]>([]);
  stickyModifiersRef.current = stickyModifiers;

  const [clipboardFallback, setClipboardFallback] = useState(false);
  const [pasteStatus, setPasteStatus] = useState('');
  const pasteStatusRef = useRef('');
  const updatePasteStatus = useCallback((status: string) => {
    pasteStatusRef.current = status;
    setPasteStatus(status);
  }, []);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const [clipboardEnabled, setClipboardEnabled] = useState(true);
  const clipboardEnabledRef = useRef(true);
  const [inputMapping, setInputMapping] = useState<InputMapping>(
    DEFAULT_INPUT_MAPPING,
  );
  const [touchMode, setTouchMode] = useState<TouchMode>('pointer');
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const input = useRef<RemoteInput | undefined>(undefined);
  const touch = useRef<RemoteTouch | undefined>(undefined);
  const pasteEpoch = useRef(0);
  const readingPaste = useRef(false);
  const clipboardEpoch = useRef(0);
  const clipboardContext = useRef({
    enabled: false,
    connected: false,
    allowed: false,
  });
  clipboardContext.current = {
    enabled: configurationEnabled,
    connected,
    allowed: permissions.clipboard && clipboardEnabledRef.current && visible,
  };
  const clipboardSync = useRef<RemoteClipboardSync | undefined>(undefined);
  if (!clipboardSync.current) {
    clipboardSync.current = new RemoteClipboardSync(
      () =>
        clipboardContext.current.enabled &&
        clipboardContext.current.connected &&
        clipboardContext.current.allowed &&
        !document.hidden &&
        document.hasFocus(),
      writeRemoteClipboard,
      setClipboardFallback,
    );
  }
  const clearStickyModifiers = useCallback(() => {
    stickyModifiersRef.current = [];
    setStickyModifiers([]);
  }, []);

  const toggleStickyModifier = useCallback(
    (modifier: StickyModifierKey, refocusCanvas = false) => {
      setStickyModifiers((prev) => {
        const next = prev.includes(modifier)
          ? prev.filter((item) => item !== modifier)
          : [...prev, modifier];
        stickyModifiersRef.current = next;
        return next;
      });
      if (refocusCanvas && canvas.current && !document.hidden) {
        canvas.current.focus({ preventScroll: true });
      }
    },
    [canvas],
  );

  const releaseVirtualKeyboard = useCallback(
    () => screenKeyboardRef.current?.release(),
    [screenKeyboardRef],
  );

  const releaseModifiers = useCallback(() => {
    screenKeyboardRef.current?.release();
    clearStickyModifiers();
  }, [clearStickyModifiers, screenKeyboardRef]);
  const releaseInput = useCallback(() => input.current?.release(), []);
  const cancelTouch = useCallback(() => touch.current?.cancel(), []);
  const syncTouchViewport = useCallback(
    (next: Viewport) => touch.current?.setViewport(next),
    [],
  );

  const resetClipboard = useCallback(() => {
    clipboardSync.current?.reset();
    post({
      type: 'clipboard-context',
      clipboardGeneration: ++clipboardEpoch.current,
      enabled: clipboardEnabledRef.current,
    });
  }, [post]);

  const cancelPaste = useCallback(() => {
    ++pasteEpoch.current;
    readingPaste.current = false;
    updatePasteStatus('');
    post({ type: 'cancel-paste' });
  }, [post, updatePasteStatus]);

  const closeShortcutGuide = useCallback(() => {
    clearTimeout(shortcutGuideTimer.current);
    shortcutGuideTimer.current = undefined;
    shortcutGuideOwner.current = undefined;
    setShortcutGuide(undefined);
  }, []);

  const releaseKeyboardCapture = useCallback(() => {
    keyboardCaptureEnabledRef.current = false;
    keyboardLock.current?.release();
  }, []);

  // Release local input & keyboard capture cleanly when switched to background tab
  useEffect(() => {
    if (!visible) {
      releaseKeyboardCapture();
      input.current?.release();
      releaseModifiers();
      cancelPaste();
      onCloseTool();
    }
  }, [visible, releaseKeyboardCapture, releaseModifiers, cancelPaste]);

  useEffect(() => {
    if (
      !connected ||
      !visible ||
      !inputAllowed ||
      !displayReady ||
      !display ||
      !canvas.current
    )
      return;
    const handler = new RemoteInput(
      canvas.current,
      display,
      (value) => post({ type: 'input', input: value }),
      () => cursorRenderer.current?.localActivity(),
      undefined,
      {
        get: () =>
          stickyModifiersRef.current.map((key) =>
            mapControlKey(
              STICKY_TO_CONTROL_KEY[key],
              inputMappingRef.current.swapControlCommand,
            ),
          ),
        clear: clearStickyModifiers,
      },
    );
    input.current = handler;
    return () => {
      handler.dispose();
      input.current = undefined;
    };
  }, [
    connected,
    visible,
    inputAllowed,
    displayReady,
    display,
    post,
    clearStickyModifiers,
  ]);

  useEffect(() => {
    const element = canvas.current;
    if (
      !connected ||
      !visible ||
      !inputAllowed ||
      !displayReady ||
      !display ||
      !element
    ) {
      closeShortcutGuide();
      clearStickyModifiers();
      return;
    }
    const current = generation.current;
    const onKey = (event: KeyboardEvent) => {
      if (
        current !== generation.current ||
        document.hidden ||
        !document.hasFocus() ||
        event.target !== element ||
        document.activeElement !== element
      )
        return;
      if (
        document.fullscreenElement === surfaceRef.current ||
        shortcutGuideShown.current === current ||
        readShortcutHintDismissed() ||
        !shouldGuideShortcut(event)
      )
        return;
      // Forward the shortcut to the remote desktop without swallowing it;
      // surface a non-blocking, non-focus-stealing corner hint once per connection.
      shortcutGuideShown.current = current;
      shortcutGuideOwner.current = current;
      setShortcutGuide(current);
      clearTimeout(shortcutGuideTimer.current);
      shortcutGuideTimer.current = setTimeout(() => {
        if (shortcutGuideOwner.current !== current) return;
        const ownedFocus =
          document.activeElement instanceof Element &&
          !!document.activeElement.closest('[data-shortcut-guide]');
        const handler = input.current;
        closeShortcutGuide();
        if (ownedFocus) {
          queueMicrotask(() => {
            if (
              current === generation.current &&
              input.current === handler &&
              handler &&
              !document.hidden &&
              document.hasFocus() &&
              shortcutGuideOwner.current === undefined
            ) {
              canvas.current?.focus({ preventScroll: true });
            }
          });
        }
      }, SHORTCUT_HINT_AUTO_DISMISS_MS);
    };
    element.addEventListener('keydown', onKey, true);
    return () => element.removeEventListener('keydown', onKey, true);
  }, [
    connected,
    visible,
    inputAllowed,
    displayReady,
    display,
    surfaceRef,
    closeShortcutGuide,
    clearStickyModifiers,
  ]);

  useEffect(() => {
    const onFullscreenChange = () => {
      const workspace = surfaceRef.current;
      const isFullscreen =
        !!workspace && document.fullscreenElement === workspace;
      const wasFullscreen = wasFullscreenRef.current;
      wasFullscreenRef.current = isFullscreen;
      if (isFullscreen && !wasFullscreen) {
        closeShortcutGuide();
        if (
          connected &&
          visibleRef.current &&
          inputAllowed &&
          displayReady &&
          !workspace.querySelector('[data-tool-open="true"]')
        ) {
          const api = (
            navigator as Navigator & {
              keyboard?: { lock?: unknown; unlock?: unknown };
            }
          ).keyboard;
          if (api?.lock && api.unlock) {
            keyboardCaptureEnabledRef.current = true;
            keyboardLock.current?.activate();
          }
        }
      } else if (!isFullscreen && wasFullscreen) {
        keyboardCaptureEnabledRef.current = false;
      }
    };
    wasFullscreenRef.current =
      !!surfaceRef.current && document.fullscreenElement === surfaceRef.current;
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [connected, inputAllowed, displayReady, surfaceRef, closeShortcutGuide]);

  useEffect(() => {
    if (
      !connected ||
      !visible ||
      !inputAllowed ||
      !displayReady ||
      !canvas.current ||
      !surfaceRef.current
    )
      return;
    const lock = new RemoteKeyboardLock(
      canvas.current,
      surfaceRef.current,
      () => keyboardCaptureEnabledRef.current,
      (nextState) => {
        if (nextState === 'denied' || nextState === 'unsupported') {
          keyboardCaptureEnabledRef.current = false;
        }
        setKeyboardLockState(nextState);
      },
    );
    keyboardLock.current = lock;
    return () => {
      lock.dispose();
      keyboardLock.current = undefined;
    };
  }, [
    connected,
    visible,
    inputAllowed,
    displayReady,
    configurationEnabled,
    surfaceRef,
  ]);

  useEffect(() => {
    const element = canvas.current;
    if (!element || !connected || !visible || !displayReady) return;
    const paste = async (event: ClipboardEvent) => {
      event.preventDefault();
      if (readingPaste.current) return;
      if (!clipboardEnabledRef.current) return;
      if (!permissions.clipboard || !inputAllowed) {
        updatePasteStatus('denied');
        return;
      }
      input.current?.release();
      releaseModifiers();
      resetClipboard();
      const clipboard = event.clipboardData;
      const epoch = ++pasteEpoch.current;
      const current = generation.current;
      const screenEpoch = displayEpoch.current;
      const valid = () =>
        epoch === pasteEpoch.current &&
        current === generation.current &&
        screenEpoch === displayEpoch.current &&
        clipboardEnabledRef.current &&
        clipboardContext.current.allowed;
      readingPaste.current = true;
      try {
        const images = Array.from(clipboard?.items || []).filter(
          (item) => item.kind === 'file' && item.type.startsWith('image/'),
        );
        if (images.length) {
          const png = images
            .find((item) => item.type === 'image/png')
            ?.getAsFile();
          if (!png || png.size > IMAGE_LIMITS.encoded) throw new Error();
          const bytes = new Uint8Array(await png.arrayBuffer());
          if (valid()) {
            clipboardSync.current?.rememberLocal({ bytes });
            post({ type: 'paste', content: { bytes } });
          }
        } else {
          const value = clipboard?.getData('text/plain') || '';
          if (
            !value ||
            value.length > MAX_TEXT_BYTES ||
            new TextEncoder().encode(value).byteLength > MAX_TEXT_BYTES
          )
            throw new Error();
          if (valid()) {
            clipboardSync.current?.rememberLocal({ text: value });
            post({ type: 'paste', content: { text: value } });
          }
        }
      } catch {
        if (valid()) updatePasteStatus('failed');
      } finally {
        if (valid()) readingPaste.current = false;
      }
    };
    element.addEventListener('paste', paste);
    element.addEventListener('blur', cancelPaste);
    window.addEventListener('blur', cancelPaste);
    return () => {
      element.removeEventListener('paste', paste);
      element.removeEventListener('blur', cancelPaste);
      window.removeEventListener('blur', cancelPaste);
      cancelPaste();
    };
  }, [
    connected,
    visible,
    displayReady,
    display,
    permissions.clipboard,
    inputAllowed,
    post,
    releaseModifiers,
    resetClipboard,
    cancelPaste,
  ]);

  useEffect(() => {
    const pause = () => {
      if (document.hidden) {
        onEndCall();
        resetClipboard();
        cancelPaste();
        onStopAudio();
        post({ type: 'audio', enabled: false });
        input.current?.release();
        releaseModifiers();
      }
    };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, [
    onEndCall,
    onStopAudio,
    post,
    resetClipboard,
    cancelPaste,
    releaseModifiers,
  ]);

  useEffect(() => {
    if (
      !connected ||
      !visible ||
      !inputAllowed ||
      !displayReady ||
      !display ||
      !canvas.current
    )
      return;
    const handler = new RemoteTouch(
      canvas.current,
      display,
      (value) => post({ type: 'input', input: value }),
      touchMode,
      viewportRef.current,
      setViewport,
    );
    touch.current = handler;
    return () => {
      handler.dispose();
      touch.current = undefined;
    };
  }, [
    connected,
    visible,
    inputAllowed,
    displayReady,
    display,
    touchMode,
    post,
    setViewport,
  ]);

  useEffect(() => {
    const reset = () => {
      input.current?.release();
      releaseModifiers();
      setViewport({ scale: 1, x: 0, y: 0 });
      touch.current?.setViewport({ scale: 1, x: 0, y: 0 });
    };
    const blur = () => {
      releaseModifiers();
      resetClipboard();
    };
    const resize = () => {
      cancelPaste();
      reset();
    };
    window.addEventListener('orientationchange', reset);
    window.addEventListener('blur', blur);
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('orientationchange', reset);
      window.removeEventListener('blur', blur);
      window.removeEventListener('resize', resize);
    };
  }, [releaseModifiers, resetClipboard, cancelPaste, setViewport]);

  const captureShortcuts = (allowUnsupportedFullscreen = false) => {
    if (!connected || !inputAllowed || !displayReady) return;
    const api = (
      navigator as Navigator & {
        keyboard?: { lock?: unknown; unlock?: unknown };
      }
    ).keyboard;
    if ((!api?.lock || !api.unlock) && !allowUnsupportedFullscreen) {
      setKeyboardLockState('unsupported');
      return;
    }
    keyboardLock.current?.release();
    keyboardCaptureEnabledRef.current = true;
    onCloseTool();
    input.current?.release();
    const current = generation.current;
    const workspace = surfaceRef.current;
    const owner = input.current;
    const activationFocus = document.activeElement;
    if (!workspace || !owner) return;
    const focus = () => {
      if (current !== generation.current || input.current !== owner) return;
      const active = document.activeElement;
      if (
        current !== generation.current ||
        document.hidden ||
        !document.hasFocus() ||
        document.fullscreenElement !== workspace ||
        input.current !== owner ||
        workspace.querySelector('[data-tool-open="true"]') ||
        (active !== activationFocus &&
          active !== canvas.current &&
          active !== document.body)
      )
        return;
      canvas.current?.focus({ preventScroll: true });
      keyboardLock.current?.activate();
    };
    if (document.fullscreenElement === workspace) {
      queueMicrotask(focus);
      return;
    }
    try {
      const action = workspace.requestFullscreen?.();
      if (!action) {
        setError('fullscreen');
        return;
      }
      void action.then(focus).catch(() => {
        if (current === generation.current) setError('fullscreen');
      });
    } catch {
      if (current === generation.current) setError('fullscreen');
    }
  };

  const dismissShortcutGuide = (
    owner: number,
    enterFullscreen = false,
    rememberDismiss = false,
  ) => {
    if (
      owner !== generation.current ||
      shortcutGuideOwner.current !== owner ||
      !connected ||
      !inputAllowed ||
      !displayReady
    )
      return;
    if (rememberDismiss) writeShortcutHintDismissed();
    const active = document.activeElement;
    const handler = input.current;
    closeShortcutGuide();
    if (enterFullscreen) {
      captureShortcuts(true);
      return;
    }
    queueMicrotask(() => {
      if (
        owner !== generation.current ||
        input.current !== handler ||
        !handler ||
        document.hidden ||
        !document.hasFocus() ||
        shortcutGuideOwner.current !== undefined
      )
        return;
      if (
        document.activeElement === active ||
        document.activeElement === document.body
      )
        canvas.current?.focus({ preventScroll: true });
    });
  };

  const toggleClipboard = (enabled: boolean) => {
    clipboardEnabledRef.current = enabled;
    clipboardContext.current.allowed =
      permissions.clipboard && enabled && visible;
    cancelPaste();
    resetClipboard();
    setClipboardEnabled(enabled);
  };

  const updateInputMapping = (change: Partial<InputMapping>) => {
    cancelPaste();
    input.current?.release();
    touch.current?.cancel();
    releaseModifiers();
    const next = { ...inputMappingRef.current, ...change };
    inputMappingRef.current = next;
    setInputMapping(next);
  };

  const handleTouchModeChange = (next: TouchMode) => {
    input.current?.release();
    releaseModifiers();
    touch.current?.cancel();
    setTouchMode(next);
  };

  const pushClipboard = (value: string): boolean => {
    if (
      !value ||
      !connected ||
      !inputAllowed ||
      !permissions.clipboard ||
      !clipboardEnabledRef.current ||
      exceedsTextByteLimit(value)
    )
      return false;
    clipboardSync.current?.rememberLocal({ text: value });
    post({ type: 'clipboard-push', text: value });
    return true;
  };

  const pasteClipboardText = (value: string): boolean => {
    if (
      !value ||
      !connected ||
      !inputAllowed ||
      !displayReady ||
      !permissions.clipboard ||
      !clipboardEnabledRef.current ||
      readingPaste.current ||
      pasteStatusRef.current === 'sending' ||
      exceedsTextByteLimit(value)
    )
      return false;
    updatePasteStatus('sending');
    clipboardSync.current?.rememberLocal({ text: value });
    post({ type: 'paste', content: { text: value } });
    return true;
  };

  const typeText = (value: string): boolean => {
    const ok =
      !!value &&
      connected &&
      inputAllowed &&
      displayReady &&
      !exceedsTextByteLimit(value);
    if (ok) post({ type: 'text', text: value });
    return ok;
  };

  const toggleFullscreen = () => {
    const current = generation.current;
    const handler = input.current;
    requestWorkspaceFullscreen({
      surface: surfaceRef.current,
      canvas: canvas.current,
      canFocusCanvas: () =>
        visibleRef.current &&
        current === generation.current &&
        input.current === handler &&
        !!handler,
      onFocusReady: () => {
        canvas.current?.focus({ preventScroll: true });
        if (inputAllowed) {
          const api = (
            navigator as Navigator & {
              keyboard?: { lock?: unknown; unlock?: unknown };
            }
          ).keyboard;
          if (api?.lock && api.unlock) {
            keyboardCaptureEnabledRef.current = true;
            keyboardLock.current?.activate();
          }
        }
      },
      onError: () => {
        if (current === generation.current) setError('fullscreen');
      },
    });
  };

  const handleClipboardWorkerEvent = (message: WorkerEvent): boolean => {
    if (message.type === 'paste-status') {
      updatePasteStatus(message.status === 'cancelled' ? '' : message.status);
      return true;
    }
    if (message.type === 'image') {
      if (message.clipboardGeneration === clipboardEpoch.current)
        clipboardSync.current?.receive({ bytes: message.bytes });
      return true;
    }
    if (message.type === 'clipboard') {
      if (message.clipboardGeneration === clipboardEpoch.current)
        clipboardSync.current?.receive({ text: message.text });
      return true;
    }
    return false;
  };

  const { inputReason, captureState, captureMessage } = resolveInputCaptureInfo(
    {
      keyboardPermitted: permissions.keyboard,
      readOnly,
      keyboardLockState,
      text,
    },
  );

  return {
    clipboardEpoch,
    clipboardContext,
    clipboardSync,
    clipboardEnabled,
    clipboardEnabledRef,
    clipboardFallback,
    setClipboardFallback,
    pasteStatus,
    inputMapping,
    touchMode,
    keyboardOpen,
    setKeyboardOpen,
    shortcutGuide,
    shortcutGuideOwner,
    closeShortcutGuide,
    dismissShortcutGuide,
    captureShortcuts,
    toggleFullscreen,
    releaseKeyboardCapture,
    releaseInput,
    releaseModifiers,
    releaseVirtualKeyboard,
    stickyModifiers,
    toggleStickyModifier,
    clearStickyModifiers,
    cancelTouch,
    syncTouchViewport,
    resetClipboard,
    cancelPaste,
    toggleClipboard,
    updateInputMapping,
    handleTouchModeChange,
    pushClipboard,
    pasteClipboardText,
    typeText,
    handleClipboardWorkerEvent,
    inputReason,
    captureState,
    captureMessage,
    disposeInput: () => {
      input.current?.dispose();
      input.current = undefined;
    },
    resetShortcutGuideForConnect: () => {
      closeShortcutGuide();
      clearStickyModifiers();
      shortcutGuideShown.current = undefined;
      setKeyboardOpen(false);
      keyboardCaptureEnabledRef.current = false;
    },
    toggleCapture: () => {
      if (captureState === 'locked') {
        releaseKeyboardCapture();
      } else {
        captureShortcuts();
      }
    },
  };
}
