import { describe, expect, test } from '@jest/globals';
import {
  evaluateAutoReconnect,
  MAX_AUTO_RECONNECT_ATTEMPTS,
  RECONNECT_BACKOFF_MS,
  WINDOWS_SWITCH_BACKOFF_MS,
} from './auto-reconnect';

describe('evaluateAutoReconnect', () => {
  test('retries transient drops after an established connection using bounded exponential backoff', () => {
    for (let attempt = 0; attempt < MAX_AUTO_RECONNECT_ATTEMPTS; attempt++) {
      const result = evaluateAutoReconnect({
        wasConnected: true,
        switchingWindowsSession: false,
        wasDisplayTransitioning: false,
        userDisconnected: false,
        canConnect: true,
        errorCode: 'transport',
        attemptCount: attempt,
        peerPlatform: 'Windows',
      });
      expect(result).toEqual({
        shouldRetry: true,
        delayMs: RECONNECT_BACKOFF_MS[attempt],
        reason: 'rdpOrDisplaySwitch',
      });
    }

    const exhausted = evaluateAutoReconnect({
      wasConnected: true,
      switchingWindowsSession: false,
      wasDisplayTransitioning: false,
      userDisconnected: false,
      canConnect: true,
      errorCode: 'transport',
      attemptCount: MAX_AUTO_RECONNECT_ATTEMPTS,
      peerPlatform: 'Windows',
    });
    expect(exhausted.shouldRetry).toBe(false);
  });

  test('uses dedicated reason and shorter backoff when switching Windows sessions', () => {
    const result = evaluateAutoReconnect({
      wasConnected: true,
      switchingWindowsSession: true,
      wasDisplayTransitioning: false,
      userDisconnected: false,
      canConnect: true,
      errorCode: 'transport',
      attemptCount: 0,
      peerPlatform: 'Windows',
    });
    expect(result).toEqual({
      shouldRetry: true,
      delayMs: WINDOWS_SWITCH_BACKOFF_MS[0],
      reason: 'windowsSessionSwitch',
    });
  });

  test('classifies non-Windows network drops separately from display/RDP transitions', () => {
    expect(
      evaluateAutoReconnect({
        wasConnected: true,
        switchingWindowsSession: false,
        wasDisplayTransitioning: false,
        userDisconnected: false,
        canConnect: true,
        errorCode: 'offline',
        attemptCount: 0,
        peerPlatform: 'Linux',
      }).reason,
    ).toBe('networkDrop');

    expect(
      evaluateAutoReconnect({
        wasConnected: true,
        switchingWindowsSession: false,
        wasDisplayTransitioning: true,
        userDisconnected: false,
        canConnect: true,
        errorCode: 'displayTransition',
        attemptCount: 0,
        peerPlatform: 'Linux',
      }).reason,
    ).toBe('rdpOrDisplaySwitch');
  });

  test.each([
    'denied',
    'password',
    'twoFactor',
    'authorization',
    'sessionExpired',
    'protocol',
    'identity',
    'encryption',
    'overload',
    'unsupported',
    'media',
    'worker',
    'cameraDenied',
    'cameraUnsupported',
    'noCamera',
    'cancelled',
    'configuration',
  ])('never auto-reconnects on non-recoverable error %s', (errorCode) => {
    const result = evaluateAutoReconnect({
      wasConnected: true,
      switchingWindowsSession: false,
      wasDisplayTransitioning: false,
      userDisconnected: false,
      canConnect: true,
      errorCode,
      attemptCount: 0,
      peerPlatform: 'Windows',
    });
    expect(result.shouldRetry).toBe(false);
  });

  test('never auto-reconnects when user initiated disconnect, permission was revoked, or connection never succeeded', () => {
    expect(
      evaluateAutoReconnect({
        wasConnected: true,
        switchingWindowsSession: false,
        wasDisplayTransitioning: false,
        userDisconnected: true,
        canConnect: true,
        errorCode: 'transport',
        attemptCount: 0,
      }).shouldRetry,
    ).toBe(false);

    expect(
      evaluateAutoReconnect({
        wasConnected: true,
        switchingWindowsSession: false,
        wasDisplayTransitioning: false,
        userDisconnected: false,
        canConnect: false,
        errorCode: 'transport',
        attemptCount: 0,
      }).shouldRetry,
    ).toBe(false);

    expect(
      evaluateAutoReconnect({
        wasConnected: false,
        switchingWindowsSession: false,
        wasDisplayTransitioning: false,
        userDisconnected: false,
        canConnect: true,
        errorCode: 'transport',
        attemptCount: 0,
      }).shouldRetry,
    ).toBe(false);
  });
});
