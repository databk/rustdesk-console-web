import { ControlOutlined } from '@ant-design/icons';
import { Button, Switch } from 'antd';
import React from 'react';
import type { InputMapping } from '@/features/web-client/input/mapping';
import type { TouchMode } from '@/features/web-client/input/touch';
import type { SessionCommand } from '@/features/web-client/worker/contract';
import { executeRemoteMacro, REMOTE_MACROS } from '../../remote-macros';
import styles from '../../styles/workspace.less';
import type { TextFn } from '../../types';
import { PanelHeader } from './PanelHeader';

export interface InputPanelProps {
  open: boolean;
  onClose?: () => void;
  text: TextFn;
  displayReady: boolean;
  inputAllowed: boolean;
  sasEnabled: boolean;
  captureState: string;
  captureMessage: string;
  fullscreen: boolean;
  onToggleCapture: () => void;
  inputMapping: InputMapping;
  onUpdateInputMapping: (change: Partial<InputMapping>) => void;
  onOpenScreenKeyboard: () => void;
  touchMode: TouchMode;
  onTouchModeChange: (mode: TouchMode) => void;
  post: (command: SessionCommand) => void;
}

export function InputIslandPanel({
  open,
  onClose,
  text,
  displayReady,
  inputAllowed,
  sasEnabled,
  captureState,
  captureMessage,
  fullscreen,
  onToggleCapture,
  inputMapping,
  onUpdateInputMapping,
  onOpenScreenKeyboard,
  touchMode,
  onTouchModeChange,
  post,
}: InputPanelProps) {
  return (
    <div className={styles.panelPane} hidden={!open}>
      <PanelHeader
        title={text('toolInput', 'Keyboard and mouse')}
        icon={<ControlOutlined aria-hidden="true" />}
        tone="purple"
        onClose={onClose}
        text={text}
      />

      <section className={styles.panelSection}>
        <h4>{text('quickMacros', 'Quick shortcuts')}</h4>
        <div className={styles.macroGrid}>
          {REMOTE_MACROS.map((macro) => {
            const disabled =
              !inputAllowed ||
              !displayReady ||
              (!!macro.requiresSas && !sasEnabled);
            return (
              <button
                key={macro.id}
                type="button"
                className={styles.macroKeyBtn}
                disabled={disabled}
                onClick={() => executeRemoteMacro(macro.id, post)}
              >
                <strong>{text(macro.labelKey, macro.fallbackLabel)}</strong>
                <kbd>{macro.shortcut}</kbd>
              </button>
            );
          })}
        </div>
      </section>

      <section className={styles.panelSection}>
        <h4>{text('captureSection', 'Shortcuts')}</h4>
        <div
          className={styles.captureBox}
          data-locked={captureState === 'locked'}
          role="status"
          data-keyboard-lock={captureState}
        >
          <span>{captureMessage}</span>
          {!['unsupported', 'viewOnly', 'remoteDenied'].includes(
            captureState,
          ) && (
            <Button
              size="small"
              disabled={
                !inputAllowed || !displayReady || captureState === 'requesting'
              }
              onClick={onToggleCapture}
            >
              {captureState === 'requesting'
                ? text('capturePendingAction', 'Enabling…')
                : captureState === 'denied'
                  ? text('captureRetry', 'Retry')
                  : captureState === 'locked'
                    ? text('captureDisable', 'Disable capture')
                    : fullscreen
                      ? text('captureEnable', 'Enable capture')
                      : text('captureEnterFullscreen', 'Fullscreen and enable')}
            </Button>
          )}
        </div>
        <p className={styles.panelHint}>
          {captureState === 'unsupported'
            ? text(
                'captureUnsupportedHint',
                'Use the screen keyboard to send keys.',
              )
            : fullscreen
              ? text(
                  'captureFullscreenHint',
                  'Fullscreen with capture enabled: more shortcuts can be sent to the remote device.',
                )
              : text(
                  'captureNonFullscreenHint',
                  'Outside fullscreen: some shortcuts may act on this computer or browser.',
                )}
        </p>
      </section>

      <section className={styles.panelSection}>
        <h4>{text('inputMappings', 'Keyboard and mouse mapping')}</h4>
        <div className={styles.panelRowGroup}>
          {(
            [
              ['reverseWheel', 'Reverse mouse wheel'],
              ['swapButtons', 'Swap left and right mouse buttons'],
              ['swapControlCommand', 'Swap Ctrl/Command'],
            ] as const
          ).map(([key, fallback]) => (
            <div className={styles.settingRow} key={key}>
              <span>{text(key, fallback)}</span>
              <Switch
                size="small"
                aria-label={text(key, fallback)}
                checked={inputMapping[key]}
                disabled={!inputAllowed || !displayReady}
                onChange={(enabled) => onUpdateInputMapping({ [key]: enabled })}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          className={styles.actionPillBtn}
          data-full="true"
          disabled={!inputAllowed || !displayReady}
          onClick={onOpenScreenKeyboard}
        >
          {text('screenKeyboard', 'Screen keyboard')}
        </button>
      </section>

      <section className={styles.panelSection}>
        <h4>{text('touchMode', 'Touch mode')}</h4>
        <fieldset
          className={styles.segmentGroup}
          aria-label={text('touchMode', 'Touch mode')}
        >
          {(
            [
              ['pointer', 'touchPointer', 'Point / drag'],
              ['scroll', 'touchScroll', 'Scroll'],
              ['zoom', 'touchZoom', 'Pan zoomed view'],
            ] as const
          ).map(([val, key, fb]) => (
            <button
              key={val}
              type="button"
              aria-pressed={touchMode === val}
              disabled={!inputAllowed || !displayReady}
              onClick={() => onTouchModeChange(val)}
            >
              {text(key, fb)}
            </button>
          ))}
        </fieldset>
        <details className={styles.detailsBox}>
          <summary>{text('touchHelp', 'Touch help')}</summary>
          <p className={styles.panelHint}>
            {text(
              'touchNotice',
              'Touch to click, move to drag, hold for right click. Pinch with two fingers to zoom locally; use Scroll mode for the remote wheel. Send keyboard text after IME composition.',
            )}
          </p>
        </details>
      </section>
    </div>
  );
}
