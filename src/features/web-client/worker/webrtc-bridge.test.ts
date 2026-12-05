/** @jest-environment node */
import { describe, expect, test } from '@jest/globals';
import {
  candidateMatchesPathMode,
  DATA_CHANNEL_LABEL,
  decodeWebRtcEndpoint,
  encodeWebRtcEndpoint,
  FRAG_END,
  parseIceCandidateInfo,
  WebRtcOfferer,
} from '../core/webrtc-transport';
import {
  createWorkerRtcBridge,
  isPrivateOrOverlayAddress,
  MainThreadRtcHost,
  type RtcToMainMessage,
  type RtcToWorkerMessage,
  readSelectedRoute,
} from './webrtc-bridge';

class FakeDataChannel {
  binaryType: BinaryType = 'arraybuffer';
  readyState: RTCDataChannelState = 'connecting';
  bufferedAmount = 0;
  bufferedAmountLowThreshold = 0;
  onopen: ((ev: Event) => void) | null = null;
  onbufferedamountlow: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onclose: ((ev: Event) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  sent: ArrayBuffer[] = [];
  closed = false;

  constructor(public readonly label: string) {}

  send(data: ArrayBuffer) {
    this.bufferedAmount += data.byteLength;
    this.sent.push(data);
  }
  drain() {
    this.bufferedAmount = 0;
    this.onbufferedamountlow?.(new Event('bufferedamountlow'));
  }
  close() {
    this.closed = true;
    this.readyState = 'closed';
  }
  emitOpen() {
    this.readyState = 'open';
    this.onopen?.(new Event('open'));
  }
  emitMessage(data: ArrayBuffer) {
    this.onmessage?.({ data } as MessageEvent);
  }
}

class FakePeerConnection {
  static instances: FakePeerConnection[] = [];
  connectionState: RTCPeerConnectionState = 'new';
  sctp = { maxMessageSize: 65536 };
  onicecandidate: ((ev: RTCPeerConnectionIceEvent) => void) | null = null;
  onconnectionstatechange: ((ev: Event) => void) | null = null;
  channel?: FakeDataChannel;
  localDesc?: RTCSessionDescriptionInit;
  remoteDesc?: RTCSessionDescriptionInit;
  addedIce: RTCIceCandidateInit[] = [];
  closed = false;

