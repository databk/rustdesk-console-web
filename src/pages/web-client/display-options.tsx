import { Button } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import type {
  DisplayOptions,
  Resolution,
} from '@/features/web-client/core/display';
import styles from './styles/workspace.less';

type Text = (key: string, fallback: string) => string;

const FPS_PRESETS = [15, 30, 60, 120] as const;

export function FrameRate({
  value,
  onCommit,
  text,
}: {
  value: number;
  onCommit: (value: number) => void;
  text: Text;
}) {
  const [draft, setDraft] = useState(String(value));
  const [committedValue, setCommittedValue] = useState(value);
  const current = useRef(String(value));
  const committed = useRef(value);
  useEffect(() => {
    current.current = String(value);
    committed.current = value;
    setCommittedValue(value);
    setDraft(String(value));
  }, [value]);
  const change = (next: string) => {
    current.current = next;
    setDraft(next);
  };
  const commit = () => {
    const next = Number(current.current);
    if (!Number.isInteger(next) || next < 5 || next > 120) {
      change(String(committed.current));
      return;
    }
    if (next !== committed.current) {
      committed.current = next;
      setCommittedValue(next);
      onCommit(next);
    }
  };
  const applyPreset = (preset: number) => {
    change(String(preset));
    if (preset !== committed.current) {
      committed.current = preset;
      setCommittedValue(preset);
      onCommit(preset);
    }
  };
  const valid =
    Number.isInteger(Number(draft)) &&
    Number(draft) >= 5 &&
    Number(draft) <= 120;
  const sliderVal = valid ? Number(draft) : committed.current;
  const sliderPct = `${Math.max(0, Math.min(100, ((sliderVal - 5) / 115) * 100)).toFixed(1)}%`;
  return (
    <div className={styles.sliderBlock}>
      <label className={styles.settingRow}>
        <span>{text('frameRate', 'Frame rate limit')}</span>
        <span className={styles.fpsInputGroup}>
          <input
            type="number"
            min={5}
            max={120}
            step={1}
            value={draft}
            aria-label={text('frameRateValue', 'Frame rate value')}
            onChange={(event) => change(event.target.value)}
            onBlur={commit}
            onKeyUp={(event) => {
              if (event.key === 'Enter' || event.key.startsWith('Arrow'))
                commit();
            }}
          />
          <span>FPS</span>
        </span>
      </label>
      <input
        type="range"
        min={5}
        max={120}
        step={1}
        value={sliderVal}
        style={{ '--wc-slider-pct': sliderPct } as React.CSSProperties}
        aria-label={text('frameRate', 'Frame rate limit')}
        onChange={(event) => change(event.target.value)}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
      />
      <div className={styles.chipPresetRow}>
        {FPS_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            aria-pressed={committedValue === preset}
            onClick={() => applyPreset(preset)}
          >
            {preset} FPS
          </button>
        ))}
      </div>
    </div>
  );
}
export function CustomQuality({
  value,
  onCommit,
  text,
}: {
  value: number;
  onCommit: (value: number) => void;
  text: Text;
}) {
  const [draft, setDraft] = useState(value);
  const committed = useRef(value);
  useEffect(() => {
    setDraft(value);
    committed.current = value;
  }, [value]);
  const commit = () => {
    if (draft !== committed.current) {
      committed.current = draft;
      onCommit(draft);
    }
  };
  const bitratePct = `${Math.max(0, Math.min(100, ((draft - 10) / 90) * 100)).toFixed(1)}%`;
  return (
    <label className={styles.sliderBlock}>
      <div className={styles.sliderHeader}>
        <span>{text('customBitrate', 'Bitrate ratio')}</span>
        <output>{draft}%</output>
      </div>
      <input
        type="range"
        min={10}
        max={100}
        step={1}
        value={draft}
        style={{ '--wc-slider-pct': bitratePct } as React.CSSProperties}
        aria-label={text('customBitrate', 'Bitrate ratio')}
        onChange={(event) => setDraft(Number(event.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
      />
    </label>
  );
}
export function ResolutionOptions({
  options,
  current,
  disabled,
  status,
  onChange,
  text,
}: {
  options?: DisplayOptions;
  current?: Resolution;
  disabled: boolean;
  status: string;
  onChange: (value: Resolution) => void;
  text: Text;
}) {
  const values = options?.resolutions || [];
  const currentKey = current ? `${current.width}x${current.height}` : '';
  const original = options?.originalResolution;
  const canRestore =
    original &&
    values.some(
      (value) =>
        value.width === original.width && value.height === original.height,
    ) &&
    (original.width !== current?.width || original.height !== current?.height);
  return (
    <div className={styles.sliderBlock}>
      <label className={styles.settingRow}>
        <span>{text('remoteResolution', 'Remote resolution')}</span>
        <select
          className={styles.settingSelect}
          aria-label={text('remoteResolution', 'Remote resolution')}
          value={currentKey}
          disabled={disabled}
          onChange={(event) => {
            const selected = values.find(
              (value) =>
                `${value.width}x${value.height}` === event.target.value,
            );
            if (selected) onChange(selected);
          }}
        >
          {!values.some(
            (value) => `${value.width}x${value.height}` === currentKey,
          ) && (
            <option value={currentKey}>
              {current ? `${current.width} × ${current.height}` : '—'}
            </option>
          )}
          {values.map((value) => (
            <option
              key={`${value.width}x${value.height}`}
              value={`${value.width}x${value.height}`}
            >
              {value.width} × {value.height}
            </option>
          ))}
        </select>
      </label>
      {original && (
        <div className={styles.settingRow}>
          <span className={styles.panelHint}>
            {text('originalResolution', 'Original resolution')}:{' '}
            {original.width} × {original.height}
          </span>
          {canRestore && (
            <Button
              size="small"
              disabled={disabled}
              onClick={() => onChange(original)}
            >
              {text('resolutionRestoreShort', 'Restore')}
            </Button>
          )}
        </div>
      )}
      {status && (
        <p className={styles.panelHint} role="status">
          {status}
        </p>
      )}
    </div>
  );
}
