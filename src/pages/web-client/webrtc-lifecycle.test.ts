/** @jest-environment node */
import { afterEach, describe, expect, jest, test } from '@jest/globals';

jest.mock('@/services/rustdesk-console/webClient', () => ({
  getWebClientSessionStatus: jest.fn(),
  markWebClientWebRtcOpen: jest.fn(),
  webClientHttpStatus: (error: unknown) =>
    (error as { response?: { status?: number } })?.response?.status,
}));

import { WebRtcSessionLifecycle } from './webrtc-lifecycle';

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('WebRtcSessionLifecycle', () => {
  test('confirms takeover, acknowledges worker, and resets consecutive failures on active status', async () => {
    jest.useFakeTimers();
    const markOpen = jest.fn(
      async (_guid: string, _opts?: { signal?: AbortSignal }) => ({
        active: true as const,
      }),
    );
    const checkStatus = jest
      .fn<
        (
          guid: string,
          opts?: { signal?: AbortSignal },
        ) => Promise<{ active: true; transport: 'webrtc' | 'relay' }>
      >()
      .mockRejectedValueOnce({ response: { status: 503 } })
      .mockRejectedValueOnce({ response: { status: 503 } })
      .mockResolvedValueOnce({ active: true, transport: 'webrtc' })
      .mockRejectedValueOnce({ response: { status: 503 } });

    const onConfirmed = jest.fn();
    const onAck = jest.fn();
    const onRevoked = jest.fn();
    const lifecycle = new WebRtcSessionLifecycle({ markOpen, checkStatus });

    lifecycle.startTakeover({
      guid: 'guid-1',
      req: 42,
      ownerGen: 3,
      isCurrent: () => true,
      onConfirmed,
      onAck,
      onRevoked,
    });
    await Promise.resolve();
    expect(markOpen).toHaveBeenCalledWith(
      'guid-1',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(onConfirmed).toHaveBeenCalledTimes(1);
    expect(onAck).toHaveBeenCalledWith(42, 3, true);

    // 2 transient failures -> active resets counter -> 1 more transient failure still survives.
    for (let i = 0; i < 4; i += 1) {
      jest.advanceTimersByTime(15_000);
      await flush();
    }
    expect(checkStatus).toHaveBeenCalledTimes(4);
    expect(onRevoked).not.toHaveBeenCalled();

    lifecycle.stop();
    expect(jest.getTimerCount()).toBe(0);
  });

  test('revokes immediately on 401/403/404 and fails closed after 3 consecutive transient errors', async () => {
    jest.useFakeTimers();
    for (const [status, expectedCode] of [
      [401, 'sessionExpired'],
      [403, 'authorization'],
      [404, 'authorization'],
    ] as const) {
      const lifecycle = new WebRtcSessionLifecycle({
        markOpen: async () => ({ active: true }),
        checkStatus: async () => {
          throw { response: { status } };
        },
      });
      const onRevoked = jest.fn();
      lifecycle.startTakeover({
        guid: `guid-${status}`,
        ownerGen: 1,
        isCurrent: () => true,
        onConfirmed: () => {},
        onAck: () => {},
        onRevoked,
      });
      await flush();
      jest.advanceTimersByTime(15_000);
      await flush();
      expect(onRevoked).toHaveBeenCalledWith(expectedCode);
      lifecycle.stop();
    }

    // 3 consecutive 429/503 transient errors fail closed with 'transport'.
    const onRevoked = jest.fn();
    const transient = new WebRtcSessionLifecycle({
      markOpen: async () => ({ active: true }),
      checkStatus: async () => {
        throw { response: { status: 429 } };
      },
    });
    transient.startTakeover({
      guid: 'guid-429',
      ownerGen: 2,
      isCurrent: () => true,
      onConfirmed: () => {},
      onAck: () => {},
      onRevoked,
    });
    await flush();
    for (let i = 0; i < 2; i += 1) {
      jest.advanceTimersByTime(15_000);
      await flush();
    }
    expect(onRevoked).not.toHaveBeenCalled();
    jest.advanceTimersByTime(15_000);
    await flush();
    expect(onRevoked).toHaveBeenCalledWith('transport');
    transient.stop();
  });

  test('stop() aborts in-flight takeover and suppresses late callbacks', async () => {
    let observedSignal: AbortSignal | undefined;
    let resolveOpen!: (v: { active: true }) => void;
    const markOpen = jest.fn(
      (_guid: string, opts?: { signal?: AbortSignal }) => {
        observedSignal = opts?.signal;
        return new Promise<{ active: true }>((resolve) => {
          resolveOpen = resolve;
        });
      },
    );
    const onConfirmed = jest.fn();
    const onAck = jest.fn();
    const lifecycle = new WebRtcSessionLifecycle({ markOpen });
    lifecycle.startTakeover({
      guid: 'guid-abort',
      req: 9,
      ownerGen: 5,
      isCurrent: () => true,
      onConfirmed,
      onAck,
      onRevoked: () => {},
    });
    expect(observedSignal?.aborted).toBe(false);
    lifecycle.stop();
    expect(observedSignal?.aborted).toBe(true);
    resolveOpen({ active: true });
    await Promise.resolve();
    expect(onConfirmed).not.toHaveBeenCalled();
    expect(onAck).not.toHaveBeenCalled();
  });
});
