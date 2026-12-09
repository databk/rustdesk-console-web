import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DisplayOptions,
  Resolution,
} from '@/features/web-client/core/display';
import type { ViewOptions } from '@/features/web-client/core/session';
import type { RemoteDisplay } from '@/features/web-client/input/input';
import type { Viewport } from '@/features/web-client/input/touch';
import { AudioPlayer } from '@/features/web-client/media/audio-player';
import { RemoteCursor } from '@/features/web-client/media/cursor';
import {
  type QualityReading,
  QualitySampler,
} from '@/features/web-client/media/quality-metrics';
import type { hbb } from '@/features/web-client/protocol';
import type {
  SessionCommand,
  WorkerEvent,
} from '@/features/web-client/worker/contract';
import {
  captureCanvasScreenshot,
  type CapturedScreenshot,
  copyScreenshotBlob,
} from '../screenshot';

export interface ScreenshotToastState {
  shot: CapturedScreenshot;
  copied: boolean;
}

const DEFAULT_VIEW_OPTIONS: ViewOptions = {
  quality: 'balanced',
  customQuality: 50,
  fps: 30,
  remoteCursor: true,
};

export function useSessionDisplayMedia({
  post,
  generation,
  displayEpoch,
  connected,
  visible,
  inputAllowed,
  configurationEnabled,
  id,
  setError,
  onBeforeDisplayAction,
  onReleaseInputForSwitch,
  onFrameRendered,
  pollMetrics = true,
  skipHiddenDraw = false,
}: {
  post: (command: SessionCommand, owner?: number) => void;
  generation: React.MutableRefObject<number>;
  displayEpoch: React.MutableRefObject<number>;
  connected: boolean;
  visible: boolean;
  inputAllowed: boolean;
  configurationEnabled: boolean;
  id: string;
  setError: (code: string) => void;
  onBeforeDisplayAction: () => void;
  onReleaseInputForSwitch: () => void;
  onFrameRendered?: () => void;
  pollMetrics?: boolean;
  skipHiddenDraw?: boolean;
}) {
  const [audioSupported, setAudioSupported] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const player = useRef<AudioPlayer | undefined>(undefined);
  const audioEpoch = useRef(0);

  const [qualityEnabled, setQualityEnabled] = useState(false);
  const [qualityReading, setQualityReading] = useState<QualityReading>({});
  const [qualityGeneration, setQualityGeneration] = useState(0);
  const qualitySampler = useRef(new QualitySampler());
  const qualityRequest = useRef(0);
  const drawnFrames = useRef(0);

  const [display, setDisplay] = useState<RemoteDisplay>();
  const [displays, setDisplays] = useState<hbb.IDisplayInfo[]>([]);
  const [selectedDisplay, setSelectedDisplay] = useState(0);
  const [displayReady, setDisplayReady] = useState(false);
  const [displayOptions, setDisplayOptions] = useState<DisplayOptions>();
  const [resolutionStatus, setResolutionStatus] = useState('');
  const resolutionRequest = useRef(0);
  const [resolutionPending, setResolutionPending] = useState(false);
  const [zoomCursor, setZoomCursor] = useState(false);
  const [cursorEmbedded, setCursorEmbedded] = useState(false);
  const cursorRenderer = useRef<RemoteCursor | undefined>(undefined);

  const [viewport, setViewport] = useState<Viewport>({ scale: 1, x: 0, y: 0 });
  const [viewStyle, setViewStyle] = useState<'fit' | 'original'>('fit');
  const [viewOptions, setViewOptions] =
    useState<ViewOptions>(DEFAULT_VIEW_OPTIONS);
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const [screenshotToast, setScreenshotToast] =
    useState<ScreenshotToastState>();
  const screenshotToastRef = useRef<ScreenshotToastState | undefined>(
    undefined,
  );
  screenshotToastRef.current = screenshotToast;
  const screenshotTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const screenshotEpoch = useRef(0);
  const switchingDisplay = useRef(false);
  const mountedRef = useRef(true);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<HTMLDivElement>(null);

  const clearScreenshotToast = useCallback(() => {
    ++screenshotEpoch.current;
    clearTimeout(screenshotTimer.current);
    screenshotTimer.current = undefined;
    setScreenshotToast((prev) => {
      if (prev) URL.revokeObjectURL(prev.shot.previewUrl);
      return undefined;
    });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimeout(screenshotTimer.current);
      if (screenshotToastRef.current) {
        URL.revokeObjectURL(screenshotToastRef.current.shot.previewUrl);
      }
    };
  }, []);

  const stopAudio = useCallback(() => {
    player.current?.dispose();
    player.current = undefined;
    setAudioEnabled(false);
  }, []);

  const resetQuality = useCallback(() => {
    ++qualityRequest.current;
    qualitySampler.current.reset();
    setQualityReading({});
    setQualityGeneration((prev) => prev + 1);
  }, []);

  const clearDisplay = useCallback(() => {
    const element = canvas.current;
    if (element) {
      element.getContext('2d')?.clearRect(0, 0, element.width, element.height);
      element.style.cursor = 'default';
    }
    if (pointer.current) pointer.current.style.display = 'none';
  }, []);

  const initCursorRenderer = useCallback(() => {
    if (canvas.current && pointer.current) {
      cursorRenderer.current = new RemoteCursor(
        canvas.current,
        pointer.current,
      );
    }
  }, []);

  const disposeCursorRenderer = useCallback(() => {
    cursorRenderer.current?.dispose();
    cursorRenderer.current = undefined;
  }, []);

  useEffect(() => {
    cursorRenderer.current?.observe(connected && visible);
    return () => cursorRenderer.current?.observe(false);
  }, [connected, visible, configurationEnabled]);

  useEffect(() => {
    cursorRenderer.current?.configure(
      connected && displayReady ? display : undefined,
      zoomCursor,
      viewOptions.remoteCursor,
      cursorEmbedded,
    );
  }, [
    connected,
    displayReady,
    display,
    zoomCursor,
    viewOptions.remoteCursor,
    cursorEmbedded,
    viewport,
    viewStyle,
  ]);

  useEffect(() => {
    if (!pollMetrics || !connected || !configurationEnabled) {
      resetQuality();
      return;
    }
    let timer: ReturnType<typeof setInterval> | undefined;
    const poll = () =>
      post({ type: 'metrics', request: ++qualityRequest.current });
    const visibleCheck = () => {
      clearInterval(timer);
      timer = undefined;
      resetQuality();
      if (!document.hidden) {
        poll();
        timer = setInterval(poll, 1000);
      }
    };
    visibleCheck();
    document.addEventListener('visibilitychange', visibleCheck);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibleCheck);
      resetQuality();
    };
  }, [pollMetrics, connected, configurationEnabled, post, resetQuality]);

  const toggleAudio = async () => {
    if (audioEnabled) {
      stopAudio();
      post({ type: 'audio', enabled: false });
      return;
    }
    const epoch = generation.current;
    player.current?.dispose();
    const next = new AudioPlayer();
    player.current = next;
    try {
      await next.start();
      if (generation.current !== epoch || player.current !== next) {
        next.dispose();
        return;
      }
      next.volume(muted ? 0 : volume);
      setAudioEnabled(true);
      post({ type: 'audio', enabled: true });
    } catch {
      if (generation.current === epoch && player.current === next) {
        stopAudio();
        setError('audio');
      } else next.dispose();
    }
  };

  const setAudioMuted = (value: boolean) => {
    setMuted(value);
    player.current?.volume(value ? 0 : volume);
  };

  const setAudioVolume = (value: number) => {
    setVolume(value);
    player.current?.volume(muted ? 0 : value);
  };

  const adjustView = (
    nextMode: 'fit' | 'original',
    scale = 1,
    syncTouch?: (next: Viewport) => void,
  ) => {
    onBeforeDisplayAction();
    setViewStyle(nextMode);
    const next = { scale, x: 0, y: 0 };
    setViewport(next);
    syncTouch?.(next);
  };

  const updateViewOptions = (change: Partial<ViewOptions>) => {
    const options = { ...viewOptions, ...change };
    setViewOptions(options);
    post({ type: 'view-options', options });
    if (!options.remoteCursor && pointer.current)
      pointer.current.style.display = 'none';
  };

  const changeResolution = (value: Resolution) => {
    if (
      !connected ||
      !inputAllowed ||
      resolutionPending ||
      !displayOptions?.supported ||
      !displayReady
    )
      return;
    onBeforeDisplayAction();
    setResolutionPending(true);
    setResolutionStatus('pending');
    post({
      type: 'change-resolution',
      request: ++resolutionRequest.current,
      display: selectedDisplay,
      width: value.width,
      height: value.height,
      displayGeneration: displayEpoch.current,
    });
  };

  const selectDisplay = (index: number) => {
    if (index === selectedDisplay && !switchingDisplay.current) return;
    switchingDisplay.current = true;
    onReleaseInputForSwitch();
    setDisplayReady(false);
    clearDisplay();
    post({ type: 'select-display', index });
  };

  const handleScreenshot = async () => {
    if (!canvas.current || !connected || !displayReady) return;
    const epoch = generation.current;
    const shotEpoch = screenshotEpoch.current;
    const shot = await captureCanvasScreenshot(canvas.current, id);
    if (!shot) return;
    if (
      !mountedRef.current ||
      generation.current !== epoch ||
      screenshotEpoch.current !== shotEpoch
    ) {
      URL.revokeObjectURL(shot.previewUrl);
      return;
    }
    const copied = await copyScreenshotBlob(shot.blob);
    if (
      !mountedRef.current ||
      generation.current !== epoch ||
      screenshotEpoch.current !== shotEpoch
    ) {
      URL.revokeObjectURL(shot.previewUrl);
      return;
    }
    clearScreenshotToast();
    setScreenshotToast({ shot, copied });
    screenshotTimer.current = setTimeout(() => {
      screenshotTimer.current = undefined;
      setScreenshotToast((prev) => {
        if (prev?.shot !== shot) return prev;
        URL.revokeObjectURL(prev.shot.previewUrl);
        return undefined;
      });
    }, 6500);
  };

  const applyPeerDisplay = (peer: hbb.IPeerInfo) => {
    switchingDisplay.current = false;
    const remote = peer.displays?.[peer.currentDisplay || 0];
    if (!remote) {
      setDisplay(undefined);
      setDisplays([]);
      setSelectedDisplay(0);
      setDisplayReady(false);
      clearDisplay();
      return true;
    }
    setDisplay({
      x: remote.x || 0,
      y: remote.y || 0,
      width: remote.width || 0,
      height: remote.height || 0,
    });
    setCursorEmbedded(!!remote.cursorEmbedded);
    setDisplays(peer.displays || []);
    setSelectedDisplay(peer.currentDisplay || 0);
    setDisplayReady(false);
    return true;
  };

  const enterDisplayTransition = useCallback(() => {
    switchingDisplay.current = false;
    setDisplay(undefined);
    setDisplays([]);
    setDisplayReady(false);
    setDisplayOptions(undefined);
    setResolutionPending(false);
    setResolutionStatus('');
    cursorRenderer.current?.clear();
    clearDisplay();
    resetQuality();
  }, [clearDisplay, resetQuality]);

  const resetOnDisconnect = () => {
    switchingDisplay.current = false;
    clearScreenshotToast();
    cursorRenderer.current?.clear();
    setDisplayOptions(undefined);
    setResolutionPending(false);
    setResolutionStatus('');
    setZoomCursor(false);
    resetQuality();
    stopAudio();
    setDisplay(undefined);
    setDisplayReady(false);
    setDisplays([]);
    setViewStyle('fit');
    setViewOptions(DEFAULT_VIEW_OPTIONS);
    clearDisplay();
  };

  const resetOnConnect = () => {
    switchingDisplay.current = false;
    clearScreenshotToast();
    resetQuality();
    drawnFrames.current = 0;
    displayEpoch.current = 0;
    setViewport({ scale: 1, x: 0, y: 0 });
    cursorRenderer.current?.clear();
    setZoomCursor(false);
    setResolutionPending(false);
    setResolutionStatus('');
    setDisplayOptions(undefined);
    setViewStyle('fit');
    setViewOptions(DEFAULT_VIEW_OPTIONS);
    setDisplay(undefined);
    setDisplayReady(false);
    setDisplays([]);
  };

  const resetOnStateNotConnected = () => {
    setResolutionPending(false);
    setResolutionStatus('');
    setDisplayOptions(undefined);
    resetQuality();
  };

  const resetOnSessionEnded = () => {
    clearScreenshotToast();
    stopAudio();
    cursorRenderer.current?.clear();
    clearDisplay();
  };

  const handleMediaWorkerEvent = (
    message: WorkerEvent,
    acceptsFrames: boolean,
    instance: Worker,
    onReleaseModifiers: () => void,
  ): boolean => {
    if (message.type === 'display') {
      switchingDisplay.current = false;
      resetQuality();
      onReleaseModifiers();
      displayEpoch.current = message.displayGeneration;
      setSelectedDisplay(message.display.display || 0);
      setDisplayReady(false);
      clearDisplay();
      const remote = message.display;
      if (!remote) return true;
      setDisplay({
        x: remote.x || 0,
        y: remote.y || 0,
        width: remote.width || 0,
        height: remote.height || 0,
      });
      setCursorEmbedded(!!remote.cursorEmbedded);
      return true;
    }
    if (message.type === 'display-options') {
      if (message.displayGeneration === displayEpoch.current)
        setDisplayOptions(message.options);
      return true;
    }
    if (message.type === 'resolution-status') {
      if (message.request === resolutionRequest.current) {
        setResolutionPending(message.status === 'pending');
        setResolutionStatus(
          message.status === 'cancelled' ? '' : message.status,
        );
      }
      return true;
    }
    if (message.type === 'metrics') {
      if (
        !document.hidden &&
        acceptsFrames &&
        message.request === qualityRequest.current &&
        message.displayGeneration === displayEpoch.current
      ) {
        setQualityReading(
          qualitySampler.current.sample(
            performance.now(),
            drawnFrames.current,
            message,
          ),
        );
      }
      return true;
    }
    if (message.type === 'audio-reset') {
      audioEpoch.current = message.audioGeneration;
      player.current?.clear();
      return true;
    }
    if (message.type === 'audio-frame') {
      try {
        if (acceptsFrames && message.audioGeneration === audioEpoch.current)
          player.current?.play(message.pcm);
      } catch {
        stopAudio();
        post({ type: 'audio', enabled: false });
        setError('audio');
      } finally {
        post({
          type: 'audio-rendered',
          audioGeneration: message.audioGeneration,
        });
      }
      return true;
    }
    if (message.type === 'frame') {
      const frame: VideoFrame = message.frame;
      let drawn = false;
      if (
        !acceptsFrames ||
        message.displayGeneration !== displayEpoch.current
      ) {
        frame.close();
        return true;
      }
      setDisplayReady(true);
      const skippedHidden =
        skipHiddenDraw && (!visibleRef.current || document.hidden);
      try {
        if (!skippedHidden) {
          const element = canvas.current;
          if (element) {
            if (element.width !== frame.displayWidth)
              element.width = frame.displayWidth;
            if (element.height !== frame.displayHeight)
              element.height = frame.displayHeight;
            const context = element.getContext('2d', { alpha: false });
            if (context) {
              context.drawImage(frame, 0, 0);
              drawn = true;
              if (drawnFrames.current < Number.MAX_SAFE_INTEGER)
                ++drawnFrames.current;
            }
          }
        }
      } finally {
        frame.close();
        instance.postMessage({
          type: 'rendered',
          displayGeneration: message.displayGeneration,
          generation: message.generation,
          drawn,
        });
      }
      if (drawn || skippedHidden) onFrameRendered?.();
      return true;
    }
    if (message.type === 'cursor') {
      if (acceptsFrames) cursorRenderer.current?.receive(message.cursor);
      return true;
    }
    if (message.type === 'cursor-id') {
      if (acceptsFrames) cursorRenderer.current?.select(message.id);
      return true;
    }
    if (message.type === 'cursor-position') {
      if (acceptsFrames) cursorRenderer.current?.move(message.position);
      return true;
    }
    return false;
  };

  return {
    canvas,
    pointer,
    cursorRenderer,
    display,
    displays,
    selectedDisplay,
    displayReady,
    displayOptions,
    resolutionStatus,
    resolutionPending,
    zoomCursor,
    setZoomCursor,
    viewStyle,
    viewport,
    setViewport,
    viewportRef,
    viewOptions,
    audioSupported,
    setAudioSupported,
    audioEnabled,
    volume,
    muted,
    stopAudio,
    toggleAudio,
    setAudioMuted,
    setAudioVolume,
    qualityEnabled,
    setQualityEnabled,
    qualityReading,
    qualityGeneration,
    resetQuality,
    screenshotToast,
    clearScreenshotToast,
    handleScreenshot,
    clearDisplay,
    initCursorRenderer,
    disposeCursorRenderer,
    adjustView,
    updateViewOptions,
    changeResolution,
    selectDisplay,
    applyPeerDisplay,
    enterDisplayTransition,
    resetOnDisconnect,
    resetOnConnect,
    resetOnStateNotConnected,
    resetOnSessionEnded,
    handleMediaWorkerEvent,
    clearDisplayStateOnUnmount: () => {
      clearScreenshotToast();
      stopAudio();
      disposeCursorRenderer();
      setDisplay(undefined);
      setDisplayReady(false);
      setDisplays([]);
      clearDisplay();
    },
  };
}
