import type { RtcFactory } from '../core/webrtc-transport';

/**
 * Main-thread ↔ Web Worker RTCPeerConnection bridge.
 *
 * Browsers do not expose `RTCPeerConnection` inside `DedicatedWorkerGlobalScope`.
 * This bridge exposes the exact `RtcFactory` subset consumed by `WebRtcOfferer`
 * inside the worker while executing real WebRTC peer connections on the main
 * thread and transferring binary DataChannel payloads zero-copy as ArrayBuffers.
 */

export type RtcToMainMessage =
  | { type: 'rtc'; id: number; op: 'create'; iceServers: RTCIceServer[] }
  | {
      type: 'rtc';
      id: number;
      op: 'createDataChannel';
      label: string;
      ordered: boolean;
    }
  | { type: 'rtc'; id: number; op: 'createOffer'; req: number }
  | {
      type: 'rtc';
      id: number;
      op: 'setLocalDescription';
      req: number;
      desc: RTCSessionDescriptionInit;
    }
  | {
      type: 'rtc';
      id: number;
      op: 'setRemoteDescription';
      req: number;
      desc: RTCSessionDescriptionInit;
    }
  | {
      type: 'rtc';
      id: number;
      op: 'addIceCandidate';
      req: number;
      candidate: RTCIceCandidateInit;
    }
  | { type: 'rtc'; id: number; op: 'send'; seq: number; data: ArrayBuffer }
  | { type: 'rtc'; id: number; op: 'close' };

export type RtcToWorkerMessage =
  | { type: 'rtc'; id: number; op: 'resolve'; req: number; value?: unknown }
  | { type: 'rtc'; id: number; op: 'reject'; req: number; message: string }
  | {
      type: 'rtc';
      id: number;
      op: 'icecandidate';
      candidate: string;
      sdpMid?: string;
      sdpMLineIndex?: number;
    }
  | {
      type: 'rtc';
      id: number;
      op: 'connectionstate';
      state: RTCPeerConnectionState;
      maxMessageSize?: number;
    }
  | { type: 'rtc'; id: number; op: 'dc-open'; maxMessageSize?: number }
  | { type: 'rtc'; id: number; op: 'dc-message'; data: ArrayBuffer }
  | {
      type: 'rtc';
      id: number;
      op: 'dc-buffered';
      bufferedAmount: number;
      ackSeq: number;
    }
  | { type: 'rtc'; id: number; op: 'dc-close' }
  | { type: 'rtc'; id: number; op: 'dc-error' };

export function isRtcBridgeMessage(
  value: unknown,
): value is RtcToMainMessage | RtcToWorkerMessage {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { type?: unknown }).type === 'rtc' &&
    typeof (value as { id?: unknown }).id === 'number' &&
    typeof (value as { op?: unknown }).op === 'string'
  );
}

type PostMessageFn<T> = (message: T, transfer?: Transferable[]) => void;

interface PendingRpc {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
}

const MAX_BUFFERED_DC_MESSAGES = 64;

class BridgedDataChannel {
  binaryType: BinaryType = 'arraybuffer';
  readyState: RTCDataChannelState = 'connecting';
  onopen: ((ev: Event) => unknown) | null = null;
  onclose: ((ev: Event) => unknown) | null = null;
  onerror: ((ev: Event) => unknown) | null = null;
  private _onmessage: ((ev: MessageEvent) => unknown) | null = null;
  private pendingMessages: ArrayBuffer[] = [];
  private hostBufferedAmount = 0;
  private sendSeq = 0;
  private inFlight: Array<{ seq: number; bytes: number }> = [];
  private inFlightBytes = 0;

  constructor(private readonly peer: BridgedPeerConnection) {}

  get bufferedAmount(): number {
    return this.hostBufferedAmount + this.inFlightBytes;
  }

  resetBuffered() {
    this.hostBufferedAmount = 0;
    this.inFlight = [];
    this.inFlightBytes = 0;
  }

  syncBuffered(hostBuffered: number, ackSeq: number) {
    while (this.inFlight.length > 0 && this.inFlight[0].seq <= ackSeq) {
      const done = this.inFlight.shift()!;
      this.inFlightBytes = Math.max(0, this.inFlightBytes - done.bytes);
    }
    this.hostBufferedAmount = hostBuffered;
  }

  get onmessage(): ((ev: MessageEvent) => unknown) | null {
    return this._onmessage;
  }

  set onmessage(handler: ((ev: MessageEvent) => unknown) | null) {
    this._onmessage = handler;
    if (
      handler &&
      this.readyState === 'open' &&
      this.pendingMessages.length > 0
    ) {
      const queued = this.pendingMessages;
      this.pendingMessages = [];
      for (const data of queued) {
        if (this.readyState !== 'open' || this._onmessage !== handler) break;
        handler({ data } as MessageEvent);
      }
    }
  }

