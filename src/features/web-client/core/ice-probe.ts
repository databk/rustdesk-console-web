import { DEFAULT_ICE_SERVERS } from './ice-config';
import type { IceServer } from './profile';

export type IceProbeCode =
  | 'ok'
  | 'turn_partial'
  | 'host_only'
  | 'turn_auth_failed'
  | 'no_candidates'
  | 'invalid_config'
  | 'webrtc_unavailable'
  | 'timeout';

export interface IceProbeResult {
  status: 'ok' | 'warn' | 'error';
  code: IceProbeCode;
  latencyMs: number | null;
  candidates: {
    host: boolean;
    srflx: boolean;
    relay: boolean;
  };
  serverCount: number;
  hasTurn: boolean;
  errorCode?: number;
  failedUrl?: string;
}

export interface ProbeIceServersOptions {
  timeoutMs?: number;
  rtcCtor?: typeof RTCPeerConnection;
  signal?: AbortSignal;
}

const DEFAULT_ICE_PROBE_TIMEOUT_MS = 3000;

function toRtcIceServers(servers: readonly IceServer[]): RTCIceServer[] {
  return servers.map((server) => ({
    urls: server.urls,
    ...(server.username !== undefined ? { username: server.username } : {}),
    ...(server.credential !== undefined
      ? { credential: server.credential }
      : {}),
  }));
}

function parseCandidateType(
  candidate: string,
): 'host' | 'srflx' | 'prflx' | 'relay' | undefined {
  const match = /\btyp\s+(host|srflx|prflx|relay)\b/i.exec(candidate);
  return match
    ? (match[1].toLowerCase() as 'host' | 'srflx' | 'prflx' | 'relay')
    : undefined;
}

/**
 * Runs a bounded browser-side RTCPeerConnection ICE gathering check against
 * the configured (or built-in default) STUN/TURN servers so administrators can
 * see real NAT/TURN reachability, latency, and concrete failure reasons.
 */
