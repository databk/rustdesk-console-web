/** @jest-environment node */
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from '@jest/globals';
import { hbb } from '../protocol';
import { encodeWebRtcEndpoint } from './webrtc-transport';

type RtcFactory = import('./webrtc-transport').RtcFactory;
type TransportSocket = import('./transport').TransportSocket;
type WebClientGrant = import('./gateway').WebClientGrant;

const mockCreateWebClientSession =
  jest.fn<(targetId: string) => Promise<WebClientGrant>>();
const mockEndWebClientSession = jest.fn<(guid: string) => Promise<void>>();
const mockGatewaySocketFactory =
  jest.fn<() => (url: string) => TransportSocket>();

jest.mock('@/services/rustdesk-console/webClient', () => ({
  createWebClientSession: (targetId: string) =>
    mockCreateWebClientSession(targetId),
  endWebClientSession: (guid: string) => mockEndWebClientSession(guid),
  webClientHttpStatus: (error: unknown) =>
    (error as { response?: { status?: number } })?.response?.status,
}));

jest.mock('./gateway', () => ({
  gatewaySocketFactory: () => mockGatewaySocketFactory(),
}));

import { probeWebRtcHandshake } from './p2p-probe';

const LOCAL_FP = 'sha-256 11:22:33:44';
const REMOTE_FP = 'sha-256 AA:BB:CC:DD';
const ANSWER_SDP = `v=0\r\na=fingerprint:${REMOTE_FP}\r\na=setup:active\r\n`;

interface AttemptPlan {
  localCandidates?: string[];
  remoteCandidates?: string[];
  outcome: 'open' | 'ice_failed' | 'hang';
  selectedRoute?: {
    candidateType: 'host' | 'srflx' | 'relay';
    protocol: 'udp' | 'tcp';
    address: string;
    url?: string;
  };
}

class FakeSignalingSocket implements TransportSocket {
  binaryType: BinaryType = 'arraybuffer';
  readyState = 1;
  bufferedAmount = 0;
  onopen: WebSocket['onopen'] = null;
  onmessage: WebSocket['onmessage'] = null;
  onclose: WebSocket['onclose'] = null;
  onerror: WebSocket['onerror'] = null;

  constructor(private readonly onSendBytes: (bytes: Uint8Array) => void) {}

  send(data: string | ArrayBufferLike | Blob | ArrayBufferView): void {
    if (data instanceof ArrayBuffer) {
      this.onSendBytes(new Uint8Array(data));
      return;
    }
    if (ArrayBuffer.isView(data)) {
      this.onSendBytes(
        new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
      );
    }
  }

  receive(bytes: Uint8Array): void {
    queueMicrotask(() => {
      if (this.readyState !== 1) return;
      const handler = this.onmessage as ((event: MessageEvent) => void) | null;
      handler?.({
        data: new Uint8Array(bytes).buffer,
      } as MessageEvent);
    });
  }

  close(): void {
    this.readyState = 3;
  }
}