  deliverMessage(data: ArrayBuffer) {
    if (this.readyState !== 'open') return;
    if (this._onmessage) {
      this._onmessage({ data } as MessageEvent);
    } else if (this.pendingMessages.length < MAX_BUFFERED_DC_MESSAGES) {
      this.pendingMessages.push(data);
    }
  }

  clearPending() {
    this.pendingMessages = [];
  }

  send(data: ArrayBuffer) {
    if (this.readyState !== 'open') {
      throw new Error('DataChannel is not open');
    }
    const seq = ++this.sendSeq;
    this.inFlight.push({ seq, bytes: data.byteLength });
    this.inFlightBytes += data.byteLength;
    this.peer.sendBinary(data, seq);
  }

  close() {
    if (this.readyState === 'closed') return;
    this.readyState = 'closed';
    this.pendingMessages = [];
    this.resetBuffered();
    this.peer.close();
  }
}

class BridgedPeerConnection {
  connectionState: RTCPeerConnectionState = 'new';
  sctp: { maxMessageSize?: number } | null = null;
  onicecandidate: ((ev: RTCPeerConnectionIceEvent) => unknown) | null = null;
  onconnectionstatechange: ((ev: Event) => unknown) | null = null;
  channel?: BridgedDataChannel;
  private closed = false;
  private readonly pending = new Map<number, PendingRpc>();

  constructor(
    readonly id: number,
    config: RTCConfiguration | undefined,
    private readonly post: PostMessageFn<RtcToMainMessage>,
    private readonly nextReq: () => number,
    private readonly onClosed: (id: number) => void,
  ) {
    this.post({
      type: 'rtc',
      id,
      op: 'create',
      iceServers: config?.iceServers ?? [],
    });
  }

  createDataChannel(
    label: string,
    options?: RTCDataChannelInit,
  ): RTCDataChannel {
    const dc = new BridgedDataChannel(this);
    this.channel = dc;
    this.post({
      type: 'rtc',
      id: this.id,
      op: 'createDataChannel',
      label,
      ordered: options?.ordered !== false,
    });
    return dc as unknown as RTCDataChannel;
  }

  createOffer(): Promise<RTCSessionDescriptionInit> {
    return this.call((req) => ({
      type: 'rtc',
      id: this.id,
      op: 'createOffer',
      req,
    }));
  }

  setLocalDescription(desc: RTCSessionDescriptionInit): Promise<void> {
    return this.call((req) => ({
      type: 'rtc',
      id: this.id,
      op: 'setLocalDescription',
      req,
      desc,
    }));
  }

  setRemoteDescription(desc: RTCSessionDescriptionInit): Promise<void> {
    return this.call((req) => ({
      type: 'rtc',
      id: this.id,
      op: 'setRemoteDescription',
      req,
      desc,
    }));
  }

  addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    return this.call((req) => ({
      type: 'rtc',
      id: this.id,
      op: 'addIceCandidate',
      req,
      candidate,
    }));
  }

  sendBinary(data: ArrayBuffer, seq: number) {
    if (this.closed) return;
    // Copy if view/shared, transfer ownership when standalone ArrayBuffer.
    const buffer =
      data instanceof ArrayBuffer ? data : new Uint8Array(data).slice().buffer;
    this.post({ type: 'rtc', id: this.id, op: 'send', seq, data: buffer }, [
      buffer,
    ]);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.connectionState = 'closed';
    if (this.channel) {
      this.channel.readyState = 'closed';
    }
    for (const rpc of this.pending.values()) {
      rpc.reject(new Error('PeerConnection closed'));
    }
    this.pending.clear();
    this.onClosed(this.id);
    this.post({ type: 'rtc', id: this.id, op: 'close' });
  }

  handleMessage(msg: RtcToWorkerMessage) {
    if (this.closed) return;
    switch (msg.op) {
      case 'resolve': {
        const rpc = this.pending.get(msg.req);
        if (!rpc) return;
        this.pending.delete(msg.req);
        rpc.resolve(msg.value);
        break;
      }
      case 'reject': {
        const rpc = this.pending.get(msg.req);
        if (!rpc) return;
        this.pending.delete(msg.req);
        rpc.reject(new Error(msg.message));
        break;
      }
      case 'icecandidate': {
        this.onicecandidate?.({
          candidate: msg.candidate
            ? ({
                candidate: msg.candidate,
                sdpMid: msg.sdpMid ?? null,
                sdpMLineIndex: msg.sdpMLineIndex ?? null,
              } as RTCIceCandidate)
            : null,
        } as RTCPeerConnectionIceEvent);
        break;
      }
      case 'connectionstate': {
        this.connectionState = msg.state;
        if (typeof msg.maxMessageSize === 'number') {
          this.sctp = { maxMessageSize: msg.maxMessageSize };
        }
        this.onconnectionstatechange?.(new Event('connectionstatechange'));
        break;
      }
      case 'dc-open': {
        if (typeof msg.maxMessageSize === 'number') {
          this.sctp = { maxMessageSize: msg.maxMessageSize };
        }
        if (this.channel) {
          this.channel.readyState = 'open';
          this.channel.resetBuffered();
          this.channel.onopen?.(new Event('open'));
        }
        break;
      }
      case 'dc-message': {
        this.channel?.deliverMessage(msg.data);
        break;
      }
      case 'dc-buffered': {
        this.channel?.syncBuffered(msg.bufferedAmount, msg.ackSeq);
        break;
      }
      case 'dc-close': {
        if (this.channel) {
          this.channel.readyState = 'closed';
          this.channel.clearPending();
          this.channel.onclose?.(new Event('close'));
        }
        break;
      }
      case 'dc-error': {
        if (this.channel) {
          this.channel.onerror?.(new Event('error'));
        }
        break;
      }
    }
  }

  private call<T>(build: (req: number) => RtcToMainMessage): Promise<T> {
    if (this.closed) return Promise.reject(new Error('PeerConnection closed'));
    const req = this.nextReq();
    return new Promise<T>((resolve, reject) => {
      this.pending.set(req, {
        resolve: resolve as (v: unknown) => void,
        reject,
      });
      this.post(build(req));
    });
  }
}

export interface WorkerRtcBridge {
  rtcFactory: RtcFactory;
  handleMessage: (msg: unknown) => boolean;
  closeAll: () => void;
}

/**
 * Worker-side RTC bridge: supplies an `RtcFactory` compatible with `WebRtcOfferer`
 * that delegates real `RTCPeerConnection` work to `MainThreadRtcHost`.
 */
export function createWorkerRtcBridge(
  postToMain: PostMessageFn<RtcToMainMessage>,
): WorkerRtcBridge {
  let peerSeq = 0;
  let reqSeq = 0;
  const peers = new Map<number, BridgedPeerConnection>();

  class WorkerPeerConnection extends BridgedPeerConnection {
    constructor(config?: RTCConfiguration) {
      const id = ++peerSeq;
      super(
        id,
        config,
        postToMain,
        () => ++reqSeq,
        (closedId) => peers.delete(closedId),
      );
      peers.set(id, this);
    }
  }

  return {
    rtcFactory: {
      RTCPeerConnection:
        WorkerPeerConnection as unknown as typeof RTCPeerConnection,
    },
    handleMessage(msg: unknown): boolean {
      if (!isRtcBridgeMessage(msg)) return false;
      const peer = peers.get(msg.id);
      if (peer) peer.handleMessage(msg as RtcToWorkerMessage);
      return true;
    },
    closeAll() {
      for (const peer of [...peers.values()]) {
        peer.close();
      }
      peers.clear();
    },
  };
}

import {
  isPrivateOrOverlayAddress,
  readSelectedRoute,
  type WebRtcRouteInfo,
} from './webrtc-route-stats';

export { isPrivateOrOverlayAddress, readSelectedRoute, type WebRtcRouteInfo };

interface HostPeerEntry {
  pc: RTCPeerConnection;
  dc?: RTCDataChannel;
  drainTimer?: ReturnType<typeof setInterval>;
  lastSendSeq: number;
}

const MAX_HOST_PEERS = 8;
const BUFFERED_DRAIN_POLL_MS = 20;

/**
 * Main-thread RTC bridge host: owns real browser `RTCPeerConnection` instances
 * requested by the session worker and deterministically cleans them up on
 * disconnect, worker crash, or unmount.
 */
export class MainThreadRtcHost {
  private readonly peers = new Map<number, HostPeerEntry>();
  private readonly peerErrors = new Map<number, string>();
  private disposed = false;

  constructor(
    private readonly postToWorker: PostMessageFn<RtcToWorkerMessage>,
    private readonly rtcCtor:
      | typeof RTCPeerConnection
      | undefined = typeof globalThis.RTCPeerConnection === 'function'
      ? globalThis.RTCPeerConnection
      : undefined,
    private readonly onRouteDetected?: (route: WebRtcRouteInfo) => void,
  ) {}

