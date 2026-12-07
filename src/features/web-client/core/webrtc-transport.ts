import { SessionError } from './errors';
import type { IceServer } from './profile';
import { TRANSPORT_LIMITS, type TransportSocket } from './transport';

// Browser RTCPeerConnection is injected so unit tests can supply a fake.
export interface RtcFactory {
  RTCPeerConnection: typeof RTCPeerConnection;
}

// Mirrors RustDesk 1.5.0+ native WebRTCStream (`hbb_common/src/webrtc.rs`):
// single reliable in-band DataChannel labeled "bootstrap", webrtc:// base64 JSON
// SDP envelope carrying ice_policy, and 1-byte FRAG_END / FRAG_MORE framing.
export const DATA_CHANNEL_LABEL = 'bootstrap';
export const WEBRTC_ENDPOINT_PREFIX = 'webrtc://';
export const MAX_FRAGMENT_PAYLOAD = 60_000;
export const MAX_RX_FRAGMENTS = 8192;
export const FRAG_END = 0;
export const FRAG_MORE = 1;

// Native waits CONNECT_TIMEOUT for the data channel; the browser leg races
// against relay and this bound caps how long it holds the relay back.
const DEFAULT_OPEN_TIMEOUT = 15000;
const MAX_PENDING_ICE = 64;

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    const chunk = bytes.subarray(offset, offset + 0x8000);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function decodeUtf8Base64(encoded: string): string {
  if (!encoded || /[^A-Za-z0-9+/=]/.test(encoded)) {
    throw new SessionError('protocol');
  }
  try {
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new SessionError('protocol');
  }
}

/**
 * Extracts the bare `a=fingerprint:` value from an SDP.
 *
 * Per RFC 8122 §5 (`preferMediaLevel = true`, used for remote DTLS binding),
 * a media-level fingerprint inside `m=application` overrides a session-level
 * fingerprint. Pass `preferMediaLevel = false` when deriving the local
 * `sessionKey` to stay identical to native `WebRTCStream::get_key_for_sdp`.
 */
export function extractSdpDtlsFingerprint(
  sdp: string,
  preferMediaLevel = true,
): string {
  const lines = sdp.split(/\r?\n/);
  let inMedia = false;
  let inApplication = false;
  let sessionFingerprint = '';
  let appFingerprint = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('m=')) {
      inMedia = true;
      inApplication = line.startsWith('m=application ');
      continue;
    }
    if (line.startsWith('a=fingerprint:')) {
      const value = line.slice('a=fingerprint:'.length).trim();
      if (!value) continue;
      if (!inMedia && !sessionFingerprint) sessionFingerprint = value;
      else if (inApplication && !appFingerprint) appFingerprint = value;
    }
  }
  return preferMediaLevel
    ? appFingerprint || sessionFingerprint
    : sessionFingerprint || appFingerprint;
}

/**
 * Encodes an SDP into the RustDesk `webrtc://<base64-json>` endpoint wire
 * format, stripping inline candidates so trickle ICE rides separate messages
 * and declaring `ice_policy: "all"` when direct candidates are allowed.
 */
export function encodeWebRtcEndpoint(
  type: 'offer' | 'answer',
  sdp: string,
  relayOnly = false,
): string {
  const strippedLines: string[] = [];
  for (const raw of sdp.split(/\r?\n/)) {
    const line = raw.replace(/\r$/, '');
    if (
      !line ||
      line.startsWith('a=candidate:') ||
      line.startsWith('a=end-of-candidates')
    ) {
      continue;
    }
    strippedLines.push(line);
  }
  const strippedSdp =
    strippedLines.length > 0 ? `${strippedLines.join('\r\n')}\r\n` : '';
  const envelope: Record<string, string> = { type, sdp: strippedSdp };
  if (!relayOnly) {
    envelope.ice_policy = 'all';
  }
  return `${WEBRTC_ENDPOINT_PREFIX}${encodeUtf8Base64(JSON.stringify(envelope))}`;
}

export type P2pPathMode = 'direct' | 'nat';

export interface ParsedIceCandidateInfo {
  type: string;
  address?: string;
}