function makeProbeHarness(plans: AttemptPlan[]) {
  const seenModes: Array<'nat' | 'direct'> = [];
  let pcIndex = 0;
  let socketIndex = 0;

  mockGatewaySocketFactory.mockImplementation(() => () => {
    const plan = plans[socketIndex++] ?? { outcome: 'ice_failed' };
    const socket = new FakeSignalingSocket((bytes) => {
      const msg = hbb.RendezvousMessage.decode(bytes);
      if (!msg.punchHoleRequest) return;
      socket.receive(
        hbb.RendezvousMessage.encode({
          relayResponse: {
            uuid: `uuid-${socketIndex}`,
            version: '1.5.3',
            relayServer: 'example.test:21117',
            webrtcSdpAnswer: encodeWebRtcEndpoint('answer', ANSWER_SDP),
          },
        }).finish(),
      );
      for (const candidate of plan.remoteCandidates ?? []) {
        socket.receive(
          hbb.RendezvousMessage.encode({
            iceCandidate: {
              id: msg.punchHoleRequest.id ?? '123456789',
              sessionKey: LOCAL_FP,
              candidate: JSON.stringify({
                candidate,
                sdpMid: '0',
                sdpMLineIndex: 0,
              }),
            },
          }).finish(),
        );
      }
    });
    return socket;
  });

  const rtcFactory: RtcFactory = {
    RTCPeerConnection: function (
      this: unknown,
      config?: RTCConfiguration,
    ): RTCPeerConnection {
      const mode: 'nat' | 'direct' =
        (config?.iceServers?.length ?? 0) > 0 ? 'nat' : 'direct';
      seenModes.push(mode);
      const plan = plans[pcIndex++] ?? { outcome: 'ice_failed' };
      const channel = {
        label: 'bootstrap',
        binaryType: 'arraybuffer' as BinaryType,
        readyState: 'connecting' as RTCDataChannelState,
        bufferedAmount: 0,
        onopen: null as ((ev: Event) => void) | null,
        onmessage: null as ((ev: MessageEvent) => void) | null,
        onclose: null as (() => void) | null,
        onerror: null as ((ev: Event) => void) | null,
        send() {},
        close() {
          this.readyState = 'closed';
          this.onclose?.();
        },
      };
      let pendingTimer: ReturnType<typeof setTimeout> | undefined;
      const pc = {
        connectionState: 'new' as RTCPeerConnectionState,
        onicecandidate: null as
          | ((ev: RTCPeerConnectionIceEvent) => void)
          | null,
        onconnectionstatechange: null as (() => void) | null,
        createDataChannel() {
          return channel as unknown as RTCDataChannel;
        },
        async createOffer() {
          return {
            type: 'offer' as RTCSdpType,
            sdp: `v=0\r\na=fingerprint:${LOCAL_FP}\r\nm=application 9 UDP/DTLS/SCTP\r\n`,
          };
        },
        async setLocalDescription() {
          for (const candidate of plan.localCandidates ?? []) {
            this.onicecandidate?.({
              candidate: {
                candidate,
                sdpMid: '0',
                sdpMLineIndex: 0,
              },
            } as unknown as RTCPeerConnectionIceEvent);
          }
        },
        async setRemoteDescription() {
          if (plan.outcome === 'open') {
            pendingTimer = setTimeout(() => {
              channel.readyState = 'open';
              channel.onopen?.(new Event('open'));
            }, 0);
          } else if (plan.outcome === 'ice_failed') {
            pendingTimer = setTimeout(() => {
              this.connectionState = 'failed';
              this.onconnectionstatechange?.();
            }, 0);
          }
        },
        async addIceCandidate() {},
        async getStats() {
          const stats = new Map<string, Record<string, unknown>>();
          if (plan.selectedRoute) {
            stats.set('pair-1', {
              id: 'pair-1',
              type: 'candidate-pair',
              state: 'succeeded',
              nominated: true,
              localCandidateId: 'local-1',
              remoteCandidateId: 'remote-1',
            });
            stats.set('local-1', {
              id: 'local-1',
              type: 'local-candidate',
              candidateType: plan.selectedRoute.candidateType,
              protocol: plan.selectedRoute.protocol,
              url: plan.selectedRoute.url,
            });
            stats.set('remote-1', {
              id: 'remote-1',
              type: 'remote-candidate',
              candidateType: plan.selectedRoute.candidateType,
              protocol: plan.selectedRoute.protocol,
              address: plan.selectedRoute.address,
            });
          }
          return stats as unknown as RTCStatsReport;
        },
        close() {
          if (pendingTimer) {
            clearTimeout(pendingTimer);
            pendingTimer = undefined;
          }
        },
      };
      return pc as unknown as RTCPeerConnection;
    } as unknown as typeof RTCPeerConnection,
  };

  return { rtcFactory, seenModes };
}