  handleMessage(msg: unknown): boolean {
    if (!isRtcBridgeMessage(msg)) return false;
    const cmd = msg as RtcToMainMessage;
    if (this.disposed) {
      if ('req' in cmd && typeof cmd.req === 'number') {
        try {
          this.postToWorker({
            type: 'rtc',
            id: cmd.id,
            op: 'reject',
            req: cmd.req,
            message: 'RTC host disposed',
          });
        } catch {
          // worker already terminated
        }
      }
      return true;
    }
    switch (cmd.op) {
      case 'create': {
        this.createPeer(cmd.id, cmd.iceServers);
        break;
      }
      case 'createDataChannel': {
        this.createDataChannel(cmd.id, cmd.label, cmd.ordered);
        break;
      }
      case 'createOffer': {
        void this.runAsync(cmd.id, cmd.req, async (entry) => {
          const offer = await entry.pc.createOffer();
          return { type: offer.type, sdp: offer.sdp ?? '' };
        });
        break;
      }
      case 'setLocalDescription': {
        void this.runAsync(cmd.id, cmd.req, async (entry) => {
          await entry.pc.setLocalDescription(cmd.desc);
        });
        break;
      }
      case 'setRemoteDescription': {
        void this.runAsync(cmd.id, cmd.req, async (entry) => {
          await entry.pc.setRemoteDescription(cmd.desc);
        });
        break;
      }
      case 'addIceCandidate': {
        void this.runAsync(cmd.id, cmd.req, async (entry) => {
          await entry.pc.addIceCandidate(cmd.candidate);
        });
        break;
      }
      case 'send': {
        const entry = this.peers.get(cmd.id);
        if (entry?.dc && entry.dc.readyState === 'open') {
          entry.lastSendSeq = Math.max(entry.lastSendSeq, cmd.seq);
          try {
            entry.dc.send(cmd.data);
            this.syncBufferedAmount(cmd.id, entry);
            if (entry.dc.bufferedAmount > 0 && !entry.drainTimer) {
              entry.drainTimer = setInterval(() => {
                if (this.peers.get(cmd.id) !== entry) return;
                this.syncBufferedAmount(cmd.id, entry);
              }, BUFFERED_DRAIN_POLL_MS);
            }
          } catch {
            this.safePost({ type: 'rtc', id: cmd.id, op: 'dc-error' });
          }
        }
        break;
      }
      case 'close': {
        this.closePeer(cmd.id);
        break;
      }
    }
    return true;
  }

  /**
   * Closes every open RTCPeerConnection while keeping the host reusable for
   * subsequent sessions on the same long-lived session worker.
   */
  closeAll() {
    for (const id of [...this.peers.keys()]) {
      this.closePeer(id);
    }
    this.peers.clear();
    this.peerErrors.clear();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.closeAll();
  }

