/** @jest-environment node */
import { afterEach, expect, jest, test } from '@jest/globals';
import { SessionError } from './errors';
import {
  DATA_CHANNEL_LABEL,
  decodeWebRtcEndpoint,
  encodeWebRtcEndpoint,
  extractSdpDtlsFingerprint,
  FRAG_END,
  FRAG_MORE,
  MAX_FRAGMENT_PAYLOAD,
  MAX_RX_FRAGMENTS,
  WebRtcOfferer,
} from './webrtc-transport';

const OFFER_FP = 'sha-256 11:22:33:44';
const ANSWER_FP = 'sha-256 AA:BB:CC:DD';
const SAMPLE_OFFER_SDP = [
  'v=0',
  `a=fingerprint:${OFFER_FP}`,
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
  'a=candidate:1 1 udp 2113929471 192.168.1.2 50000 typ host',
  'a=end-of-candidates',
  '',
].join('\r\n');
const SAMPLE_ANSWER_SDP = [
  'v=0',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
  `a=fingerprint:${ANSWER_FP}`,
  'a=setup:active',
  '',
].join('\r\n');

class MockChannel {
  label = 'bootstrap';
  ordered = true;
  binaryType: BinaryType = 'blob';
  readyState: RTCDataChannelState = 'connecting';
  bufferedAmount = 0;
  onopen: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  sent: ArrayBuffer[] = [];
  send(data: ArrayBuffer) {
    this.sent.push(data);
  }
  close() {
    this.readyState = 'closed';
    this.onclose?.();
  }
  open() {
    this.readyState = 'open';
    this.onopen?.(new Event('open'));
  }
  receive(data: ArrayBuffer) {
    this.onmessage?.({ data } as MessageEvent);
  }
}

