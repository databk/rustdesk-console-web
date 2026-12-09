import {
  CompressOutlined,
  DesktopOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Switch } from 'antd';
import React from 'react';
import type {
  DisplayOptions,
  Resolution,
} from '@/features/web-client/core/display';
import type { ViewOptions } from '@/features/web-client/core/session';
import type { RemoteDisplay } from '@/features/web-client/input/input';
import type { Viewport } from '@/features/web-client/input/touch';
import { supportsTrueColor } from '@/features/web-client/media/video-codecs';
import type { hbb } from '@/features/web-client/protocol';
import type { SessionCommand } from '@/features/web-client/worker/contract';
import type { AdvancedTools } from '../../advanced-tools';
import {
  CustomQuality,
  FrameRate,
  ResolutionOptions,
} from '../../display-options';
import styles from '../../styles/workspace.less';
import type { SessionMode, TextFn } from '../../types';
import { PanelHeader } from './PanelHeader';

const ZOOM_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export interface DisplayPanelProps {
  open: boolean;
  sessionMode?: SessionMode;
  onClose?: () => void;
  text: TextFn;
  connected: boolean;
  displayReady: boolean;
  display?: RemoteDisplay;
  displays: hbb.IDisplayInfo[];
  selectedDisplay: number;
  onSelectDisplay: (index: number) => void;
  displayOptions?: DisplayOptions;
  resolutionPending: boolean;
  resolutionStatus: string;
  resolutionMessages: Record<string, string>;
  onChangeResolution: (res: Resolution) => void;
  viewStyle: 'fit' | 'original';
  viewport: Viewport;
  onAdjustView: (mode: 'fit' | 'original', scale?: number) => void;
  viewOptions: ViewOptions;
  onUpdateViewOptions: (change: Partial<ViewOptions>) => void;
  zoomCursor: boolean;
  onZoomCursorChange: (checked: boolean) => void;
  inputAllowed: boolean;
  inputReason: string;
  advanced: AdvancedTools;
  post: (command: SessionCommand) => void;
}

