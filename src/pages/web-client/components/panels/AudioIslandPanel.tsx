import {
  AudioMutedOutlined,
  AudioOutlined,
  PhoneOutlined,
  SoundOutlined,
} from '@ant-design/icons';
import { Switch } from 'antd';
import React from 'react';
import type { AdvancedTools } from '../../advanced-tools';
import styles from '../../styles/workspace.less';
import type { TextFn } from '../../types';
import { PanelHeader } from './PanelHeader';

export interface AudioPanelProps {
  open: boolean;
  onClose?: () => void;
  text: TextFn;
  connected: boolean;
  audioPermitted: boolean;
  audioSupported: boolean;
  audioEnabled: boolean;
  muted: boolean;
  volume: number;
  onToggleAudio: () => void;
  onMuteChange: (muted: boolean) => void;
  onVolumeChange: (volume: number) => void;
  advanced: AdvancedTools;
}

export function AudioIslandPanel({
  open,
  onClose,
  text,
  connected,
  audioPermitted,
  audioSupported,
  audioEnabled,
  muted,
  volume,
  onToggleAudio,
  onMuteChange,
  onVolumeChange,
  advanced,
}: AudioPanelProps) {
  const callBusy = ['preparing', 'requesting', 'active'].includes(
    advanced.callState,
  );
  const volumePct = `${Math.max(0, Math.min(100, Math.round(volume * 100)))}%`;

  return (
    <div className={styles.panelPane} hidden={!open}>
      <PanelHeader
        title={text('toolAudio', 'Audio')}
        icon={<SoundOutlined aria-hidden="true" />}
        tone="warning"
        meta={
          audioEnabled ? (
            <span className={styles.panelHeaderMeta} data-tone="success">
              {muted ? text('mute', 'Mute') : `${Math.round(volume * 100)}%`}
            </span>
          ) : undefined
        }
        onClose={onClose}
        text={text}
      />

      <section className={styles.panelSection}>
        <div className={styles.panelRowGroup}>
          <div className={styles.settingRow}>
            <span>{text('audioStart', 'Play audio')}</span>
            <Switch
              size="small"
              aria-label={text('audioStart', 'Play audio')}
              checked={audioEnabled}
              disabled={!audioSupported || !audioPermitted}
              onChange={onToggleAudio}
            />
          </div>
          <div className={styles.settingRow}>
            <span>{text('mute', 'Mute')}</span>
            <Switch
              size="small"
              aria-label={text('mute', 'Mute')}
              checked={muted}
              disabled={!audioEnabled}
              onChange={onMuteChange}
            />
          </div>
        </div>
        <label className={styles.sliderBlock}>
          <div className={styles.sliderHeader}>
            <span>{text('volume', 'Volume')}</span>
            <output>{Math.round(volume * 100)}%</output>
          </div>
          <input
            type="range"
            aria-label={text('volume', 'Volume')}
            min="0"
            max="1"
            step="0.05"
            value={volume}
            style={{ '--wc-slider-pct': volumePct } as React.CSSProperties}
            onChange={(event) => onVolumeChange(Number(event.target.value))}
          />
        </label>
        <p className={styles.panelHint}>
          {!audioPermitted
            ? text('audioDenied', 'Audio is disabled by the remote device.')
            : !audioSupported
              ? text(
                  'audioUnavailable',
                  'Opus audio decoding is unavailable in this browser.',
                )
              : text(
                  'audioHint',
                  'Start playback when you want to hear the remote device. Playback stops when the session ends.',
                )}
        </p>
      </section>

      <section className={styles.panelSection}>
        <h4>{text('voiceCall', 'Voice call')}</h4>
        <div
          className={styles.actionRow}
          data-layout={
            callBusy && advanced.callState === 'active' ? 'grid-2' : undefined
          }
        >
          {callBusy ? (
            <>
              {advanced.callState === 'active' && (
                <button
                  type="button"
                  className={styles.actionPillBtn}
                  onClick={advanced.muteMicrophone}
                >
                  {advanced.microphoneMuted ? (
                    <AudioMutedOutlined aria-hidden="true" />
                  ) : (
                    <AudioOutlined aria-hidden="true" />
                  )}
                  {text(
                    advanced.microphoneMuted ? 'callUnmute' : 'callMute',
                    advanced.microphoneMuted ? 'Unmute' : 'Mute microphone',
                  )}
                </button>
              )}
              <button
                type="button"
                className={styles.actionPillBtn}
                data-tone="danger"
                data-full={advanced.callState !== 'active' ? 'true' : undefined}
                onClick={() => advanced.endCall()}
              >
                {text(
                  advanced.callState === 'active' ? 'callHangup' : 'callCancel',
                  advanced.callState === 'active' ? 'End call' : 'Cancel call',
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={styles.actionPillBtn}
              data-tone="primary"
              data-full="true"
              disabled={
                !connected || !audioPermitted || !advanced.voiceSupported
              }
              onClick={() => void advanced.startCall()}
            >
              <PhoneOutlined aria-hidden="true" />
              {text('callStart', 'Call')}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