  constructor(public readonly config?: RTCConfiguration) {
    FakePeerConnection.instances.push(this);
  }
  createDataChannel(label: string) {
    this.channel = new FakeDataChannel(label);
    return this.channel as unknown as RTCDataChannel;
  }
  async createOffer(): Promise<RTCSessionDescriptionInit> {
    return {
      type: 'offer',
      sdp: 'v=0\r\na=fingerprint:sha-256 11:22\r\nm=application 9 UDP/DTLS/SCTP\r\n',
    };
  }
  async setLocalDescription(desc: RTCSessionDescriptionInit) {
    this.localDesc = desc;
  }
  async setRemoteDescription(desc: RTCSessionDescriptionInit) {
    this.remoteDesc = desc;
  }
  async addIceCandidate(candidate: RTCIceCandidateInit) {
    this.addedIce.push(candidate);
  }
  close() {
    this.closed = true;
    this.connectionState = 'closed';
  }
  emitLocalIce(candidate: string) {
    this.onicecandidate?.({
      candidate: {
        candidate,
        sdpMid: '0',
        sdpMLineIndex: 0,
      } as RTCIceCandidate,
    } as RTCPeerConnectionIceEvent);
  }
}

describe('Main-thread <-> Worker RTCPeerConnection bridge', () => {
  test('bridges WebRtcOfferer SDP, trickle ICE, early dc-message buffering, bufferedAmount drain, and closeAll reuse', async () => {
    FakePeerConnection.instances = [];
    let host!: MainThreadRtcHost;
    const workerBridge = createWorkerRtcBridge((msg: RtcToMainMessage) => {
      queueMicrotask(() => host.handleMessage(msg));
    });
    host = new MainThreadRtcHost(
      (msg: RtcToWorkerMessage) => {
        queueMicrotask(() => workerBridge.handleMessage(msg));
      },
      FakePeerConnection as unknown as typeof RTCPeerConnection,
    );

    const offerer = new WebRtcOfferer(
      [{ urls: 'stun:stun.example.com:3478' }],
      workerBridge.rtcFactory,
    );
    const localIce: string[] = [];
    offerer.onLocalIce((c) => localIce.push(c));

    const offerEndpoint = await offerer.createOffer();
    expect(offerEndpoint.startsWith('webrtc://')).toBe(true);
    expect(decodeWebRtcEndpoint(offerEndpoint).sdp).toContain('UDP/DTLS/SCTP');

    const hostPc = FakePeerConnection.instances[0];
    expect(hostPc).toBeDefined();
    expect(hostPc.channel?.label).toBe(DATA_CHANNEL_LABEL);
    expect(hostPc.config?.iceServers).toEqual([
      { urls: 'stun:stun.example.com:3478' },
    ]);

    hostPc.emitLocalIce('candidate:1 1 UDP 1 192.0.2.1 50000 typ host');
    const answerSdp =
      'v=0\r\na=fingerprint:sha-256 AA:BB\r\na=setup:active\r\n';
    await offerer.setRemoteAnswer(encodeWebRtcEndpoint('answer', answerSdp));
    await offerer.addRemoteIce(
      JSON.stringify({
        candidate: 'candidate:2 1 UDP 1 198.51.100.2 60000 typ srflx',
        sdpMid: '0',
        sdpMLineIndex: 0,
      }),
    );

    expect(localIce.map((c) => JSON.parse(c))).toEqual([
      {
        candidate: 'candidate:1 1 UDP 1 192.0.2.1 50000 typ host',
        sdpMid: '0',
        sdpMLineIndex: 0,
      },
    ]);
    expect(hostPc.remoteDesc).toEqual({
      type: 'answer',
      sdp: answerSdp,
    });
    expect(hostPc.addedIce).toEqual([
      {
        candidate: 'candidate:2 1 UDP 1 198.51.100.2 60000 typ srflx',
        sdpMid: '0',
        sdpMLineIndex: 0,
      },
    ]);

    const openPromise = offerer.whenOpen(2000);
    hostPc.channel!.emitOpen();
    // Emit a framed message immediately upon dc-open BEFORE asSocket() binds onmessage.
    hostPc.channel!.emitMessage(new Uint8Array([FRAG_END, 9, 8, 7]).buffer);
    await openPromise;
    await new Promise((r) => setTimeout(r, 10));

    const sock = offerer.asSocket();
    expect(sock.maxMessageSize).toBeUndefined();

    const incoming: Uint8Array[] = [];
    sock.onmessage = (ev: MessageEvent) => {
      incoming.push(new Uint8Array(ev.data as ArrayBuffer));
    };
    // Buffered early SignedId/frame must have drained when DataChannelSocket attached.
    expect(incoming.map((arr) => Array.from(arr))).toEqual([[9, 8, 7]]);

    // Sending updates bufferedAmount and drains back to 0 on bufferedamountlow.
    const outPayload = new Uint8Array([1, 2, 3, 4]).buffer;
    sock.send(outPayload);
    await new Promise((r) => setTimeout(r, 15));
    expect(hostPc.channel!.sent.length).toBe(1);
    expect(Array.from(new Uint8Array(hostPc.channel!.sent[0]))).toEqual([
      FRAG_END,
      1,
      2,
      3,
      4,
    ]);
    expect(sock.bufferedAmount).toBeGreaterThan(0);
    hostPc.channel!.drain();
    await new Promise((r) => setTimeout(r, 15));
    expect(sock.bufferedAmount).toBe(0);

    // FE #8 regression: a stale dc-buffered(ackSeq=1, bufferedAmount=0) arriving
    // after send #2 was queued must preserve send #2's in-flight bytes.
    sock.send(new Uint8Array([10, 20, 30]).buffer); // seq 2 (4 framed bytes)
    // Simulate a stale host ack for seq 1 before host processes seq 2.
    workerBridge.handleMessage({
      type: 'rtc',
      id: 1,
      op: 'dc-buffered',
      bufferedAmount: 0,
      ackSeq: 1,
    });
    expect(sock.bufferedAmount).toBe(4);
    await new Promise((r) => setTimeout(r, 15));
    hostPc.channel!.drain();
    await new Promise((r) => setTimeout(r, 15));
    expect(sock.bufferedAmount).toBe(0);

    // P0-1 regression: closeAll() closes current peer without disposing host so
    // a subsequent reconnect on the same worker still works.
    host.closeAll();
    expect(hostPc.closed).toBe(true);
    expect(hostPc.channel!.closed).toBe(true);

    const secondOfferer = new WebRtcOfferer(
      [{ urls: 'stun:stun.example.com:3478' }],
      workerBridge.rtcFactory,
    );
    const secondEndpoint = await secondOfferer.createOffer();
    expect(secondEndpoint.startsWith('webrtc://')).toBe(true);
    expect(FakePeerConnection.instances).toHaveLength(2);

    // After dispose(), further RPC calls reject cleanly rather than hanging.
    host.dispose();
    expect(FakePeerConnection.instances[1].closed).toBe(true);
    const afterDispose = new WebRtcOfferer(
      [{ urls: 'stun:stun.example.com:3478' }],
      workerBridge.rtcFactory,
    );
    await expect(afterDispose.createOffer()).rejects.toThrow(
      'RTC host disposed',
    );
  });

  test('rejects createOffer cleanly when browser RTCPeerConnection is unavailable or throws', async () => {
    let host!: MainThreadRtcHost;
    const workerBridge = createWorkerRtcBridge((msg: RtcToMainMessage) => {
      queueMicrotask(() => host.handleMessage(msg));
    });
    host = new MainThreadRtcHost((msg: RtcToWorkerMessage) => {
      queueMicrotask(() => workerBridge.handleMessage(msg));
    }, undefined);

    const offerer = new WebRtcOfferer(
      [{ urls: 'stun:stun.example.com:3478' }],
      workerBridge.rtcFactory,
    );
    await expect(offerer.createOffer()).rejects.toThrow('WebRTC unavailable');
    workerBridge.closeAll();
    host.dispose();

    // Constructor throwing on malformed RTCIceServer must not leak out of handleMessage.
    class ThrowingCtor {
      constructor() {
        throw new SyntaxError('Malformed ICE URL');
      }
    }
    let host2!: MainThreadRtcHost;
    const bridge2 = createWorkerRtcBridge((msg: RtcToMainMessage) => {
      queueMicrotask(() => host2.handleMessage(msg));
    });
    host2 = new MainThreadRtcHost(
      (msg: RtcToWorkerMessage) => {
        queueMicrotask(() => bridge2.handleMessage(msg));
      },
      ThrowingCtor as unknown as typeof RTCPeerConnection,
    );
    const offerer2 = new WebRtcOfferer(
      [{ urls: 'stun:stun.example.com:3478' }],
      bridge2.rtcFactory,
    );
    await expect(offerer2.createOffer()).rejects.toThrow('Malformed ICE URL');
    bridge2.closeAll();
    host2.dispose();
  });

  test('readSelectedRoute distinguishes direct LAN/overlay (no STUN/TURN) from STUN NAT traversal and TURN relay', async () => {
    const makePc = (entries: Array<Record<string, unknown>>) =>
      ({
        getStats: async () => new Map(entries.map((e, i) => [String(i), e])),
      }) as unknown as RTCPeerConnection;

    // 1. Direct EasyTier / LAN host pair: no STUN/TURN server used
    const direct = await readSelectedRoute(
      makePc([
        { type: 'transport', selectedCandidatePairId: 'pair-1' },
        {
          type: 'candidate-pair',
          id: 'pair-1',
          state: 'succeeded',
          nominated: true,
          localCandidateId: 'loc-1',
          remoteCandidateId: 'rem-1',
        },
        {
          type: 'local-candidate',
          id: 'loc-1',
          candidateType: 'host',
          protocol: 'udp',
        },
        {
          type: 'remote-candidate',
          id: 'rem-1',
          candidateType: 'host',
          protocol: 'udp',
          address: '10.144.144.10',
        },
      ]),
    );
    expect(direct).toEqual({
      candidateType: 'host',
      localCandidateType: 'host',
      remoteCandidateType: 'host',
      protocol: 'udp',
      remoteAddress: '10.144.144.10',
      iceServerUsage: 'none',
    });

    // 2. Peer-reflexive local socket connecting directly to Tailscale 100.64/10 overlay IP without STUN
    const overlayPrflx = await readSelectedRoute(
      makePc([
        {
          type: 'candidate-pair',
          id: 'pair-2',
          state: 'succeeded',
          nominated: true,
          localCandidateId: 'loc-2',
          remoteCandidateId: 'rem-2',
        },
        {
          type: 'local-candidate',
          id: 'loc-2',
          candidateType: 'prflx',
          protocol: 'udp',
        },
        {
          type: 'remote-candidate',
          id: 'rem-2',
          candidateType: 'host',
          protocol: 'udp',
          address: '100.64.12.8',
        },
      ]),
    );
    expect(overlayPrflx?.candidateType).toBe('host');
    expect(overlayPrflx?.iceServerUsage).toBe('none');
    expect(overlayPrflx?.remoteAddress).toBe('100.64.12.8');

    // 3. Public NAT traversal assisted by STUN
    const stunNat = await readSelectedRoute(
      makePc([
        {
          type: 'candidate-pair',
          id: 'pair-3',
          state: 'succeeded',
          nominated: true,
          localCandidateId: 'loc-3',
          remoteCandidateId: 'rem-3',
        },
        {
          type: 'local-candidate',
          id: 'loc-3',
          candidateType: 'srflx',
          protocol: 'udp',
          url: 'stun:stun.cloudflare.com:3478',
        },
        {
          type: 'remote-candidate',
          id: 'rem-3',
          candidateType: 'srflx',
          protocol: 'udp',
          address: '221.7.215.123',
        },
      ]),
    );
    expect(stunNat).toEqual({
      candidateType: 'srflx',
      localCandidateType: 'srflx',
      remoteCandidateType: 'srflx',
      protocol: 'udp',
      remoteAddress: '221.7.215.123',
      iceServerUrl: 'stun:stun.cloudflare.com:3478',
      iceServerUsage: 'stun',
    });

    // 4. Relayed via TURN server
    const turnRelay = await readSelectedRoute(
      makePc([
        {
          type: 'candidate-pair',
          id: 'pair-4',
          state: 'succeeded',
          nominated: true,
          localCandidateId: 'loc-4',
          remoteCandidateId: 'rem-4',
        },
        {
          type: 'local-candidate',
          id: 'loc-4',
          candidateType: 'relay',
          protocol: 'udp',
          url: 'turn:turn.example.com:3478',
        },
        {
          type: 'remote-candidate',
          id: 'rem-4',
          candidateType: 'srflx',
          protocol: 'udp',
          address: '221.7.215.123',
        },
      ]),
    );
    expect(turnRelay?.candidateType).toBe('relay');
    expect(turnRelay?.iceServerUsage).toBe('turn');

    // Unselected & un-nominated succeeded candidate pair must return undefined (never misreport route).
    const unnominated = await readSelectedRoute(
      makePc([
        {
          type: 'candidate-pair',
          id: 'pair-unselected',
          state: 'succeeded',
          nominated: false,
          localCandidateId: 'loc-u',
          remoteCandidateId: 'rem-u',
        },
        {
          type: 'local-candidate',
          id: 'loc-u',
          candidateType: 'relay',
          protocol: 'udp',
          url: 'turn:turn.example.com:3478',
        },
        {
          type: 'remote-candidate',
          id: 'rem-u',
          candidateType: 'srflx',
          protocol: 'udp',
          address: '221.7.215.123',
        },
      ]),
    );
    expect(unnominated).toBeUndefined();
  });

  test('candidateMatchesPathMode cleanly isolates host-only direct path from srflx/relay NAT path', () => {
    const hostCand = JSON.stringify({
      candidate:
        'candidate:1 1 udp 2130706431 10.144.144.10 57901 typ host generation 0',
    });
    const srflxCand = JSON.stringify({
      candidate:
        'candidate:2 1 udp 1694498815 221.7.215.123 55991 typ srflx raddr 0.0.0.0 rport 55991',
    });
    const relayCand = JSON.stringify({
      candidate:
        'candidate:3 1 udp 16777215 198.51.100.10 49152 typ relay raddr 0.0.0.0 rport 0',
    });

    expect(candidateMatchesPathMode(hostCand, 'direct')).toBe(true);
    expect(candidateMatchesPathMode(srflxCand, 'direct')).toBe(false);
    expect(candidateMatchesPathMode(relayCand, 'direct')).toBe(false);

    expect(candidateMatchesPathMode(hostCand, 'nat')).toBe(false);
    expect(candidateMatchesPathMode(srflxCand, 'nat')).toBe(true);
    expect(candidateMatchesPathMode(relayCand, 'nat')).toBe(true);

    expect(parseIceCandidateInfo(hostCand)).toEqual({
      type: 'host',
      address: '10.144.144.10',
    });
    expect(parseIceCandidateInfo(srflxCand)).toEqual({
      type: 'srflx',
      address: '221.7.215.123',
    });
    expect(
      parseIceCandidateInfo(
        JSON.stringify({ candidate: 'candidate:1 1 udp 1 typ srflx' }),
      ),
    ).toEqual({ type: 'srflx' });
    expect(parseIceCandidateInfo('invalid-json')).toBeUndefined();

    expect(isPrivateOrOverlayAddress('10.144.144.4')).toBe(true);
    expect(isPrivateOrOverlayAddress('100.64.1.2')).toBe(true);
    expect(isPrivateOrOverlayAddress('fe9a::1')).toBe(true);
    expect(isPrivateOrOverlayAddress('fd12::1')).toBe(true);
    expect(isPrivateOrOverlayAddress('10..0.1')).toBe(false);
    expect(isPrivateOrOverlayAddress('fc.example.com')).toBe(false);
    expect(isPrivateOrOverlayAddress('113.12.248.222')).toBe(false);
  });

  test('DataChannelSocket closes underlying RTCPeerConnection when remote closes channel', async () => {
    let fakePc: FakePeerConnection | undefined;
    class CapturingPc extends FakePeerConnection {
      constructor() {
        super();
        fakePc = this;
      }
    }
    const offerer = new WebRtcOfferer([], {
      RTCPeerConnection: CapturingPc as unknown as typeof RTCPeerConnection,
    });
    await offerer.createOffer();
    const openPromise = offerer.whenOpen(1000);
    fakePc?.channel?.emitOpen();
    await openPromise;
    const sock = offerer.asSocket();
    let closedSeen = false;
    sock.onclose = () => {
      closedSeen = true;
    };
    fakePc?.channel?.onclose?.(new Event('close'));
    expect(closedSeen).toBe(true);
    expect(fakePc?.closed).toBe(true);
    sock.close();
  });
});