export function DisplayIslandPanel({
  open,
  sessionMode,
  onClose,
  text,
  connected,
  displayReady,
  display,
  displays,
  selectedDisplay,
  onSelectDisplay,
  displayOptions,
  resolutionPending,
  resolutionStatus,
  resolutionMessages,
  onChangeResolution,
  viewStyle,
  viewport,
  onAdjustView,
  viewOptions,
  onUpdateViewOptions,
  zoomCursor,
  onZoomCursorChange,
  inputAllowed,
  inputReason,
  advanced,
  post,
}: DisplayPanelProps) {
  const trueColorAvailable = supportsTrueColor(
    advanced.capabilities,
    advanced.prefer,
    advanced.encoding,
  );

  return (
    <div className={styles.panelPane} hidden={!open}>
      <PanelHeader
        title={text('displayOptions', 'Display')}
        icon={<DesktopOutlined aria-hidden="true" />}
        meta={
          display ? (
            <span className={styles.panelHeaderMeta}>
              {display.width} × {display.height}
              {advanced.format
                ? ` · ${advanced.format.codec.toUpperCase()}`
                : ''}
            </span>
          ) : undefined
        }
        onClose={onClose}
        text={text}
      />

      <section className={styles.panelSection}>
        <h4>{text('imageSettings', 'Image quality')}</h4>
        <fieldset
          className={styles.segmentGroup}
          aria-label={text('quality', 'Image quality')}
        >
          {(
            [
              ['low', 'qualityLow', 'Low bandwidth'],
              ['balanced', 'qualityBalanced', 'Balanced'],
              ['best', 'qualityBest', 'Best quality'],
              ['custom', 'qualityCustom', 'Custom'],
            ] as const
          ).map(([val, key, fb]) => (
            <button
              key={val}
              type="button"
              aria-pressed={viewOptions.quality === val}
              onClick={() => onUpdateViewOptions({ quality: val })}
            >
              {text(key, fb)}
            </button>
          ))}
        </fieldset>
        {viewOptions.quality === 'custom' && (
          <CustomQuality
            value={viewOptions.customQuality ?? 50}
            onCommit={(customQuality) => onUpdateViewOptions({ customQuality })}
            text={text}
          />
        )}
        <FrameRate
          value={viewOptions.fps}
          onCommit={(fps) => onUpdateViewOptions({ fps })}
          text={text}
        />
        <details className={styles.detailsBox}>
          <summary>{text('codecSettings', 'Codec and true color')}</summary>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label className={styles.settingRow}>
              <span>{text('codecPreference', 'Codec')}</span>
              <select
                className={styles.settingSelect}
                aria-label={text('codecPreference', 'Codec')}
                value={advanced.prefer}
                onChange={(event) =>
                  advanced.updateCodec(
                    event.target.value as 'auto' | 'vp9' | 'vp8' | 'av1',
                    advanced.trueColor,
                  )
                }
              >
                <option value="auto">{text('codecAuto', 'Automatic')}</option>
                {(['vp9', 'vp8', 'av1'] as const).map((codec) => (
                  <option
                    key={codec}
                    value={codec}
                    disabled={
                      !advanced.capabilities[codec] ||
                      (codec !== 'vp9' && !advanced.encoding?.[codec])
                    }
                  >
                    {codec.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>
            <div className={styles.settingRow}>
              <span>{text('trueColor', 'True color 4:4:4')}</span>
              <Switch
                size="small"
                aria-label={text('trueColor', 'True color 4:4:4')}
                checked={advanced.trueColor}
                disabled={!trueColorAvailable}
                onChange={(color) =>
                  advanced.updateCodec(advanced.prefer, color)
                }
              />
            </div>
            {!trueColorAvailable && (
              <p className={styles.panelHint}>
                {text(
                  'trueColorUnavailable',
                  'This browser and remote device cannot use true color with this codec.',
                )}
              </p>
            )}
            <div className={styles.settingRow}>
              <span className={styles.panelHint}>
                {text('codecActual', 'Receiving')}
              </span>
              <strong style={{ fontSize: 12 }}>
                {advanced.format
                  ? `${advanced.format.codec.toUpperCase()} ${advanced.format.chroma || '—'}`
                  : '—'}
              </strong>
            </div>
            <p className={styles.panelHint}>
              {text(
                'trueColorHint',
                '4:4:4 takes effect when the remote device and other connected clients support it.',
              )}
            </p>
          </div>
        </details>
      </section>

      <section className={styles.panelSection}>
        <h4>{text('pictureSettings', 'Picture')}</h4>
        {displays.length > 1 && (
          <label className={styles.settingRow}>
            <span>{text('display', 'Monitor')}</span>
            <select
              className={styles.settingSelect}
              aria-label={text('display', 'Monitor')}
              value={selectedDisplay}
              onChange={(event) => onSelectDisplay(Number(event.target.value))}
            >
              {displays.map((item, index) => (
                <option
                  key={
                    item.name ||
                    [item.x, item.y, item.width, item.height].join(':')
                  }
                  value={index}
                >
                  {index + 1}: {item.name || `${item.width} × ${item.height}`}
                </option>
              ))}
            </select>
          </label>
        )}
        <fieldset
          className={styles.segmentGroup}
          aria-label={text('viewMode', 'View mode')}
        >
          <button
            type="button"
            aria-pressed={viewStyle === 'fit'}
            onClick={() => onAdjustView('fit', viewport.scale)}
          >
            {text('fitWindow', 'Fit window')}
          </button>
          <button
            type="button"
            aria-pressed={viewStyle === 'original'}
            onClick={() => onAdjustView('original', viewport.scale)}
          >
            {text('originalSize', 'Original size')}
          </button>
        </fieldset>
        <div className={styles.sliderBlock}>
          <div className={styles.sliderHeader}>
            <span>{text('zoom', 'Zoom')}</span>
            <output>{Math.round(viewport.scale * 100)}%</output>
          </div>
          <div className={styles.chipPresetRow} data-cols="6">
            {ZOOM_PRESETS.map((scale) => (
              <button
                key={scale}
                type="button"
                aria-pressed={Math.abs(viewport.scale - scale) < 0.01}
                onClick={() => onAdjustView(viewStyle, scale)}
              >
                {Math.round(scale * 100)}%
              </button>
            ))}
          </div>
        </div>
        <ResolutionOptions
          options={displayOptions}
          current={display}
          disabled={
            !connected ||
            !inputAllowed ||
            !displayReady ||
            !displayOptions?.supported ||
            !displayOptions.resolutions.length ||
            resolutionPending
          }
          status={
            resolutionStatus
              ? text(
                  `resolution.${resolutionStatus}`,
                  resolutionMessages[resolutionStatus] || '',
                )
              : !inputAllowed
                ? inputReason
                : !displayOptions?.supported ||
                    !displayOptions.resolutions.length
                  ? text(
                      'resolutionUnavailable',
                      'No supported resolutions reported.',
                    )
                  : ''
          }
          onChange={onChangeResolution}
          text={text}
        />
        <div className={styles.actionRow} data-layout="grid-2">
          <button
            type="button"
            className={styles.actionPillBtn}
            onClick={() => onAdjustView(viewStyle, 1)}
          >
            <CompressOutlined aria-hidden="true" />
            {text('zoomReset', 'Reset zoom')}
          </button>
          <button
            type="button"
            className={styles.actionPillBtn}
            onClick={() => post({ type: 'refresh' })}
          >
            <ReloadOutlined aria-hidden="true" />
            {text('refreshFrame', 'Refresh desktop')}
          </button>
        </div>
      </section>

      <section className={styles.panelSection}>
        <h4>{text('cursorSettings', 'Cursor')}</h4>
        <div className={styles.panelRowGroup}>
          {sessionMode !== 'camera' && (
            <div className={styles.settingRow}>
              <span>{text('remoteCursor', 'Remote cursor')}</span>
              <Switch
                size="small"
                aria-label={text('remoteCursor', 'Remote cursor')}
                checked={viewOptions.remoteCursor}
                onChange={(checked) =>
                  onUpdateViewOptions({ remoteCursor: checked })
                }
              />
            </div>
          )}
          <div className={styles.settingRow}>
            <span>{text('zoomCursor', 'Zoom cursor')}</span>
            <Switch
              size="small"
              aria-label={text('zoomCursor', 'Zoom cursor')}
              checked={zoomCursor}
              onChange={onZoomCursorChange}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
