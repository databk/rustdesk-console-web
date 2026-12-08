import { CloseOutlined, SettingOutlined } from '@ant-design/icons';
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { TcpLabel, TcpValue } from '@/components/TcpCongestionInfo';
import type { WebRtcFallbackReason } from '@/features/web-client/core/session';
import type { RemoteDisplay } from '@/features/web-client/input/input';
import type { QualityReading } from '@/features/web-client/media/quality-metrics';
import type { WebRtcRouteInfo } from '@/features/web-client/worker/webrtc-bridge';
import { unavailableTcp } from '@/services/rustdesk-console/tcpObservation';
import {
  getWebClientSessionNetwork,
  type WebClientSessionNetwork,
} from '@/services/rustdesk-console/webClient';
import {
  fitQualityBox,
  type QualityBox,
  type QualityEdge,
  resizeQualityBox,
} from './quality-geometry';
import styles from './styles/quality-monitor.less';
import {
  formatTransportDetail,
  formatTransportFallback,
  resolveTransportTone,
} from './transport-display';
import { nextToolLayer } from './use-tool-window';

type SparkMetric = 'fps' | 'delay' | 'bitrate';
const HISTORY_LIMIT = 30;
const EMPTY_HISTORY = {
  fps: [] as number[],
  delay: [] as number[],
  bitrate: [] as number[],
};

function formatSparkValue(value: number, metric: SparkMetric): string {
  if (metric === 'bitrate') {
    return value >= 1
      ? `${value.toFixed(1)} Mbps`
      : `${(value * 1000).toFixed(0)} Kbps`;
  }
  return `${value.toFixed(1)} ${metric === 'delay' ? 'ms' : 'FPS'}`;
}

function formatSparkRange(values: number[], metric: SparkMetric): string {
  if (!values.length) return '—';
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  if (metric === 'bitrate') {
    if (hi < 1) {
      return `${(lo * 1000).toFixed(0)} – ${(hi * 1000).toFixed(0)} Kbps`;
    }
    return `${lo.toFixed(1)} – ${hi.toFixed(1)} Mbps`;
  }
  return `${lo.toFixed(1)} – ${hi.toFixed(1)} ${metric === 'delay' ? 'ms' : 'FPS'}`;
}