  private createPeer(id: number, iceServers: RTCIceServer[]) {
    this.closePeer(id);
    this.peerErrors.delete(id);
    if (!this.rtcCtor) return;
    while (this.peers.size >= MAX_HOST_PEERS) {
      const oldest = this.peers.keys().next();
      if (oldest.done) break;
      this.closePeer(oldest.value);
    }
    const Ctor = this.rtcCtor;
    let pc: RTCPeerConnection;
    try {
      pc = new Ctor({ iceServers });
    } catch (error) {
      this.peerErrors.set(
        id,
        error instanceof Error ? error.message : 'Invalid RTCPeerConnection',
      );
      return;
    }
    const entry: HostPeerEntry = { pc, lastSendSeq: 0 };
    this.peers.set(id, entry);
    pc.onicecandidate = (event) => {
      if (this.peers.get(id) !== entry) return;
      const candidate = event.candidate?.candidate;
      if (candidate) {
        this.safePost({
          type: 'rtc',
          id,
          op: 'icecandidate',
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
      }
    };
    pc.onconnectionstatechange = () => {
      if (this.peers.get(id) !== entry) return;
      this.safePost({
        type: 'rtc',
        id,
        op: 'connectionstate',
        state: pc.connectionState,
        maxMessageSize: pc.sctp?.maxMessageSize,
      });
    };
  }

  private createDataChannel(id: number, label: string, ordered: boolean) {
    const entry = this.peers.get(id);
    if (!entry) return;
    let dc: RTCDataChannel;
    try {
      dc = entry.pc.createDataChannel(label, { ordered });
    } catch (error) {
      this.peerErrors.set(
        id,
        error instanceof Error ? error.message : 'DataChannel creation failed',
      );
      this.closePeer(id);
      return;
    }
    dc.binaryType = 'arraybuffer';
    try {
      dc.bufferedAmountLowThreshold = 0;
    } catch {
      // ignore read-only test mocks
    }
    entry.dc = dc;
    dc.onopen = () => {
      if (this.peers.get(id) !== entry) return;
      this.safePost({
        type: 'rtc',
        id,
        op: 'dc-open',
        maxMessageSize: entry.pc.sctp?.maxMessageSize,
      });
      if (this.onRouteDetected) {
        void readSelectedRoute(entry.pc).then((route) => {
          if (route && !this.disposed && this.peers.get(id) === entry) {
            this.onRouteDetected?.(route);
          }
        });
      }
    };
    dc.onbufferedamountlow = () => {
      if (this.peers.get(id) !== entry) return;
      this.syncBufferedAmount(id, entry);
    };
    dc.onmessage = (event) => {
      if (this.peers.get(id) !== entry) return;
      const payload = event.data;
      if (payload instanceof ArrayBuffer) {
        this.safePost({ type: 'rtc', id, op: 'dc-message', data: payload }, [
          payload,
        ]);
      } else if (ArrayBuffer.isView(payload)) {
        const copy = new Uint8Array(
          payload.buffer,
          payload.byteOffset,
          payload.byteLength,
        ).slice().buffer;
        this.safePost({ type: 'rtc', id, op: 'dc-message', data: copy }, [
          copy,
        ]);
      } else if (typeof Blob !== 'undefined' && payload instanceof Blob) {
        void payload.arrayBuffer().then((buf) => {
          if (this.peers.get(id) !== entry || this.disposed) return;
          this.safePost({ type: 'rtc', id, op: 'dc-message', data: buf }, [
            buf,
          ]);
        });
      }
    };
    dc.onclose = () => {
      if (this.peers.get(id) !== entry) return;
      this.clearDrainTimer(entry);
      this.safePost({ type: 'rtc', id, op: 'dc-close' });
    };
    dc.onerror = () => {
      if (this.peers.get(id) !== entry) return;
      this.clearDrainTimer(entry);
      this.safePost({ type: 'rtc', id, op: 'dc-error' });
    };
  }

  private syncBufferedAmount(id: number, entry: HostPeerEntry) {
    if (!entry.dc) {
      this.clearDrainTimer(entry);
      return;
    }
    const bufferedAmount = entry.dc.bufferedAmount;
    if (bufferedAmount === 0 || entry.dc.readyState !== 'open') {
      this.clearDrainTimer(entry);
    }
    this.safePost({
      type: 'rtc',
      id,
      op: 'dc-buffered',
      bufferedAmount,
      ackSeq: entry.lastSendSeq,
    });
  }

  private clearDrainTimer(entry: HostPeerEntry) {
    if (entry.drainTimer) {
      clearInterval(entry.drainTimer);
      entry.drainTimer = undefined;
    }
  }

  private async runAsync(
    id: number,
    req: number,
    fn: (entry: HostPeerEntry) => Promise<unknown>,
  ) {
    const entry = this.peers.get(id);
    if (!entry) {
      const initError = this.peerErrors.get(id);
      this.safePost({
        type: 'rtc',
        id,
        op: 'reject',
        req,
        message:
          initError ??
          (this.rtcCtor ? 'PeerConnection closed' : 'WebRTC unavailable'),
      });
      return;
    }
    try {
      const value = await fn(entry);
      if (this.peers.get(id) !== entry) return;
      this.safePost({ type: 'rtc', id, op: 'resolve', req, value });
    } catch (error) {
      if (this.peers.get(id) !== entry) return;
      this.safePost({
        type: 'rtc',
        id,
        op: 'reject',
        req,
        message: error instanceof Error ? error.message : 'WebRTC error',
      });
    }
  }

  private closePeer(id: number) {
    const entry = this.peers.get(id);
    if (!entry) {
      this.peerErrors.delete(id);
      return;
    }
    this.peers.delete(id);
    this.peerErrors.delete(id);
    this.clearDrainTimer(entry);
    entry.pc.onicecandidate = null;
    entry.pc.onconnectionstatechange = null;
    if (entry.dc) {
      entry.dc.onopen = null;
      entry.dc.onbufferedamountlow = null;
      entry.dc.onmessage = null;
      entry.dc.onclose = null;
      entry.dc.onerror = null;
      try {
        entry.dc.close();
      } catch {
        // ignore
      }
    }
    try {
      entry.pc.close();
    } catch {
      // ignore
    }
  }

  private safePost(msg: RtcToWorkerMessage, transfer?: Transferable[]) {
    if (this.disposed) return;
    try {
      this.postToWorker(msg, transfer);
    } catch {
      // worker already terminated
    }
  }
}