describe('probeWebRtcHandshake', () => {
  let grantSeq = 0;

  beforeEach(() => {
    grantSeq = 0;
    mockCreateWebClientSession.mockReset();
    mockEndWebClientSession.mockReset();
    mockGatewaySocketFactory.mockReset();

    mockCreateWebClientSession.mockImplementation(async () => ({
      sessionGuid: `grant-${++grantSeq}`,
      gatewayPath: '/api/web-client/socket',
      tickets: {
        rendezvous: `rv-${grantSeq}`,
        relay: `rl-${grantSeq}`,
      },
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    }));
    mockEndWebClientSession.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('continues to direct LAN/overlay probe when single-shot NAT probe receives no remote ICE', async () => {
    const { rtcFactory, seenModes } = makeProbeHarness([
      {
        localCandidates: [
          'candidate:1 1 udp 1686052607 203.0.113.5 50000 typ srflx raddr 192.168.1.5 rport 50000',
        ],
        remoteCandidates: [],
        outcome: 'ice_failed',
      },
      {
        localCandidates: [
          'candidate:2 1 udp 2122260223 10.144.144.2 50001 typ host',
        ],
        remoteCandidates: [
          'candidate:3 1 udp 2122260223 10.144.144.10 50002 typ host',
        ],
        outcome: 'open',
        selectedRoute: {
          candidateType: 'host',
          protocol: 'udp',
          address: '10.144.144.10',
        },
      },
    ]);

    const result = await probeWebRtcHandshake({
      targetId: '1855359892',
      serverPublicKey: Buffer.alloc(32, 7).toString('base64'),
      iceServers: [{ urls: 'stun:stun.example.test:3478' }],
      origin: 'https://console.example.com',
      timeoutMs: 1000,
      rtcFactory,
    });

    expect(seenModes).toEqual(['nat', 'direct']);
    expect(result.status).toBe('ok');
    expect(result.code).toBe('ok');
    expect(result.nat).toMatchObject({
      mode: 'nat',
      status: 'error',
      code: 'no_remote_ice',
    });
    expect(result.direct).toMatchObject({
      mode: 'direct',
      status: 'ok',
      code: 'ok',
      candidateType: 'host',
      protocol: 'udp',
      remoteAddress: '10.144.144.10',
      iceServerUsage: 'none',
    });
    expect(mockCreateWebClientSession).toHaveBeenCalledTimes(2);
    expect(mockEndWebClientSession).toHaveBeenCalledWith('grant-1');
    expect(mockEndWebClientSession).toHaveBeenCalledWith('grant-2');
  });

  test('promotes to top-level no_remote_ice only when both NAT and direct probes receive no remote ICE', async () => {
    const { rtcFactory, seenModes } = makeProbeHarness([
      { remoteCandidates: [], outcome: 'ice_failed' },
      { remoteCandidates: [], outcome: 'ice_failed' },
    ]);

    const result = await probeWebRtcHandshake({
      targetId: '1855359892',
      serverPublicKey: Buffer.alloc(32, 7).toString('base64'),
      iceServers: [{ urls: 'stun:stun.example.test:3478' }],
      origin: 'https://console.example.com',
      timeoutMs: 1000,
      rtcFactory,
    });

    expect(seenModes).toEqual(['nat', 'direct']);
    expect(result.status).toBe('error');
    expect(result.code).toBe('no_remote_ice');
    expect(result.nat).toBeUndefined();
    expect(result.direct).toBeUndefined();
    expect(mockCreateWebClientSession).toHaveBeenCalledTimes(2);
    expect(mockEndWebClientSession).toHaveBeenCalledTimes(2);
  });

  test('settles NAT as same_nat_no_hairpin without retrying NAT and still runs direct probe', async () => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'nextTick'] });
    const { rtcFactory, seenModes } = makeProbeHarness([
      {
        localCandidates: [
          'candidate:1 1 udp 1686052607 198.51.100.77 50000 typ srflx raddr 192.168.1.5 rport 50000',
        ],
        remoteCandidates: [
          'candidate:2 1 udp 1686052607 198.51.100.77 51000 typ srflx raddr 192.168.1.8 rport 51000',
        ],
        outcome: 'hang',
      },
      {
        localCandidates: [
          'candidate:3 1 udp 2122260223 192.168.1.5 50001 typ host',
        ],
        remoteCandidates: [
          'candidate:4 1 udp 2122260223 192.168.1.8 50002 typ host',
        ],
        outcome: 'open',
        selectedRoute: {
          candidateType: 'host',
          protocol: 'udp',
          address: '192.168.1.8',
        },
      },
    ]);

    const probePromise = probeWebRtcHandshake({
      targetId: '1855359892',
      serverPublicKey: Buffer.alloc(32, 7).toString('base64'),
      iceServers: [{ urls: 'stun:stun.example.test:3478' }],
      origin: 'https://console.example.com',
      timeoutMs: 2800,
      rtcFactory,
    });

    await jest.advanceTimersByTimeAsync(1600);
    const result = await probePromise;

    expect(seenModes).toEqual(['nat', 'direct']);
    expect(result.status).toBe('ok');
    expect(result.nat).toMatchObject({
      mode: 'nat',
      status: 'error',
      code: 'same_nat_no_hairpin',
    });
    expect(result.direct).toMatchObject({
      mode: 'direct',
      status: 'ok',
      code: 'ok',
      remoteAddress: '192.168.1.8',
    });
    expect(mockCreateWebClientSession).toHaveBeenCalledTimes(2);
    expect(mockEndWebClientSession).toHaveBeenCalledTimes(2);
  });

  test('revokes temporary grant if aborted while createWebClientSession is still in flight', async () => {
    let resolveGrant!: (grant: WebClientGrant) => void;
    mockCreateWebClientSession.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveGrant = resolve;
        }),
    );
    const { rtcFactory } = makeProbeHarness([]);
    const controller = new AbortController();

    const probePromise = probeWebRtcHandshake({
      targetId: '1855359892',
      serverPublicKey: Buffer.alloc(32, 7).toString('base64'),
      origin: 'https://console.example.com',
      signal: controller.signal,
      rtcFactory,
    });

    controller.abort();
    const result = await probePromise;
    expect(result.status).toBe('error');
    expect(result.code).toBe('aborted');

    resolveGrant({
      sessionGuid: 'late-grant-99',
      gatewayPath: '/api/web-client/socket',
      tickets: { rendezvous: 'late-rv', relay: 'late-rl' },
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mockEndWebClientSession).toHaveBeenCalledWith('late-grant-99');
  });

  test('still runs direct LAN probe when browser rejects configured NAT ICE servers', async () => {
    const { rtcFactory: directFactory, seenModes } = makeProbeHarness([
      {
        localCandidates: [
          'candidate:1 1 udp 2122260223 10.144.144.2 50001 typ host',
        ],
        remoteCandidates: [
          'candidate:2 1 udp 2122260223 10.144.144.10 50002 typ host',
        ],
        outcome: 'open',
        selectedRoute: {
          candidateType: 'host',
          protocol: 'udp',
          address: '10.144.144.10',
        },
      },
    ]);
    const throwingNatFactory: RtcFactory = {
      RTCPeerConnection: function (
        this: unknown,
        config?: RTCConfiguration,
      ): RTCPeerConnection {
        if ((config?.iceServers?.length ?? 0) > 0) {
          throw new SyntaxError('Browser rejected ICE server URL');
        }
        return new directFactory.RTCPeerConnection(config);
      } as unknown as typeof RTCPeerConnection,
    };

    const result = await probeWebRtcHandshake({
      targetId: '1855359892',
      serverPublicKey: Buffer.alloc(32, 7).toString('base64'),
      iceServers: [{ urls: 'stun:bad.example.test:3478' }],
      origin: 'https://console.example.com',
      timeoutMs: 1000,
      rtcFactory: throwingNatFactory,
    });

    expect(seenModes).toEqual(['direct']);
    expect(result.status).toBe('ok');
    expect(result.nat).toMatchObject({
      mode: 'nat',
      status: 'error',
      code: 'ice_failed',
    });
    expect(result.direct).toMatchObject({
      mode: 'direct',
      status: 'ok',
      code: 'ok',
      remoteAddress: '10.144.144.10',
    });
  });
});
