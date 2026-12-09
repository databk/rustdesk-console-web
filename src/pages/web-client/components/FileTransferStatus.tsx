import { Button } from 'antd';
import React, { useEffect, useState } from 'react';
import type { FileProgress } from '@/features/web-client/files/transfer';
import styles from '../styles/file-explorer.less';
import { formatBytes, formatDuration } from './explorer-format';

export interface TransferSample {
  at: number;
  bytes: number;
}

const RATE_WINDOW_MS = 4000;
const STALL_THRESHOLD_MS = 2000;
const TICK_INTERVAL_MS = 500;
const SAMPLE_BUCKET_MS = 250;

export function recordTransferSample(
  samples: readonly TransferSample[],
  at: number,
  bytes: number,
): TransferSample[] {
  if (!samples.length) return [{ at, bytes }];
  const last = samples[samples.length - 1];
  if (last.bytes === bytes) return samples as TransferSample[];
  const nextSample: TransferSample = { at, bytes };
  if (
    samples.length >= 2 &&
    at - samples[samples.length - 2].at < SAMPLE_BUCKET_MS
  ) {
    return [...samples.slice(0, -1), nextSample];
  }
  const cutoff = at - RATE_WINDOW_MS * 2;
  let keepFrom = 0;
  while (keepFrom + 1 < samples.length && samples[keepFrom + 1].at <= cutoff) {
    keepFrom += 1;
  }
  return [...samples.slice(keepFrom), nextSample];
}

export function formatTransferRate(
  progress: FileProgress,
  samples: readonly TransferSample[],
  now: number,
): string {
  if (
    progress.phase !== 'transferring' ||
    progress.transferred <= 0 ||
    !samples.length
  ) {
    return '';
  }
  const latest = samples[samples.length - 1];
  if (now - latest.at >= STALL_THRESHOLD_MS) {
    return ' · 0 B/s';
  }
  const cutoff = now - RATE_WINDOW_MS;
  let anchor = samples[0];
  for (const sample of samples) {
    if (sample.at <= cutoff) anchor = sample;
    else break;
  }
  const elapsedSec = (now - anchor.at) / 1000;
  if (elapsedSec < 0.25) return '';
  const deltaBytes = Math.max(0, progress.transferred - anchor.bytes);
  const speed = deltaBytes / elapsedSec;
  if (speed < 1) return ' · 0 B/s';
  const remaining =
    progress.total > progress.transferred
      ? (progress.total - progress.transferred) / speed
      : 0;
  return ` · ${formatBytes(speed)}/s${
    remaining >= 1 ? ` · ${formatDuration(remaining)}` : ''
  }`;
}

export function FileTransferStatus({
  progress,
  busy,
  choosing,
  localConflictName,
  onCancelTransfer,
  onResolveRemoteConflict,
  onKeepLocalConflict,
  onOverwriteLocalConflict,
  text,
}: {
  progress?: FileProgress;
  busy: boolean;
  choosing: boolean;
  localConflictName?: string;
  onCancelTransfer: () => void;
  onResolveRemoteConflict: (id: number, overwrite: boolean) => void;
  onKeepLocalConflict: () => void;
  onOverwriteLocalConflict: () => void;
  text: (key: string, fallback: string) => string;
}) {
  const activeTransfer = progress?.phase === 'transferring';
  const [rateState, setRateState] = useState<{
    id?: number;
    samples: TransferSample[];
    now: number;
  }>(() => ({ samples: [], now: performance.now() }));

  useEffect(() => {
    if (!activeTransfer || !progress) {
      setRateState((prev) =>
        prev.samples.length
          ? { id: undefined, samples: [], now: prev.now }
          : prev,
      );
      return;
    }
    const now = performance.now();
    const { id, transferred } = progress;
    setRateState((prev) => {
      if (prev.id !== id) {
        return { id, samples: [{ at: now, bytes: transferred }], now };
      }
      const nextSamples = recordTransferSample(prev.samples, now, transferred);
      if (nextSamples === prev.samples) {
        return { ...prev, now };
      }
      return { id, samples: nextSamples, now };
    });
  }, [activeTransfer, progress?.id, progress?.transferred]);

  useEffect(() => {
    if (!activeTransfer) return;
    const timer = setInterval(() => {
      setRateState((prev) => ({ ...prev, now: performance.now() }));
    }, TICK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [activeTransfer]);

  const pendingProgress =
    progress && !['done', 'skipped', 'cancelled'].includes(progress.phase);
  const showProgress =
    pendingProgress &&
    !(progress?.phase === 'error' && (choosing || !!localConflictName));
  const rateSuffix =
    progress && activeTransfer && rateState.id === progress.id
      ? formatTransferRate(progress, rateState.samples, rateState.now)
      : '';

  return (
    <>
      {(pendingProgress || busy) && (
        <div className={styles.fileStatusBar} role="status" data-file-status>
          {showProgress && progress ? (
            <>
              <span className={styles.fileProgressName} title={progress.name}>
                {progress.name} ·{' '}
                {text(`filePhase.${progress.phase}`, progress.phase)}
              </span>
              <progress
                max={Math.max(1, progress.total)}
                value={progress.transferred}
              />
              <small>
                {formatBytes(progress.transferred)} /{' '}
                {formatBytes(progress.total)}
                {rateSuffix}
              </small>
            </>
          ) : (
            <span>
              {localConflictName
                ? text('filePhase.conflict', 'Name conflict')
                : text('filePhase.waiting', 'Waiting')}
            </span>
          )}
          {(busy || choosing) && (
            <Button size="small" onClick={onCancelTransfer}>
              {text('fileCancel', 'Cancel transfer')}
            </Button>
          )}
        </div>
      )}
      {progress?.phase === 'conflict' && (
        <div className={styles.fileConflict}>
          <span>
            {text('fileConflict', 'A remote file with this name exists.')}
          </span>
          <Button onClick={() => onResolveRemoteConflict(progress.id, false)}>
            {text('fileSkip', 'Keep remote file')}
          </Button>
          <Button
            danger
            onClick={() => onResolveRemoteConflict(progress.id, true)}
          >
            {text('fileOverwrite', 'Overwrite remote file')}
          </Button>
        </div>
      )}
      {localConflictName && (
        <div className={styles.fileConflict}>
          <span>
            {text('localFileConflict', 'A local file with this name exists.')}:{' '}
            {localConflictName}
          </span>
          <Button onClick={onKeepLocalConflict}>
            {text('localKeepFile', 'Keep local file')}
          </Button>
          <Button danger onClick={onOverwriteLocalConflict}>
            {text('localOverwriteFile', 'Overwrite local file')}
          </Button>
        </div>
      )}
    </>
  );
}
