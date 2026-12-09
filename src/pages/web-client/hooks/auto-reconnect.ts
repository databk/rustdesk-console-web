export type ReconnectReason =
  | 'rdpOrDisplaySwitch'
  | 'windowsSessionSwitch'
  | 'networkDrop';

export interface AutoReconnectState {
  active: boolean;
  attempt: number;
  maxAttempts: number;
  remainingSeconds: number;
  reason: ReconnectReason;
}

export const IDLE_AUTO_RECONNECT_STATE: AutoReconnectState = {
  active: false,
  attempt: 0,
  maxAttempts: 3,
  remainingSeconds: 0,
  reason: 'networkDrop',
};

export const RECONNECT_BACKOFF_MS = [2000, 4000, 8000] as const;
export const WINDOWS_SWITCH_BACKOFF_MS = [1500, 3000, 6000] as const;
export const MAX_AUTO_RECONNECT_ATTEMPTS = RECONNECT_BACKOFF_MS.length;
export const FIRST_FRAME_TIMEOUT_MS = 15_000;

const RECOVERABLE_RECONNECT_ERRORS = new Set([
  'transport',
  'offline',
  'timeout',
  'displayTransition',
]);

export function isRecoverableReconnectError(errorCode: string): boolean {
  return RECOVERABLE_RECONNECT_ERRORS.has(errorCode);
}

export interface AutoReconnectDecision {
  shouldRetry: boolean;
  delayMs: number;
  reason: ReconnectReason;
}

export function evaluateAutoReconnect(params: {
  wasConnected: boolean;
  switchingWindowsSession: boolean;
  wasDisplayTransitioning: boolean;
  userDisconnected: boolean;
  canConnect: boolean;
  errorCode: string;
  attemptCount: number;
  peerPlatform?: string;
}): AutoReconnectDecision {
  const {
    wasConnected,
    switchingWindowsSession,
    wasDisplayTransitioning,
    userDisconnected,
    canConnect,
    errorCode,
    attemptCount,
    peerPlatform,
  } = params;

  const reason: ReconnectReason = switchingWindowsSession
    ? 'windowsSessionSwitch'
    : errorCode === 'displayTransition' ||
        wasDisplayTransitioning ||
        peerPlatform === 'Windows'
      ? 'rdpOrDisplaySwitch'
      : 'networkDrop';

  if (
    !canConnect ||
    userDisconnected ||
    (!wasConnected && !switchingWindowsSession) ||
    attemptCount >= MAX_AUTO_RECONNECT_ATTEMPTS ||
    !RECOVERABLE_RECONNECT_ERRORS.has(errorCode)
  ) {
    return { shouldRetry: false, delayMs: 0, reason };
  }

  const schedule = switchingWindowsSession
    ? WINDOWS_SWITCH_BACKOFF_MS
    : RECONNECT_BACKOFF_MS;
  const delayMs =
    schedule[Math.min(attemptCount, schedule.length - 1)] ??
    RECONNECT_BACKOFF_MS[RECONNECT_BACKOFF_MS.length - 1];

  return { shouldRetry: true, delayMs, reason };
}