class MockPC {
  iceServers?: RTCIceServer[];
  onicecandidate: ((ev: RTCPeerConnectionIceEvent) => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  connectionState: RTCPeerConnectionState = 'new';
  localDescription: RTCSessionDescriptionInit | null = null;
  remoteDescription: RTCSessionDescriptionInit | null = null;
  channel?: MockChannel;
  addedIce: RTCIceCandidateInit[] = [];
  closed = false;
  emitEarlyIce = false;
  constructor(config?: RTCConfiguration) {
    this.iceServers = config?.iceServers;
  }
  createDataChannel(label: string) {
    this.channel = new MockChannel();
    this.channel.label = label;
    return this.channel as unknown as RTCDataChannel;
  }
  async createOffer() {
    return {
      type: 'offer' as RTCSdpType,
      sdp: SAMPLE_OFFER_SDP,
    };
  }
  async setLocalDescription(desc: RTCSessionDescriptionInit) {
    this.localDescription = desc;
    if (this.emitEarlyIce) {
      this.emitIce('candidate:0 1 udp 2113929471 192.168.1.1 49999 typ host');
    }
  }
  async setRemoteDescription(desc: RTCSessionDescriptionInit) {
    this.remoteDescription = desc;
  }
  async addIceCandidate(candidate: RTCIceCandidateInit) {
    this.addedIce.push(candidate);
  }
  close() {
    this.closed = true;
    this.connectionState = 'closed';
  }
  emitIce(candidate: string) {
    this.onicecandidate?.({
      candidate: {
        candidate,
        sdpMid: '0',
        sdpMLineIndex: 0,
      },
    } as unknown as RTCPeerConnectionIceEvent);
  }
  emitState(state: RTCPeerConnectionState) {
    this.connectionState = state;
    this.onconnectionstatechange?.();
  }
}

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

function offerer(emitEarlyIce = false) {
  let pc!: MockPC;
  const Ctor = function (this: unknown, config?: RTCConfiguration) {
    pc = new MockPC(config);
    pc.emitEarlyIce = emitEarlyIce;
    return pc as unknown as RTCPeerConnection;
  } as unknown as typeof RTCPeerConnection;
  const instance = new WebRtcOfferer(
    [{ urls: 'stun:stun.example.test:3478' }],
    { RTCPeerConnection: Ctor },
  );
  return {
    get pc() {
      return pc;
    },
    instance,
  };
}

test('createOffer opens bootstrap DataChannel, strips inline candidates, and encodes webrtc:// envelope', async () => {
  const { pc, instance } = offerer();
  const endpoint = await instance.createOffer();
  expect(endpoint.startsWith('webrtc://')).toBe(true);
  expect(pc.channel?.label).toBe(DATA_CHANNEL_LABEL);
  expect(pc.localDescription?.type).toBe('offer');
  expect(instance.sessionKey).toBe(OFFER_FP);

  const decoded = decodeWebRtcEndpoint(endpoint);
  expect(decoded.type).toBe('offer');
  expect(decoded.sdp).toContain('m=application');
  expect(decoded.sdp).not.toContain('a=candidate:');
  expect(decoded.sdp).not.toContain('a=end-of-candidates');

  const rawJson = JSON.parse(
    Buffer.from(endpoint.slice('webrtc://'.length), 'base64').toString('utf8'),
  );
  expect(rawJson.ice_policy).toBe('all');
  expect(extractSdpDtlsFingerprint(SAMPLE_ANSWER_SDP)).toBe(ANSWER_FP);

  // RFC 8122 §5: media-level fingerprint in m=application overrides session-level
  // fingerprint for remote DTLS verification, while preferMediaLevel=false preserves
  // session-level priority for native session_key routing.
  const dualFpSdp = [
    'v=0',
    'a=fingerprint:sha-256 00:00:00:00',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
    `a=fingerprint:${ANSWER_FP}`,
    '',
  ].join('\r\n');
  expect(extractSdpDtlsFingerprint(dualFpSdp, true)).toBe(ANSWER_FP);
  expect(extractSdpDtlsFingerprint(dualFpSdp, false)).toBe(
    'sha-256 00:00:00:00',
  );
  await instance.setRemoteAnswer(encodeWebRtcEndpoint('answer', dualFpSdp));
  expect(instance.remoteFingerprint).toBe(ANSWER_FP);
});

test('early local ICE candidates generated during setLocalDescription buffer and flush in JSON format', async () => {
  const { pc, instance } = offerer(true);
  await instance.createOffer();
  const candidates: string[] = [];
  instance.onLocalIce((candidate: string) => candidates.push(candidate));
  pc.emitIce('candidate:1 1 udp 2113929471 192.168.1.2 50000 typ host');
  expect(candidates.map((raw) => JSON.parse(raw))).toEqual([
    {
      candidate: 'candidate:0 1 udp 2113929471 192.168.1.1 49999 typ host',
      sdpMid: '0',
      sdpMLineIndex: 0,
    },
    {
      candidate: 'candidate:1 1 udp 2113929471 192.168.1.2 50000 typ host',
      sdpMid: '0',
      sdpMLineIndex: 0,
    },
  ]);
});

test('remote JSON ICE candidates buffer before webrtc:// answer and skip one malformed candidate without stopping remaining flush', async () => {
  const { pc, instance } = offerer();
  await instance.createOffer();
  await instance.addRemoteIce('malformed-not-json');
  await instance.addRemoteIce(
    JSON.stringify({
      candidate: 'candidate:a',
      sdpMid: '0',
      sdpMLineIndex: 0,
    }),
  );
  await instance.addRemoteIce(
    JSON.stringify({ candidate: 'candidate:b', sdpMid: '0', sdpMLineIndex: 0 }),
  );
  expect(pc.addedIce).toHaveLength(0);
  await instance.setRemoteAnswer(
    encodeWebRtcEndpoint('answer', SAMPLE_ANSWER_SDP),
  );
  expect(instance.remoteFingerprint).toBe(ANSWER_FP);
  expect(pc.addedIce.map((c) => c.candidate)).toEqual([
    'candidate:a',
    'candidate:b',
  ]);
  await instance.addRemoteIce(JSON.stringify({ candidate: 'candidate:c' }));
  // End-of-candidates empty string is a safe no-op.
  await instance.addRemoteIce(JSON.stringify({ candidate: '' }));
  expect(pc.addedIce.map((c) => c.candidate)).toEqual([
    'candidate:a',
    'candidate:b',
    'candidate:c',
  ]);
});

test('setRemoteAnswer rejects empty or non-webrtc:// SDP and malformed ICE JSON', async () => {
  const { instance } = offerer();
  await instance.createOffer();
  await expect(instance.setRemoteAnswer('')).rejects.toThrow('protocol');
  await expect(
    instance.setRemoteAnswer('v=0\r\nm=application 9 UDP/DTLS/SCTP\r\n'),
  ).rejects.toThrow('protocol');
  await instance.setRemoteAnswer(
    encodeWebRtcEndpoint('answer', SAMPLE_ANSWER_SDP),
  );
  await expect(instance.addRemoteIce('not-json')).rejects.toThrow('protocol');
});

test('whenOpen resolves when the DataChannel opens', async () => {
  const { pc, instance } = offerer();
  await instance.createOffer();
  const opened = instance.whenOpen();
  pc.channel?.open();
  await expect(opened).resolves.toBe(pc.channel);
});

test('whenOpen rejects on timeout and clears timer on close()', async () => {
  jest.useFakeTimers();
  const { instance } = offerer();
  await instance.createOffer();
  const pending = expect(instance.whenOpen(20)).rejects.toThrow('timeout');
  jest.advanceTimersByTime(20);
  await pending;

  const second = offerer();
  await second.instance.createOffer();
  const cancelled = expect(second.instance.whenOpen(5000)).rejects.toThrow(
    'cancelled',
  );
  second.instance.close();
  await cancelled;
  expect(jest.getTimerCount()).toBe(0);
});

test('whenOpen rejects when the peer connection fails', async () => {
  const { pc, instance } = offerer();
  await instance.createOffer();
  const pending = expect(instance.whenOpen()).rejects.toThrow('transport');
  pc.emitState('failed');
  await pending;
});

test('asSocket frames and reassembles single-chunk, empty, and >60KB multi-fragment payloads', async () => {
  const { pc, instance } = offerer();
  await instance.createOffer();
  const socket = instance.asSocket();
  expect(socket.maxMessageSize).toBeUndefined();
  expect(socket.readyState).toBe(0);
  pc.channel?.open();
  expect(socket.readyState).toBe(1);

  // Small payload -> [FRAG_END, 1, 2, 3]
  socket.send(new Uint8Array([1, 2, 3]).buffer);
  expect(Array.from(new Uint8Array(pc.channel!.sent[0]))).toEqual([
    FRAG_END,
    1,
    2,
    3,
  ]);

  // Empty payload -> [FRAG_END]
  socket.send(new Uint8Array(0).buffer);
  expect(Array.from(new Uint8Array(pc.channel!.sent[1]))).toEqual([FRAG_END]);

  // Large payload > MAX_FRAGMENT_PAYLOAD -> FRAG_MORE + FRAG_END
  const big = new Uint8Array(MAX_FRAGMENT_PAYLOAD + 123);
  big.fill(0x5a);
  big[0] = 0x11;
  big[big.length - 1] = 0x99;
  socket.send(big.buffer);
  expect(pc.channel!.sent).toHaveLength(4);
  const frag1 = new Uint8Array(pc.channel!.sent[2]);
  const frag2 = new Uint8Array(pc.channel!.sent[3]);
  expect(frag1[0]).toBe(FRAG_MORE);
  expect(frag1.length).toBe(MAX_FRAGMENT_PAYLOAD + 1);
  expect(frag2[0]).toBe(FRAG_END);
  expect(frag2.length).toBe(124);

  // Reassemble fragmented incoming message
  const received: Uint8Array[] = [];
  socket.onmessage = (event) => {
    received.push(new Uint8Array(event.data));
  };
  pc.channel?.receive(frag1.buffer);
  expect(received).toHaveLength(0);
  pc.channel?.receive(frag2.buffer);
  expect(received).toHaveLength(1);
  expect(received[0]).toEqual(big);

  // Invalid fragment header closes the socket cleanly.
  const closed = jest.fn();
  socket.onclose = closed;
  pc.channel?.receive(new Uint8Array([FRAG_MORE]).buffer);
  expect(closed).toHaveBeenCalledTimes(1);
  expect(socket.readyState).toBe(3);

  // Exceeding MAX_RX_FRAGMENTS with 1-byte chunks fails closed to prevent OOM.
  const flood = offerer();
  await flood.instance.createOffer();
  const floodSock = flood.instance.asSocket();
  flood.pc.channel?.open();
  const floodClosed = jest.fn();
  floodSock.onclose = floodClosed;
  const tiny = new Uint8Array([FRAG_MORE, 0x41]).buffer;
  for (let i = 0; i <= MAX_RX_FRAGMENTS; i += 1) {
    flood.pc.channel?.receive(tiny);
  }
  expect(floodClosed).toHaveBeenCalledTimes(1);
  expect(floodSock.readyState).toBe(3);
});

test('close is idempotent and releases the peer connection', async () => {
  const { pc, instance } = offerer();
  await instance.createOffer();
  instance.close();
  instance.close();
  expect(pc.closed).toBe(true);
  await expect(instance.createOffer()).rejects.toThrow('protocol');
});

test('a missing RTCPeerConnection reports a configuration error', () => {
  expect(
    () =>
      new WebRtcOfferer([{ urls: 'stun:stun.example.test:3478' }], {
        RTCPeerConnection: undefined as unknown as typeof RTCPeerConnection,
      }),
  ).toThrow(SessionError);
});