export function parseIceCandidateInfo(
  candidateJson: string,
): ParsedIceCandidateInfo | undefined {
  try {
    const parsed = JSON.parse(candidateJson) as { candidate?: unknown };
    if (typeof parsed.candidate !== 'string') return undefined;
    const trimmed = parsed.candidate.trim();
    if (!trimmed) return undefined;
    const tokens = trimmed.split(/\s+/);
    const typIdx = tokens.findIndex((t) => t.toLowerCase() === 'typ');
    if (typIdx < 0 || typIdx + 1 >= tokens.length) return undefined;
    const type = tokens[typIdx + 1].toLowerCase();
    // RFC 5245 candidate grammar puts connection-address at index 4 and `typ` at index 6.
    const address = typIdx >= 6 ? tokens[4].toLowerCase() : undefined;
    return { type, ...(address ? { address } : {}) };
  } catch {
    return undefined;
  }
}

export function parseIceCandidateType(
  candidateJson: string,
): string | undefined {
  return parseIceCandidateInfo(candidateJson)?.type;
}

export function candidateMatchesPathMode(
  candidateJson: string,
  mode: P2pPathMode,
): boolean {
  const typ = parseIceCandidateType(candidateJson);
  if (mode === 'direct') {
    return typ === 'host';
  }
  return typ === 'srflx' || typ === 'relay';
}

export function decodeWebRtcEndpoint(endpoint: string): {
  type: RTCSdpType;
  sdp: string;
} {
  if (!endpoint.startsWith(WEBRTC_ENDPOINT_PREFIX)) {
    throw new SessionError('protocol');
  }
  const jsonText = decodeUtf8Base64(
    endpoint.slice(WEBRTC_ENDPOINT_PREFIX.length),
  );
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new SessionError('protocol');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new SessionError('protocol');
  }
  const { type, sdp } = parsed as { type?: unknown; sdp?: unknown };
  if (
    (type !== 'offer' && type !== 'answer') ||
    typeof sdp !== 'string' ||
    !sdp
  ) {
    throw new SessionError('protocol');
  }
  return { type, sdp };
}

function rtcIceServers(servers: IceServer[]): RTCIceServer[] {
  return servers.map((server) => {
    const ice: RTCIceServer = { urls: server.urls };
    if (server.username !== undefined) ice.username = server.username;
    if (server.credential !== undefined) ice.credential = server.credential;
    return ice;
  });
}

function resolveRtcFactory(factory?: RtcFactory): RtcFactory {
  const Ctor = factory?.RTCPeerConnection ?? globalThis.RTCPeerConnection;
  if (typeof Ctor !== 'function') throw new SessionError('configuration');
  return { RTCPeerConnection: Ctor };
}

/**
 * WebRTC offerer (controller side). Creates an in-band DataChannel, produces a
 * `webrtc://` SDP offer for the rendezvous server to relay, and consumes the
 * answer plus trickle ICE candidates that come back over the same signaling
 * socket. Once the DataChannel opens it replaces the WebSocket transport end
 * to end.
 */
export class WebRtcOfferer {
  private readonly pc: RTCPeerConnection;
  private channel?: RTCDataChannel;
  private iceCallback?: (candidateJson: string) => void;
  private pendingLocalIce: string[] = [];
  private openPromise?: Promise<RTCDataChannel>;
  private openTimer?: ReturnType<typeof setTimeout>;
  private rejectOpen?: (error: SessionError) => void;
  private remoteAnswerSet = false;
  private pendingIce: string[] = [];
  private _sessionKey = '';
  private _remoteFingerprint = '';
  private _remoteHasInlineCandidates = false;
  private closed = false;

  constructor(iceServers: IceServer[], factory?: RtcFactory) {
    const { RTCPeerConnection } = resolveRtcFactory(factory);
    this.pc = new RTCPeerConnection({ iceServers: rtcIceServers(iceServers) });
  }

  get sessionKey(): string {
    return this._sessionKey;
  }

  get remoteFingerprint(): string {
    return this._remoteFingerprint;
  }

  get remoteHasInlineCandidates(): boolean {
    return this._remoteHasInlineCandidates;
  }