function Sparkline({
  values,
  color,
  metric,
}: {
  values: number[];
  color: string;
  metric: SparkMetric;
}) {
  const gradId = useId();
  const width = 280;
  const height = 44;
  const pad = 3;
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length < 2) {
    return (
      <svg
        className={styles.sparklineSvg}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line
          x1={pad}
          y1={height / 2}
          x2={width - pad}
          y2={height / 2}
          stroke={color}
          strokeOpacity="0.25"
          strokeDasharray="3 3"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }
  const hi = Math.max(...clean);
  const lo = Math.min(...clean);
  const rawSpan = hi - lo;
  const isFlat = rawSpan < 1e-6;
  const padVal = isFlat ? Math.max(Math.abs(hi) * 0.2, 1) : rawSpan * 0.15;
  const min = isFlat
    ? hi - padVal
    : lo >= 0
      ? Math.max(0, lo - padVal)
      : lo - padVal;
  const max = hi + padVal;
  const span = Math.max(max - min, 1e-6);
  const stepX = (width - pad * 2) / Math.max(1, HISTORY_LIMIT - 1);
  const startOffset = (HISTORY_LIMIT - clean.length) * stepX;
  const points = clean.map((v, idx) => {
    const x = pad + startOffset + idx * stepX;
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaPoints = [
    `${(pad + startOffset).toFixed(1)},${height - pad}`,
    ...points,
    `${(pad + startOffset + (clean.length - 1) * stepX).toFixed(1)},${height - pad}`,
  ].join(' ');
  return (
    <svg
      className={styles.sparklineSvg}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={formatSparkValue(clean[clean.length - 1], metric)}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      <line
        x1={pad}
        y1={height * 0.33}
        x2={width - pad}
        y2={height * 0.33}
        stroke="currentColor"
        strokeOpacity="0.07"
        strokeDasharray="2 3"
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={pad}
        y1={height * 0.67}
        x2={width - pad}
        y2={height * 0.67}
        stroke="currentColor"
        strokeOpacity="0.07"
        strokeDasharray="2 3"
        vectorEffect="non-scaling-stroke"
      />
      <polygon points={areaPoints} fill={`url(#${gradId})`} />
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function QualityMonitor({
  reading,
  display,
  ready,
  sessionGuid,
  sampleGeneration = 0,
  transport,
  webrtcRoute,
  transportFallback,
  onClose,
  text,
  format,
}: {
  reading: QualityReading;
  display?: RemoteDisplay;
  ready: boolean;
  sessionGuid?: string;
  sampleGeneration?: number;
  transport?: 'webrtc' | 'relay';
  webrtcRoute?: WebRtcRouteInfo;
  transportFallback?: WebRtcFallbackReason;
  onClose: () => void;
  text: (key: string, fallback: string) => string;
  format?: { codec: string; chroma?: string };
}) {
  const panel = useRef<HTMLElement | null>(null);
  const [box, setBox] = useState<QualityBox>();
  const currentBox = useRef<QualityBox | undefined>(undefined);
  const gesture = useRef<
    | {
        id: number;
        x: number;
        y: number;
        box: QualityBox;
        edge?: QualityEdge;
        target: HTMLButtonElement;
      }
    | undefined
  >(undefined);
  const [settings, setSettings] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [serverNetwork, setServerNetwork] = useState<WebClientSessionNetwork>();
  const [opacity, setOpacity] = useState(88);
  const [layer, setLayer] = useState(nextToolLayer);
  const [sparkMetric, setSparkMetric] = useState<SparkMetric>('fps');
  const displayKey = display
    ? `${display.x},${display.y},${display.width}x${display.height}`
    : '';
  const historyKey = `${sessionGuid ?? ''}::${sampleGeneration}::${displayKey}`;
  const [historyState, setHistoryState] = useState<{
    key: string;
    data: typeof EMPTY_HISTORY;
  }>({ key: historyKey, data: EMPTY_HISTORY });

  useEffect(() => {
    const isEmptyReading =
      reading.fps === undefined &&
      reading.delay === undefined &&
      reading.videoBitrate === undefined;
    const fps = Number.isFinite(reading.fps) ? reading.fps : undefined;
    const delay = Number.isFinite(reading.delay) ? reading.delay : undefined;
    const bitrate = Number.isFinite(reading.videoBitrate)
      ? reading.videoBitrate
      : undefined;
    const hasSample =
      fps !== undefined || delay !== undefined || bitrate !== undefined;
    setHistoryState((prev) => {
      if (isEmptyReading) {
        return prev.key === historyKey &&
          prev.data.fps.length === 0 &&
          prev.data.delay.length === 0 &&
          prev.data.bitrate.length === 0
          ? prev
          : { key: historyKey, data: EMPTY_HISTORY };
      }
      const base = prev.key === historyKey ? prev.data : EMPTY_HISTORY;
      if (!hasSample) {
        return prev.key === historyKey
          ? prev
          : { key: historyKey, data: EMPTY_HISTORY };
      }
      return {
        key: historyKey,
        data: {
          fps:
            fps !== undefined
              ? [...base.fps.slice(-(HISTORY_LIMIT - 1)), fps]
              : base.fps,
          delay:
            delay !== undefined
              ? [...base.delay.slice(-(HISTORY_LIMIT - 1)), delay]
              : base.delay,
          bitrate:
            bitrate !== undefined
              ? [
                  ...base.bitrate.slice(-(HISTORY_LIMIT - 1)),
                  bitrate / 1_000_000,
                ]
              : base.bitrate,
        },
      };
    });
  }, [reading, historyKey]);

  const history =
    historyState.key === historyKey ? historyState.data : EMPTY_HISTORY;

  const isWebRtc = transport === 'webrtc';
  const transportTone = resolveTransportTone(transport);
  const transportDetail = transport
    ? formatTransportDetail(transport, webrtcRoute, text)
    : '—';
  const fallbackDetail =
    transport === 'relay'
      ? formatTransportFallback(transportFallback, text)
      : undefined;

  useEffect(() => {
    setServerNetwork(undefined);
    if (!diagnosticsOpen || !ready || !sessionGuid || isWebRtc) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const value = await getWebClientSessionNetwork(sessionGuid, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setServerNetwork(value);
      } catch {
        if (!controller.signal.aborted)
          setServerNetwork({
            api_version: 1,
            session_guid: sessionGuid,
            entry: unavailableTcp('connection', 'source_unavailable'),
            relay: unavailableTcp('connection', 'source_unavailable'),
          });
      } finally {
        if (!controller.signal.aborted)
          timer = setTimeout(() => {
            void load();
          }, 30000);
      }
    };
    void load();
    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [diagnosticsOpen, ready, sessionGuid, isWebRtc]);

  const bounds = () => {
    const rect = panel.current?.parentElement?.getBoundingClientRect();
    return rect && rect.width > 0 && rect.height > 0
      ? { width: rect.width, height: rect.height }
      : undefined;
  };
  const update = (next: QualityBox) => {
    currentBox.current = next;
    setBox(next);
  };
  const finish = useCallback(() => {
    const active = gesture.current;
    gesture.current = undefined;
    if (active?.target.hasPointerCapture?.(active.id))
      active.target.releasePointerCapture(active.id);
  }, []);

  useEffect(() => {
    const clampPanel = () => {
      finish();
      const rect = panel.current?.parentElement?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const initial = currentBox.current ?? {
        x: rect.width - 364,
        y: rect.height - 376,
        width: 348,
        height: 360,
      };
      const next = fitQualityBox(initial, rect);
      currentBox.current = next;
      setBox(next);
    };
    const visibility = () => {
      if (document.hidden) finish();
    };
    clampPanel();
    window.addEventListener('resize', clampPanel);
    window.addEventListener('blur', finish);
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('fullscreenchange', clampPanel);
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(clampPanel);
    if (panel.current?.parentElement)
      observer?.observe(panel.current.parentElement);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', clampPanel);
      window.removeEventListener('blur', finish);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('fullscreenchange', clampPanel);
      finish();
    };
  }, [finish]);

  const begin = (
    event: React.PointerEvent<HTMLButtonElement>,
    edge?: QualityEdge,
  ) => {
    if (event.button !== 0 || !currentBox.current) return;
    event.preventDefault();
    event.stopPropagation();
    finish();
    setLayer(nextToolLayer());
    event.currentTarget.focus({ preventScroll: true });
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      box: currentBox.current,
      edge,
      target: event.currentTarget,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const end = (event: React.PointerEvent) => {
    if (gesture.current?.id === event.pointerId) finish();
  };
  const move = (event: React.PointerEvent) => {
    const active = gesture.current;
    const area = bounds();
    if (!active || active.id !== event.pointerId || !area) return;
    event.preventDefault();
    event.stopPropagation();
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    update(
      active.edge
        ? resizeQualityBox(active.box, active.edge, dx, dy, area)
        : fitQualityBox(
            { ...active.box, x: active.box.x + dx, y: active.box.y + dy },
            area,
          ),
    );
  };
  const keyboard = (event: React.KeyboardEvent, edge?: QualityEdge) => {
    const area = bounds();
    const current = currentBox.current;
    if (
      !area ||
      !current ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    const step = event.shiftKey ? 1 : 10;
    const dx =
      event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
    const dy =
      event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
    update(
      edge
        ? resizeQualityBox(current, edge, dx, dy, area)
        : fitQualityBox(
            { ...current, x: current.x + dx, y: current.y + dy },
            area,
          ),
    );
  };

  const rate = Number.isFinite(reading.videoBitrate)
    ? reading.videoBitrate
    : undefined;
  const bitrate =
    rate === undefined
      ? '—'
      : rate >= 1_000_000
        ? `${(rate / 1_000_000).toFixed(2)} Mbps`
        : `${(rate / 1000).toFixed(1)} Kbps`;

  const delayVal = Number.isFinite(reading.delay) ? reading.delay : undefined;
  const fpsVal = Number.isFinite(reading.fps) ? reading.fps : undefined;
  const delayHealth =
    delayVal === undefined
      ? undefined
      : delayVal <= 60
        ? 'good'
        : delayVal <= 150
          ? 'warn'
          : 'bad';

  const activeSeries = history[sparkMetric];
  const sparkColor =
    sparkMetric === 'delay'
      ? 'var(--wc-warning)'
      : sparkMetric === 'bitrate'
        ? 'var(--wc-accent)'
        : 'var(--wc-success)';

  return (
    <aside
      ref={panel}
      className={styles.qualityMonitor}
      data-quality-monitor
      aria-label={text('qualityMonitor', 'Quality monitor')}
      style={
        {
          zIndex: layer,
          ...(box
            ? {
                left: box.x,
                top: box.y,
                width: box.width,
                height: box.height,
                right: 'auto',
                bottom: 'auto',
              }
            : {}),
          '--wc-hud-alpha': String(opacity / 100),
        } as React.CSSProperties
      }
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onPointerDown={(event) => {
        event.stopPropagation();
        setLayer(nextToolLayer());
      }}
      onFocus={() => setLayer(nextToolLayer())}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className={styles.qualityHeader}>
        <button
          type="button"
          className={styles.qualityDrag}
          aria-label={text('qualityMove', 'Move quality monitor')}
          onPointerDown={(event) => begin(event)}
          onKeyDown={(event) => keyboard(event)}
        >
          {ready && (
            <span className={styles.qualityLiveDot} aria-hidden="true" />
          )}
          <strong>{text('qualityMonitor', 'Quality monitor')}</strong>
        </button>
        <button
          type="button"
          aria-label={text('qualitySettings', 'Monitor settings')}
          aria-expanded={settings}
          onClick={() => setSettings(!settings)}
        >
          <SettingOutlined />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={text('qualityClose', 'Close quality monitor')}
        >
          <CloseOutlined />
        </button>
      </div>
      <div className={styles.qualityContent}>
        {settings && (
          <label className={styles.qualityOpacity}>
            <span>{text('qualityOpacity', 'Background opacity')}</span>
            <output>{opacity}%</output>
            <input
              type="range"
              min={35}
              max={100}
              step={1}
              value={opacity}
              style={
                {
                  '--wc-slider-pct': `${Math.max(0, Math.min(100, ((opacity - 35) / 65) * 100)).toFixed(1)}%`,
                } as React.CSSProperties
              }
              aria-label={text('qualityOpacity', 'Background opacity')}
              onChange={(event) => setOpacity(Number(event.target.value))}
            />
          </label>
        )}

        <div className={styles.qualityKpiGrid}>
          <button
            type="button"
            className={styles.qualityKpiCell}
            aria-pressed={sparkMetric === 'fps'}
            data-selected={sparkMetric === 'fps'}
            onClick={() => setSparkMetric('fps')}
          >
            <span>{text('qualityFps', 'Frame rate')}</span>
            <strong>
              {fpsVal === undefined ? '—' : `${fpsVal.toFixed(1)} FPS`}
            </strong>
          </button>
          <button
            type="button"
            className={styles.qualityKpiCell}
            aria-pressed={sparkMetric === 'delay'}
            data-selected={sparkMetric === 'delay'}
            data-health={delayHealth}
            onClick={() => setSparkMetric('delay')}
          >
            <span>{text('qualityDelay', 'Network round trip')}</span>
            <strong>{delayVal === undefined ? '—' : `${delayVal} ms`}</strong>
          </button>
          <button
            type="button"
            className={styles.qualityKpiCell}
            aria-pressed={sparkMetric === 'bitrate'}
            data-selected={sparkMetric === 'bitrate'}
            onClick={() => setSparkMetric('bitrate')}
          >
            <span>{text('qualityBitrate', 'Video bitrate')}</span>
            <strong>{bitrate}</strong>
          </button>
        </div>

        <div className={styles.sparklineCard}>
          <div className={styles.sparklineHeader}>
            <span>
              {sparkMetric === 'delay'
                ? text('qualityDelay', 'Network round trip')
                : sparkMetric === 'bitrate'
                  ? text('qualityBitrate', 'Video bitrate')
                  : text('qualityFps', 'Frame rate')}
            </span>
            <span>{formatSparkRange(activeSeries, sparkMetric)}</span>
          </div>
          <Sparkline
            values={activeSeries}
            color={sparkColor}
            metric={sparkMetric}
          />
        </div>

        <dl>
          <dt>{text('connectionRoute', 'Connection')}</dt>
          <dd
            className={styles.qualityTransport}
            data-transport={transportTone}
            title={transportDetail}
          >
            {transportDetail}
          </dd>
          <dt>{text('qualityResolution', 'Resolution')}</dt>
          <dd>
            {display && ready ? `${display.width} × ${display.height}` : '—'}
          </dd>
          <dt>{text('qualityCodec', 'Codec')}</dt>
          <dd>{ready && format ? format.codec.toUpperCase() : '—'}</dd>
          <dt>{text('colorFormat', 'Color format')}</dt>
          <dd>{ready && format?.chroma ? format.chroma : '—'}</dd>
        </dl>

        <details
          className={styles.qualityDiagnostics}
          onToggle={(event) => setDiagnosticsOpen(event.currentTarget.open)}
        >
          <summary>{text('qualityDiagnostics', 'Frame diagnostics')}</summary>
          <dl>
            {isWebRtc ? (
              <>
                <dt>{text('qualityP2pChannel', 'Direct channel')}</dt>
                <dd>
                  {text(
                    'qualityP2pBypass',
                    'WebRTC DataChannel (DTLS) · bypasses Console TCP relay',
                  )}
                </dd>
              </>
            ) : (
              <>
                <dt>
                  <TcpLabel kind="entry">
                    {text('qualityTcpEntry', 'Entry sender')}
                  </TcpLabel>
                </dt>
                <dd>
                  <TcpValue
                    observation={
                      ready && sessionGuid
                        ? serverNetwork?.entry
                        : unavailableTcp('connection', 'not_connected')
                    }
                    loading={
                      diagnosticsOpen &&
                      ready &&
                      !!sessionGuid &&
                      !serverNetwork
                    }
                  />
                </dd>
                <dt>
                  <TcpLabel kind="relay">
                    {text('qualityTcpRelay', 'Relay sender')}
                  </TcpLabel>
                </dt>
                <dd>
                  <TcpValue
                    observation={
                      ready && sessionGuid
                        ? serverNetwork?.relay
                        : unavailableTcp('connection', 'not_connected')
                    }
                    loading={
                      diagnosticsOpen &&
                      ready &&
                      !!sessionGuid &&
                      !serverNetwork
                    }
                  />
                </dd>
                {fallbackDetail && (
                  <>
                    <dt>{text('webrtcStatus', 'WebRTC')}</dt>
                    <dd className={styles.qualityFallback}>{fallbackDetail}</dd>
                  </>
                )}
              </>
            )}
            <dt>{text('qualityReceivedFps', 'Received frame rate')}</dt>
            <dd>
              {reading.receivedFps === undefined
                ? '—'
                : `${reading.receivedFps.toFixed(1)} FPS`}
            </dd>
            <dt>{text('qualityDecodedFps', 'Decoded frame rate')}</dt>
            <dd>
              {reading.decodedFps === undefined
                ? '—'
                : `${reading.decodedFps.toFixed(1)} FPS`}
            </dd>
            <dt>{text('qualityDecodeLatency', 'Decode wait')}</dt>
            <dd>
              {reading.decodeLatencyMs === undefined
                ? '—'
                : `${reading.decodeLatencyMs.toFixed(1)} ms`}
            </dd>
            <dt>{text('qualityAckLatency', 'Frame acknowledgement wait')}</dt>
            <dd>
              {reading.ackLatencyMs === undefined
                ? '—'
                : `${reading.ackLatencyMs.toFixed(1)} ms`}
            </dd>
            <dt>{text('qualityPresentationLatency', 'Presentation wait')}</dt>
            <dd>
              {reading.presentationLatencyMs === undefined
                ? '—'
                : `${reading.presentationLatencyMs.toFixed(1)} ms`}
            </dd>
            <dt>{text('qualityDropped', 'Skipped presentation')}</dt>
            <dd>{reading.droppedPresentation ?? '—'}</dd>
            <dt>{text('qualityRecovery', 'Decode recovery')}</dt>
            <dd>{reading.recoveryCount ?? '—'}</dd>
          </dl>
        </details>
      </div>
      {(['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const).map((edge) => (
        <button
          key={edge}
          type="button"
          className={styles.qualityResize}
          data-quality-resize={edge}
          tabIndex={edge === 'se' ? 0 : -1}
          aria-label={text('qualityResize', 'Resize quality monitor')}
          onPointerDown={(event) => begin(event, edge)}
          onKeyDown={(event) => keyboard(event, edge)}
        />
      ))}
    </aside>
  );
}
