import { ExclamationCircleOutlined, PoweroffOutlined } from '@ant-design/icons';
import { Button, Modal } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import styles from '../styles/workspace.less';
import type { TextFn } from '../types';

const RESTART_HOLD_MS = 3000;
const HOLD_TICK_MS = 32;
const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function RestartConfirmModal({
  open,
  deviceName,
  deviceId,
  onCancel,
  onConfirm,
  text,
}: {
  open: boolean;
  deviceName: string;
  deviceId?: string;
  onCancel: () => void;
  onConfirm: () => void;
  text: TextFn;
}) {
  const displayTarget =
    deviceId && deviceName && deviceName !== deviceId
      ? `${deviceName} (${deviceId})`
      : deviceName || deviceId || '';
  const [step, setStep] = useState<'confirm' | 'hold'>('confirm');
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined,
  );
  const startAtRef = useRef(0);
  const completedRef = useRef(false);
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;

  const stopTimer = useCallback(() => {
    if (timerRef.current !== undefined) {
      clearInterval(timerRef.current);
      timerRef.current = undefined;
    }
  }, []);

  const cancelHold = useCallback(() => {
    stopTimer();
    if (!completedRef.current) {
      setHolding(false);
      setProgress(0);
    }
  }, [stopTimer]);

  const startHold = useCallback(() => {
    if (completedRef.current || timerRef.current !== undefined) return;
    startAtRef.current = Date.now();
    setHolding(true);
    setProgress(0);
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startAtRef.current;
      const ratio = Math.min(1, elapsed / RESTART_HOLD_MS);
      setProgress(ratio);
      if (elapsed >= RESTART_HOLD_MS) {
        stopTimer();
        completedRef.current = true;
        setHolding(false);
        onConfirmRef.current();
      }
    }, HOLD_TICK_MS);
  }, [stopTimer]);

  useEffect(() => {
    if (!open) {
      stopTimer();
      completedRef.current = false;
      setHolding(false);
      setProgress(0);
      setStep('confirm');
    }
  }, [open, stopTimer]);

  useEffect(() => {
    if (!holding) return;
    const handleGlobalUp = () => cancelHold();
    window.addEventListener('pointerup', handleGlobalUp);
    window.addEventListener('pointercancel', handleGlobalUp);
    window.addEventListener('blur', handleGlobalUp);
    return () => {
      window.removeEventListener('pointerup', handleGlobalUp);
      window.removeEventListener('pointercancel', handleGlobalUp);
      window.removeEventListener('blur', handleGlobalUp);
    };
  }, [holding, cancelHold]);

  useEffect(() => stopTimer, [stopTimer]);

  const remainingSec = Math.max(0, (RESTART_HOLD_MS * (1 - progress)) / 1000);
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

  const handleClose = () => {
    cancelHold();
    onCancel();
  };

  return (
    <Modal
      open={open}
      title={
        step === 'confirm'
          ? text('restartRemoteTitle', 'Confirm remote restart')
          : text('restartRemoteHoldTitle', 'Hold to confirm restart')
      }
      getContainer={false}
      centered
      width={420}
      maskClosable={false}
      focusTriggerAfterClose={false}
      rootClassName={styles.restartModalRoot}
      onCancel={handleClose}
      footer={
        step === 'confirm' ? (
          <>
            <Button onClick={handleClose}>
              {text('restartRemoteCancel', 'Cancel')}
            </Button>
            <Button
              type="primary"
              danger
              onClick={() => {
                completedRef.current = false;
                setProgress(0);
                setStep('hold');
              }}
            >
              {text('restartRemoteNext', 'Continue to restart')}
            </Button>
          </>
        ) : (
          <>
            <Button
              onClick={() => {
                cancelHold();
                setStep('confirm');
              }}
            >
              {text('restartRemoteBack', 'Back')}
            </Button>
            <Button onClick={handleClose}>
              {text('restartRemoteCancel', 'Cancel')}
            </Button>
          </>
        )
      }
    >
      {step === 'confirm' ? (
        <div className={styles.restartModalStep}>
          <div className={styles.restartModalHero}>
            <span className={styles.restartModalBadge} aria-hidden="true">
              <ExclamationCircleOutlined />
            </span>
            <div className={styles.restartModalMeta}>
              <span className={styles.restartDeviceTag}>{displayTarget}</span>
              <p className={styles.restartModalLead}>
                {text(
                  'restartRemoteConfirm',
                  'Restart the remote device now? Active sessions will disconnect.',
                )}
              </p>
            </div>
          </div>
          <p className={styles.restartModalWarn}>
            {text(
              'restartRemoteWarning',
              'Unsaved work on the remote computer may be lost and the connection will drop immediately.',
            )}
          </p>
        </div>
      ) : (
        <div className={styles.restartHoldStep}>
          <span className={styles.restartDeviceTag}>{displayTarget}</span>
          <p className={styles.restartHoldHint}>
            {text(
              'restartRemoteHoldHint',
              'Press and hold the restart button for 3 seconds. Releasing early will cancel.',
            )}
          </p>
          <div className={styles.restartHoldWrap}>
            <button
              type="button"
              className={styles.restartHoldBtn}
              data-holding={holding}
              aria-label={text(
                'restartRemoteHoldBtn',
                'Hold 3 seconds to restart',
              )}
              onPointerDown={(event) => {
                if (event.pointerType === 'mouse' && event.button !== 0) return;
                event.preventDefault();
                startHold();
              }}
              onPointerUp={cancelHold}
              onPointerLeave={cancelHold}
              onPointerCancel={cancelHold}
              onBlur={cancelHold}
              onContextMenu={(event) => event.preventDefault()}
              onKeyDown={(event) => {
                if (
                  (event.key === ' ' || event.key === 'Enter') &&
                  !event.repeat
                ) {
                  event.preventDefault();
                  startHold();
                }
              }}
              onKeyUp={(event) => {
                if (event.key === ' ' || event.key === 'Enter') {
                  event.preventDefault();
                  cancelHold();
                }
              }}
            >
              <svg
                className={styles.restartHoldRing}
                viewBox="0 0 132 132"
                aria-hidden="true"
              >
                <circle
                  className={styles.restartHoldTrack}
                  cx="66"
                  cy="66"
                  r={RING_RADIUS}
                />
                <circle
                  className={styles.restartHoldProgress}
                  cx="66"
                  cy="66"
                  r={RING_RADIUS}
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span className={styles.restartHoldCore}>
                <PoweroffOutlined
                  className={styles.restartHoldIcon}
                  aria-hidden="true"
                />
                <strong className={styles.restartHoldTimer}>
                  {remainingSec.toFixed(1)}s
                </strong>
                <span className={styles.restartHoldLabel}>
                  {holding
                    ? text('restartRemoteHolding', 'Keep holding…')
                    : text('restartRemoteHoldLabel', 'Hold 3s')}
                </span>
              </span>
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