  async createOffer(): Promise<string> {
    if (this.closed || this.channel) throw new SessionError('protocol');
    // Register onicecandidate BEFORE setLocalDescription so early host/LAN
    // candidates generated immediately during gathering are buffered instead of
    // dropped prior to onLocalIce registration.
    this.pc.onicecandidate = (event) => {
      if (this.closed) return;
      const candidate = event.candidate?.candidate;
      if (!candidate) return;
      const serialized = JSON.stringify({
        candidate,
        ...(event.candidate?.sdpMid !== undefined &&
        event.candidate?.sdpMid !== null
          ? { sdpMid: event.candidate.sdpMid }
          : {}),
        ...(event.candidate?.sdpMLineIndex !== undefined &&
        event.candidate?.sdpMLineIndex !== null
          ? { sdpMLineIndex: event.candidate.sdpMLineIndex }
          : {}),
      });
      if (this.iceCallback) {
        this.iceCallback(serialized);
      } else if (this.pendingLocalIce.length < MAX_PENDING_ICE) {
        this.pendingLocalIce.push(serialized);
      }
    };
    const channel = this.pc.createDataChannel(DATA_CHANNEL_LABEL, {
      ordered: true,
    });
    channel.binaryType = 'arraybuffer';
    this.channel = channel;
    const offer = await this.pc.createOffer();
    const rawSdp = offer.sdp ?? '';
    if (!rawSdp) throw new SessionError('protocol');
    await this.pc.setLocalDescription(offer);
    if (this.closed) throw new SessionError('cancelled');
    const localSdp = this.pc.localDescription?.sdp || rawSdp;
    this._sessionKey = extractSdpDtlsFingerprint(localSdp, false);
    return encodeWebRtcEndpoint('offer', localSdp, false);
  }

  onLocalIce(callback: (candidateJson: string) => void) {
    if (this.closed) return;
    this.iceCallback = callback;
    if (this.pendingLocalIce.length > 0) {
      const buffered = this.pendingLocalIce;
      this.pendingLocalIce = [];
      for (const candidate of buffered) {
        if (this.closed) break;
        callback(candidate);
      }
    }
  }

  async setRemoteAnswer(endpoint: string): Promise<void> {
    if (this.closed) throw new SessionError('cancelled');
    if (!endpoint) throw new SessionError('protocol');
    const parsed = decodeWebRtcEndpoint(endpoint);
    if (parsed.type !== 'answer' || !parsed.sdp) {
      throw new SessionError('protocol');
    }
    this._remoteFingerprint = extractSdpDtlsFingerprint(parsed.sdp, true);
    this._remoteHasInlineCandidates = /(?:^|\r?\n)a=candidate:/i.test(
      parsed.sdp,
    );
    await this.pc.setRemoteDescription({ type: 'answer', sdp: parsed.sdp });
    this.remoteAnswerSet = true;
    const pending = this.pendingIce;
    this.pendingIce = [];
    for (const candidate of pending) {
      if (this.closed) break;
      try {
        await this.addRemoteIce(candidate);
      } catch {
        // One malformed or unsupported candidate must not abort remaining trickle ICE.
      }
    }
  }

