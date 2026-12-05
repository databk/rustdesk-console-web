/** @jest-environment node */
import { describe, expect, test } from '@jest/globals';
import { probeIceServers } from './ice-probe';

type FakeEvent =
  | { kind: 'candidate'; value: string | null }
  | { kind: 'error'; errorCode: number; url?: string }
  | { kind: 'complete' };

function makeFakeRtc(
  events: FakeEvent[],
  options: { throwOnConstruct?: boolean } = {},
) {
  let closed = false;
  let passedConfig: RTCConfiguration | undefined;

  class FakePeerConnection {
    iceGatheringState: RTCIceGatheringState = 'new';
    onicecandidate: ((ev: RTCPeerConnectionIceEvent) => void) | null = null;
    onicegatheringstatechange: (() => void) | null = null;
    onicecandidateerror: ((ev: RTCPeerConnectionIceErrorEvent) => void) | null =
      null;

    constructor(config?: RTCConfiguration) {
      if (options.throwOnConstruct) {
        throw new SyntaxError('Invalid ICE server');
      }
      passedConfig = config;
    }

    createDataChannel() {
      return { close() {} } as unknown as RTCDataChannel;
    }

    async createOffer(): Promise<RTCSessionDescriptionInit> {
      return { type: 'offer', sdp: 'v=0\r\n' };
    }

    async setLocalDescription() {
      this.iceGatheringState = 'gathering';
      queueMicrotask(() => {
        for (const ev of events) {
          if (closed) break;
          if (ev.kind === 'candidate') {
            this.onicecandidate?.({
              candidate: ev.value
                ? ({ candidate: ev.value } as RTCIceCandidate)
                : null,
            } as RTCPeerConnectionIceEvent);
          } else if (ev.kind === 'error') {
            this.onicecandidateerror?.({
              errorCode: ev.errorCode,
              url: ev.url ?? '',
            } as RTCPeerConnectionIceErrorEvent);
          } else if (ev.kind === 'complete') {
            this.iceGatheringState = 'complete';
            this.onicegatheringstatechange?.();
          }
        }
      });
    }

    close() {
      closed = true;
    }
  }

  return {
    ctor: FakePeerConnection as unknown as typeof RTCPeerConnection,
    wasClosed: () => closed,
    config: () => passedConfig,
  };
}

describe('probeIceServers', () => {
  test('reports ok when STUN gathers srflx candidate using built-in defaults', async () => {
    const fake = makeFakeRtc([
      {
        kind: 'candidate',
        value: 'candidate:1 1 udp 2122260223 192.168.1.5 50000 typ host',
      },
      {
        kind: 'candidate',
        value:
          'candidate:2 1 udp 1686052607 203.0.113.10 50000 typ srflx raddr 192.168.1.5 rport 50000',
      },
    ]);
    const res = await probeIceServers([], {
      rtcCtor: fake.ctor,
      timeoutMs: 500,
    });
    expect(res.status).toBe('ok');
    expect(res.code).toBe('ok');
    expect(res.candidates).toEqual({ host: true, srflx: true, relay: false });
    expect(res.hasTurn).toBe(false);
    expect(res.serverCount).toBe(4);
    expect(res.latencyMs).not.toBeNull();
    expect(fake.wasClosed()).toBe(true);
    expect(fake.config()?.iceServers?.length).toBe(4);
  });

  test('reports host_only warning when STUN fails to produce srflx candidates', async () => {
    const fake = makeFakeRtc([
      {
        kind: 'candidate',
        value: 'candidate:1 1 udp 2122260223 192.168.1.5 50000 typ host',
      },
      { kind: 'error', errorCode: 701, url: 'stun:stun.example.com:3478' },
      { kind: 'complete' },
    ]);
    const res = await probeIceServers(
      [{ urls: 'stun:stun.example.com:3478' }],
      {
        rtcCtor: fake.ctor,
        timeoutMs: 500,
      },
    );
    expect(res).toMatchObject({
      status: 'warn',
      code: 'host_only',
      errorCode: 701,
      failedUrl: 'stun:stun.example.com:3478',
      candidates: { host: true, srflx: false, relay: false },
    });
    expect(fake.wasClosed()).toBe(true);
  });

  test('reports turn_auth_failed on 401 and turn_partial when TURN relay is missing', async () => {
    const authFail = makeFakeRtc([
      {
        kind: 'candidate',
        value: 'candidate:1 1 udp 2122260223 192.168.1.5 50000 typ host',
      },
      { kind: 'error', errorCode: 401, url: 'turn:turn.example.com:3478' },
      { kind: 'complete' },
    ]);
    const r1 = await probeIceServers(
      [
        {
          urls: 'turn:turn.example.com:3478',
          username: 'u',
          credential: 'wrong',
        },
      ],
      { rtcCtor: authFail.ctor, timeoutMs: 500 },
    );
    expect(r1).toMatchObject({
      status: 'error',
      code: 'turn_auth_failed',
      errorCode: 401,
      failedUrl: 'turn:turn.example.com:3478',
    });

    const partial = makeFakeRtc([
      {
        kind: 'candidate',
        value: 'candidate:2 1 udp 1686052607 203.0.113.10 50000 typ srflx',
      },
      { kind: 'error', errorCode: 701, url: 'turn:turn.example.com:3478' },
      { kind: 'complete' },
    ]);
    const r2 = await probeIceServers(
      [
        { urls: 'stun:stun.example.com:3478' },
        { urls: 'turn:turn.example.com:3478', username: 'u', credential: 'p' },
      ],
      { rtcCtor: partial.ctor, timeoutMs: 500 },
    );
    expect(r2).toMatchObject({
      status: 'warn',
      code: 'turn_partial',
      hasTurn: true,
      candidates: { host: false, srflx: true, relay: false },
    });
  });

  test('reports ok when TURN gathers relay candidate', async () => {
    const fake = makeFakeRtc([
      {
        kind: 'candidate',
        value: 'candidate:3 1 udp 16777215 198.51.100.2 60000 typ relay',
      },
    ]);
    const res = await probeIceServers(
      [{ urls: 'turn:turn.example.com:3478', username: 'u', credential: 'p' }],
      { rtcCtor: fake.ctor, timeoutMs: 500 },
    );
    expect(res).toMatchObject({
      status: 'ok',
      code: 'ok',
      hasTurn: true,
      candidates: { host: false, srflx: false, relay: true },
    });
  });

  test('reports invalid_config and webrtc_unavailable cleanly', async () => {
    const bad = makeFakeRtc([], { throwOnConstruct: true });
    const r1 = await probeIceServers([{ urls: 'stun:bad' }], {
      rtcCtor: bad.ctor,
    });
    expect(r1).toMatchObject({ status: 'error', code: 'invalid_config' });

    const r2 = await probeIceServers([], {
      rtcCtor: undefined,
    });
    expect(r2).toMatchObject({ status: 'error', code: 'webrtc_unavailable' });
  });
});