export async function probeIceServers(
  servers: readonly IceServer[],
  options: ProbeIceServersOptions = {},
): Promise<IceProbeResult> {
  const effective = servers.length > 0 ? servers : DEFAULT_ICE_SERVERS;
  const hasTurn = effective.some((item) => /^turns?:/i.test(item.urls));
  const hasStun = effective.some((item) => /^stun:/i.test(item.urls));
  const Ctor =
    options.rtcCtor ??
    (typeof globalThis.RTCPeerConnection === 'function'
      ? globalThis.RTCPeerConnection
      : undefined);

  if (typeof Ctor !== 'function') {
    return {
      status: 'error',
      code: 'webrtc_unavailable',
      latencyMs: null,
      candidates: { host: false, srflx: false, relay: false },
      serverCount: effective.length,
      hasTurn,
    };
  }

  const startedAt =
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
  const elapsedMs = () =>
    Math.max(
      0,
      Math.round(
        (typeof performance !== 'undefined' &&
        typeof performance.now === 'function'
          ? performance.now()
          : Date.now()) - startedAt,
      ),
    );

  let pc: RTCPeerConnection;
  try {
    pc = new Ctor({ iceServers: toRtcIceServers(effective) });
  } catch {
    return {
      status: 'error',
      code: 'invalid_config',
      latencyMs: null,
      candidates: { host: false, srflx: false, relay: false },
      serverCount: effective.length,
      hasTurn,
    };
  }

  return new Promise<IceProbeResult>((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let dc: RTCDataChannel | undefined;
    const candidates = { host: false, srflx: false, relay: false };
    let firstExternalMs: number | null = null;
    let firstErrorCode: number | undefined;
    let firstFailedUrl: string | undefined;
    let authErrorCode: number | undefined;
    let authFailedUrl: string | undefined;

    const cleanup = () => {
      if (timer) {
        clearTimeout(timer);
        timer = undefined;
      }
      options.signal?.removeEventListener('abort', onAbort);
      pc.onicecandidate = null;
      pc.onicegatheringstatechange = null;
      if ('onicecandidateerror' in pc) {
        pc.onicecandidateerror = null;
      }
      try {
        dc?.close();
      } catch {
        // ignore close errors
      }
      try {
        pc.close();
      } catch {
        // ignore close errors
      }
    };

    const finalize = (timedOut: boolean) => {
      if (settled) return;
      settled = true;
      cleanup();

      if (hasTurn && candidates.relay) {
        resolve({
          status: 'ok',
          code: 'ok',
          latencyMs: firstExternalMs ?? elapsedMs(),
          candidates,
          serverCount: effective.length,
          hasTurn,
        });
        return;
      }
      if (!hasTurn && candidates.srflx) {
        resolve({
          status: 'ok',
          code: 'ok',
          latencyMs: firstExternalMs ?? elapsedMs(),
          candidates,
          serverCount: effective.length,
          hasTurn,
        });
        return;
      }
      if (hasTurn && authErrorCode !== undefined) {
        resolve({
          status: 'error',
          code: 'turn_auth_failed',
          latencyMs: firstExternalMs,
          candidates,
          serverCount: effective.length,
          hasTurn,
          errorCode: authErrorCode,
          ...(authFailedUrl ? { failedUrl: authFailedUrl } : {}),
        });
        return;
      }
      if (hasTurn && candidates.srflx && !candidates.relay) {
        resolve({
          status: 'warn',
          code: 'turn_partial',
          latencyMs: firstExternalMs,
          candidates,
          serverCount: effective.length,
          hasTurn,
          ...(firstErrorCode !== undefined
            ? { errorCode: firstErrorCode }
            : {}),
          ...(firstFailedUrl ? { failedUrl: firstFailedUrl } : {}),
        });
        return;
      }
      if (candidates.host) {
        resolve({
          status: 'warn',
          code: 'host_only',
          latencyMs: null,
          candidates,
          serverCount: effective.length,
          hasTurn,
          ...(firstErrorCode !== undefined
            ? { errorCode: firstErrorCode }
            : {}),
          ...(firstFailedUrl ? { failedUrl: firstFailedUrl } : {}),
        });
        return;
      }
      resolve({
        status: 'error',
        code: timedOut ? 'timeout' : 'no_candidates',
        latencyMs: null,
        candidates,
        serverCount: effective.length,
        hasTurn,
        ...(firstErrorCode !== undefined ? { errorCode: firstErrorCode } : {}),
        ...(firstFailedUrl ? { failedUrl: firstFailedUrl } : {}),
      });
    };

    const onAbort = () => finalize(false);
    if (options.signal?.aborted) {
      finalize(false);
      return;
    }
    options.signal?.addEventListener('abort', onAbort, { once: true });

    const maybeFinishEarly = () => {
      if (!hasTurn && candidates.srflx) {
        finalize(false);
        return;
      }
      if (hasTurn && candidates.relay && (!hasStun || candidates.srflx)) {
        finalize(false);
      }
    };

    pc.onicecandidate = (event) => {
      if (settled) return;
      const raw = event.candidate?.candidate;
      if (!raw) {
        finalize(false);
        return;
      }
      const kind = parseCandidateType(raw);
      if (kind === 'host') {
        candidates.host = true;
      } else if (kind === 'srflx' || kind === 'prflx') {
        candidates.srflx = true;
        if (firstExternalMs === null) firstExternalMs = elapsedMs();
      } else if (kind === 'relay') {
        candidates.relay = true;
        if (firstExternalMs === null) firstExternalMs = elapsedMs();
      }
      maybeFinishEarly();
    };

    pc.onicegatheringstatechange = () => {
      if (!settled && pc.iceGatheringState === 'complete') {
        finalize(false);
      }
    };

    pc.onicecandidateerror = (event: RTCPeerConnectionIceErrorEvent) => {
      if (settled) return;
      const code =
        typeof event.errorCode === 'number' ? event.errorCode : undefined;
      const url = typeof event.url === 'string' ? event.url : undefined;
      if ((code === 401 || code === 403) && authErrorCode === undefined) {
        authErrorCode = code;
        authFailedUrl = url;
      }
      if (firstErrorCode === undefined && code !== undefined) {
        firstErrorCode = code;
        firstFailedUrl = url;
      }
    };

    timer = setTimeout(
      () => finalize(true),
      options.timeoutMs ?? DEFAULT_ICE_PROBE_TIMEOUT_MS,
    );

    void (async () => {
      try {
        dc = pc.createDataChannel('ice-probe');
        const offer = await pc.createOffer();
        if (settled) return;
        await pc.setLocalDescription(offer);
      } catch {
        if (!settled) {
          settled = true;
          cleanup();
          resolve({
            status: 'error',
            code: 'invalid_config',
            latencyMs: null,
            candidates,
            serverCount: effective.length,
            hasTurn,
          });
        }
      }
    })();
  });
}