  async addRemoteIce(candidateJson: string): Promise<void> {
    if (this.closed || !candidateJson) return;
    if (!this.remoteAnswerSet) {
      if (this.pendingIce.length < MAX_PENDING_ICE) {
        this.pendingIce.push(candidateJson);
      }
      return;
    }
    let init: RTCIceCandidateInit;
    try {
      const parsed = JSON.parse(candidateJson) as {
        candidate?: unknown;
        sdpMid?: unknown;
        sdpMLineIndex?: unknown;
      };
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        typeof parsed.candidate !== 'string'
      ) {
        throw new Error('Invalid ICE candidate JSON');
      }
      if (!parsed.candidate) return;
      init = {
        candidate: parsed.candidate,
        ...(typeof parsed.sdpMid === 'string' ? { sdpMid: parsed.sdpMid } : {}),
        ...(typeof parsed.sdpMLineIndex === 'number'
          ? { sdpMLineIndex: parsed.sdpMLineIndex }
          : {}),
      };
    } catch {
      throw new SessionError('protocol');
    }
    try {
      await this.pc.addIceCandidate(init);
    } catch {
      throw new SessionError('protocol');
    }
  }

  whenOpen(timeout = DEFAULT_OPEN_TIMEOUT): Promise<RTCDataChannel> {
    if (this.openPromise) return this.openPromise;
    this.openPromise = new Promise<RTCDataChannel>((resolve, reject) => {
      if (this.closed || !this.channel) {
        reject(new SessionError('protocol'));
        return;
      }
      const channel = this.channel;
      let settled = false;
      const done = (action: 'resolve' | 'reject', value: unknown) => {
        if (settled) return;
        settled = true;
        if (this.openTimer) {
          clearTimeout(this.openTimer);
          this.openTimer = undefined;
        }
        this.rejectOpen = undefined;
        this.pc.onconnectionstatechange = null;
        channel.onopen = null;
        if (action === 'resolve') resolve(value as RTCDataChannel);
        else reject(value as SessionError);
      };
      this.rejectOpen = (err) => done('reject', err);
      this.openTimer = setTimeout(
        () => done('reject', new SessionError('timeout')),
        timeout,
      );
      if (channel.readyState === 'open') {
        done('resolve', channel);
        return;
      }
      channel.onopen = () => done('resolve', channel);
      this.pc.onconnectionstatechange = () => {
        const state = this.pc.connectionState;
        if (state === 'failed' || state === 'closed')
          done('reject', new SessionError('transport'));
      };
    });
    return this.openPromise;
  }

  asSocket(): TransportSocket {
    if (!this.channel) throw new SessionError('protocol');
    const maxMessageSize = this.pc.sctp?.maxMessageSize ?? Infinity;
    return new DataChannelSocket(this.channel, maxMessageSize, () =>
      this.close(),
    );
  }

  readSelectedRoute<T>(
    reader: (pc: RTCPeerConnection) => Promise<T>,
  ): Promise<T | undefined> {
    if (this.closed) return Promise.resolve(undefined);
    return reader(this.pc);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    if (this.openTimer) {
      clearTimeout(this.openTimer);
      this.openTimer = undefined;
    }
    const rejectPending = this.rejectOpen;
    this.rejectOpen = undefined;
    this.iceCallback = undefined;
    this.pendingLocalIce = [];
    this.pendingIce = [];
    this.pc.onicecandidate = null;
    this.pc.onconnectionstatechange = null;
    if (this.channel) this.channel.onopen = null;
    try {
      this.pc.close();
    } catch {
      // ignore
    }
    this.channel = undefined;
    rejectPending?.(new SessionError('cancelled'));
  }
}

// Adapts an RTCDataChannel to the TransportSocket subset BinaryTransport uses,
// speaking RustDesk 1.5.0+'s 1-byte FRAG_MORE / FRAG_END framing over SCTP so
// logical protobuf frames up to TRANSPORT_LIMITS.packet round-trip reliably.
class DataChannelSocket implements TransportSocket {
  binaryType: BinaryType = 'arraybuffer';
  onopen: WebSocket['onopen'] = null;
  onclose: WebSocket['onclose'] = null;
  onerror: WebSocket['onerror'] = null;
  private _onmessage: WebSocket['onmessage'] = null;
  private pendingFrames: ArrayBuffer[] = [];
  private ended = false;
  private readonly chunkLimit: number;
  private rxChunks: Uint8Array[] = [];
  private rxTotal = 0;

  get onmessage(): WebSocket['onmessage'] {
    return this._onmessage;
  }

  set onmessage(handler: WebSocket['onmessage']) {
    this._onmessage = handler;
    if (handler && !this.ended && this.pendingFrames.length > 0) {
      const queued = this.pendingFrames;
      this.pendingFrames = [];
      for (const frame of queued) {
        if (this.ended || this._onmessage !== handler) break;
        handler.call(
          this as unknown as WebSocket,
          { data: frame } as MessageEvent,
        );
      }
    }
  }

  private emitFrame(frame: ArrayBuffer) {
    if (this._onmessage) {
      this._onmessage.call(
        this as unknown as WebSocket,
        { data: frame } as MessageEvent,
      );
    } else if (this.pendingFrames.length < MAX_PENDING_ICE) {
      this.pendingFrames.push(frame);
    }
  }

  constructor(
    private readonly channel: RTCDataChannel,
    sctpMaxMessageSize: number,
    private readonly onClose: () => void,
  ) {
    // Respect both upstream RustDesk's 60,000-byte fragment payload cap and
    // any smaller negotiated SCTP maxMessageSize (1 byte reserved for header).
    this.chunkLimit =
      Number.isFinite(sctpMaxMessageSize) && sctpMaxMessageSize > 1
        ? Math.max(
            1,
            Math.min(MAX_FRAGMENT_PAYLOAD, Math.floor(sctpMaxMessageSize) - 1),
          )
        : MAX_FRAGMENT_PAYLOAD;
    channel.binaryType = 'arraybuffer';
    const fireClose = (code?: number) => {
      if (this.ended) return;
      this.ended = true;
      this.rxChunks = [];
      this.rxTotal = 0;
      this.pendingFrames = [];
      this.onclose?.call(this as unknown as WebSocket, { code } as CloseEvent);
      this.onClose();
    };
    const failProtocol = () => {
      this.rxChunks = [];
      this.rxTotal = 0;
      this.pendingFrames = [];
      this.onerror?.call(this as unknown as WebSocket, new Event('error'));
      fireClose(4400);
    };
    channel.onopen = () =>
      this.onopen?.call(this as unknown as WebSocket, new Event('open'));
    channel.onmessage = (event) => {
      if (this.ended) return;
      const payload = event.data;
      let bytes: Uint8Array;
      if (payload instanceof ArrayBuffer) {
        bytes = new Uint8Array(payload);
      } else if (ArrayBuffer.isView(payload)) {
        bytes = new Uint8Array(
          payload.buffer,
          payload.byteOffset,
          payload.byteLength,
        );
      } else {
        failProtocol();
        return;
      }
      if (bytes.length === 0) {
        failProtocol();
        return;
      }
      const header = bytes[0];
      if (header !== FRAG_END && (header !== FRAG_MORE || bytes.length === 1)) {
        failProtocol();
        return;
      }
      const chunkLen = bytes.length - 1;
      if (this.rxTotal + chunkLen > TRANSPORT_LIMITS.packet) {
        failProtocol();
        return;
      }
      if (header === FRAG_END && this.rxChunks.length === 0) {
        this.emitFrame(bytes.slice(1).buffer);
        return;
      }
      if (this.rxChunks.length >= MAX_RX_FRAGMENTS) {
        failProtocol();
        return;
      }
      this.rxChunks.push(bytes.slice(1));
      this.rxTotal += chunkLen;
      if (header === FRAG_END) {
        const assembled = new Uint8Array(this.rxTotal);
        let offset = 0;
        for (const part of this.rxChunks) {
          assembled.set(part, offset);
          offset += part.length;
        }
        this.rxChunks = [];
        this.rxTotal = 0;
        this.emitFrame(assembled.buffer);
      }
    };
    channel.onclose = () => fireClose();
    channel.onerror = () => {
      this.onerror?.call(this as unknown as WebSocket, new Event('error'));
      fireClose(4400);
    };
  }

  get readyState(): number {
    if (this.ended) return 3;
    const map: Record<RTCDataChannelState, number> = {
      connecting: 0,
      open: 1,
      closing: 2,
      closed: 3,
    };
    return map[this.channel.readyState];
  }

  get bufferedAmount(): number {
    return this.channel.bufferedAmount;
  }

  // Fragmentation handles messages up to TRANSPORT_LIMITS.packet transparently.
  get maxMessageSize(): number | undefined {
    return undefined;
  }

  send(data: ArrayBuffer) {
    if (this.ended || this.channel.readyState !== 'open')
      throw new SessionError('transport');
    const bytes = new Uint8Array(data);
    if (bytes.length > TRANSPORT_LIMITS.packet) {
      throw new SessionError('overload');
    }
    let offset = 0;
    let wroteAny = false;
    while (true) {
      const end = Math.min(offset + this.chunkLimit, bytes.length);
      const isLast = end >= bytes.length;
      const chunk = bytes.subarray(offset, end);
      const framed = new Uint8Array(1 + chunk.length);
      framed[0] = isLast ? FRAG_END : FRAG_MORE;
      framed.set(chunk, 1);
      try {
        this.channel.send(framed.buffer);
      } catch {
        if (wroteAny) this.close();
        throw new SessionError('transport');
      }
      wroteAny = true;
      offset = end;
      if (isLast) break;
    }
  }

  close() {
    if (this.ended) return;
    this.ended = true;
    this.rxChunks = [];
    this.rxTotal = 0;
    this.pendingFrames = [];
    this.onClose();
    this.channel.onopen =
      this.channel.onmessage =
      this.channel.onclose =
      this.channel.onerror =
        null;
    try {
      this.channel.close();
    } catch {
      // ignore
    }
  }
}
