import {
  createWebClientSession,
  endWebClientSession,
  webClientHttpStatus,
} from '@/services/rustdesk-console/webClient';
import { hbb } from '../protocol';
import { readSelectedRoute } from '../worker/webrtc-bridge';
import { SessionError } from './errors';
import { gatewaySocketFactory } from './gateway';
import { DEFAULT_ICE_SERVERS } from './ice-config';
import {
  GATEWAY_RENDEZVOUS_TARGET,
  type IceServer,
  normalizeTargetId,
  type ServerProfile,
} from './profile';
import { BinaryTransport } from './transport';
import {
  candidateMatchesPathMode,
  type P2pPathMode,
  parseIceCandidateInfo,
  type RtcFactory,
  WebRtcOfferer,
} from './webrtc-transport';

export type { P2pPathMode };

export type P2pHandshakeProbeCode =
  | 'ok'
  | 'webrtc_unavailable'
  | 'auth_denied'
  | 'gateway_error'
  | 'peer_offline'
  | 'peer_refused'
  | 'peer_no_answer'
  | 'answer_invalid'
  | 'no_remote_ice'
  | 'same_nat_no_hairpin'
  | 'ice_failed'
  | 'timeout'
  | 'aborted';

export interface P2pPathProbeResult {
  mode: P2pPathMode;
  status: 'ok' | 'error';
  code: P2pHandshakeProbeCode;
  latencyMs: number | null;
  candidateType?: 'host' | 'srflx' | 'prflx' | 'relay';
  protocol?: 'udp' | 'tcp';
  remoteAddress?: string;
  iceServerUsage?: 'none' | 'stun' | 'turn';
  iceServerUrl?: string;
}

export interface P2pHandshakeProbeResult {
  status: 'ok' | 'error';
  code: P2pHandshakeProbeCode;
  totalLatencyMs: number | null;
  answerLatencyMs: number | null;
  peerVersion?: string;
  localIceCount: number;
  remoteIceCount: number;
  /** Pure LAN / overlay direct probe (no STUN / TURN, host candidates only). */
  direct?: P2pPathProbeResult;
  /** Public NAT / TURN probe (via STUN / TURN, srflx / relay candidates only). */
  nat?: P2pPathProbeResult;
  candidateType?: 'host' | 'srflx' | 'prflx' | 'relay';
  protocol?: 'udp' | 'tcp';
  remoteAddress?: string;
  iceServerUsage?: 'none' | 'stun' | 'turn';
  iceServerUrl?: string;
}

export interface P2pHandshakeProbeOptions {
  targetId: string;
  serverPublicKey: string;
  iceServers?: IceServer[];
  origin?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  rtcFactory?: RtcFactory;
}

const DEFAULT_NAT_ATTEMPT_TIMEOUT_MS = 2800;
const DEFAULT_DIRECT_TIMEOUT_MS = 2000;
const SAME_NAT_HAIRPIN_GRACE_MS = 1500;
const MAX_PRE_REPLY_ICE = 64;

const SHARED_FATAL_CODES = new Set<P2pHandshakeProbeCode>([
  'webrtc_unavailable',
  'auth_denied',
  'gateway_error',
  'peer_offline',
  'peer_refused',
  'peer_no_answer',
  'answer_invalid',
]);

function withAbortAndTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new SessionError('cancelled'));
      return;
    }
    let settled = false;
    const done = (ok: boolean, val: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      if (ok) resolve(val as T);
      else reject(val);
    };
    const onAbort = () => done(false, new SessionError('cancelled'));
    const timer = setTimeout(
      () => done(false, new SessionError('timeout')),
      Math.max(50, timeoutMs),
    );
    signal?.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (v) => done(true, v),
      (e) => done(false, e),
    );
  });
}

interface SinglePathInternalResult {
  path: P2pPathProbeResult;
  answerLatencyMs: number | null;
  peerVersion?: string;
  localIceCount: number;
  remoteIceCount: number;
}

async function probeSinglePath(params: {
  mode: P2pPathMode;
  targetId: string;
  serverPublicKey: string;
  iceServers: IceServer[];
  origin: string;
  timeoutMs: number;
  signal: AbortSignal;
  rtcFactory?: RtcFactory;
}): Promise<SinglePathInternalResult> {
  const {
    mode,
    targetId,
    serverPublicKey,
    iceServers,
    origin,
    timeoutMs,
    signal,
    rtcFactory,
  } = params;
  const startedAt = Date.now();
  const deadline = startedAt + timeoutMs;
  const remaining = () => Math.max(50, deadline - Date.now());

  let localIceCount = 0;
  let rawRemoteIceCount = 0;
  let answerLatencyMs: number | null = null;
  let peerVersion: string | undefined;

  // Detect same-NAT hairpin failure in `nat` mode: when both browser and peer
  // resolve to the identical public IP via STUN and no TURN server is
  // configured, routers that disable NAT hairpinning drop loopback packets.
  // Allow a brief 1.5s grace window for hairpin-capable routers before settling
  // as `same_nat_no_hairpin`; when a TURN server is configured, keep the full
  // attempt budget open so relay allocation can still succeed.
  const hasConfiguredTurn = iceServers.some((server) =>
    /^turns?:/i.test(server.urls),
  );
  const localSrflxIps = new Set<string>();
  const remoteSrflxIps = new Set<string>();
  let hasRelayCandidate = false;
  let waitingForOpen = false;
  let sameNatTimedOut = false;
  let sameNatTimer: ReturnType<typeof setTimeout> | undefined;
  const pathAbort = new AbortController();
  const onParentAbort = () => pathAbort.abort();
  if (signal.aborted) {
    pathAbort.abort();
  } else {
    signal.addEventListener('abort', onParentAbort, { once: true });
  }
  const hasSameNatWithoutRelay = (): boolean => {
    if (mode !== 'nat' || hasRelayCandidate || hasConfiguredTurn) return false;
    for (const ip of localSrflxIps) {
      if (remoteSrflxIps.has(ip)) return true;
    }
    return false;
  };
  const armSameNatGraceIfNeeded = () => {
    if (!waitingForOpen || sameNatTimer || !hasSameNatWithoutRelay()) return;
    sameNatTimer = setTimeout(() => {
      sameNatTimer = undefined;
      if (hasSameNatWithoutRelay() && !pathAbort.signal.aborted) {
        sameNatTimedOut = true;
        pathAbort.abort();
      }
    }, SAME_NAT_HAIRPIN_GRACE_MS);
  };
  const recordCandidate = (side: 'local' | 'remote', candidateJson: string) => {
    if (mode !== 'nat') return;
    const info = parseIceCandidateInfo(candidateJson);
    if (!info) return;
    if (info.type === 'relay') {
      hasRelayCandidate = true;
      if (sameNatTimer) {
        clearTimeout(sameNatTimer);
        sameNatTimer = undefined;
      }
      return;
    }
    if (info.type === 'srflx' && info.address) {
      if (side === 'local') localSrflxIps.add(info.address);
      else remoteSrflxIps.add(info.address);
      armSameNatGraceIfNeeded();
    }
  };

  const fail = (code: P2pHandshakeProbeCode): SinglePathInternalResult => ({
    path: {
      mode,
      status: 'error',
      code,
      latencyMs: Date.now() - startedAt,
    },
    answerLatencyMs,
    ...(peerVersion ? { peerVersion } : {}),
    localIceCount,
    remoteIceCount: rawRemoteIceCount,
  });

  let grantGuid: string | undefined;
  let cleanedUp = false;
  let grantRevoked = false;
  const revokeGrant = (guid?: string) => {
    if (!guid || grantRevoked) return;
    grantRevoked = true;
    void endWebClientSession(guid).catch(() => {});
  };
  let offerer: WebRtcOfferer | undefined;
  let rendezvous: BinaryTransport | undefined;

  try {
    let grant: Awaited<ReturnType<typeof createWebClientSession>>;
    try {
      const grantPromise = createWebClientSession(targetId);
      // If timeout/abort fires while POST /sessions is still in flight,
      // revoke the grant as soon as it resolves so it never leaks server-side.
      void grantPromise
        .then((created) => {
          if (cleanedUp && created?.sessionGuid) {
            revokeGrant(created.sessionGuid);
          }
        })
        .catch(() => {});
      grant = await withAbortAndTimeout(grantPromise, remaining(), signal);
    } catch (error) {
      if (error instanceof SessionError && error.code === 'cancelled') {
        return fail('aborted');
      }
      if (error instanceof SessionError && error.code === 'timeout') {
        return fail('timeout');
      }
      const status = webClientHttpStatus(error);
      if (status === 401 || status === 403) return fail('auth_denied');
      return fail('gateway_error');
    }
    grantGuid = grant.sessionGuid;

    const effectiveIce = mode === 'direct' ? [] : iceServers;
    const profile: ServerProfile = {
      serverPublicKey,
      iceServers: effectiveIce,
    };

    try {
      offerer = new WebRtcOfferer(effectiveIce, rtcFactory);
    } catch {
      return fail(
        mode === 'nat' && effectiveIce.length > 0
          ? 'ice_failed'
          : 'webrtc_unavailable',
      );
    }

    let webrtcSdpOffer: string;
    try {
      webrtcSdpOffer = await withAbortAndTimeout(
        offerer.createOffer(),
        remaining(),
        signal,
      );
    } catch (error) {
      if (error instanceof SessionError && error.code === 'cancelled') {
        return fail('aborted');
      }
      if (error instanceof SessionError && error.code === 'timeout') {
        return fail('timeout');
      }
      return fail('webrtc_unavailable');
    }

    try {
      rendezvous = new BinaryTransport(
        gatewaySocketFactory(grant, profile, origin),
      );
      await withAbortAndTimeout(
        rendezvous.open(GATEWAY_RENDEZVOUS_TARGET),
        remaining(),
        signal,
      );
    } catch (error) {
      if (error instanceof SessionError && error.code === 'cancelled') {
        return fail('aborted');
      }
      return fail('gateway_error');
    }

    const punchSentAt = Date.now();
    try {
      rendezvous.send(
        hbb.RendezvousMessage.encode({
          punchHoleRequest: {
            id: targetId,
            licenceKey: profile.serverPublicKey,
            connType: hbb.ConnType.DEFAULT_CONN,
            natType: hbb.NatType.SYMMETRIC,
            forceRelay: true,
            version: '1.4.9',
            webrtcSdpOffer,
          },
        }).finish(),
      );
    } catch {
      return fail('gateway_error');
    }

    let response: hbb.RendezvousMessage | undefined;
    let preReplyIce = 0;
    try {
      while (!response) {
        const left = deadline - Date.now();
        if (left <= 0) return fail('timeout');
        const bytes = await withAbortAndTimeout(
          rendezvous.receive(left),
          left,
          signal,
        );
        const decoded = hbb.RendezvousMessage.decode(bytes);
        if (decoded.iceCandidate) {
          if (
            decoded.iceCandidate.candidate &&
            preReplyIce < MAX_PRE_REPLY_ICE
          ) {
            preReplyIce += 1;
            if (
              offerer.sessionKey &&
              decoded.iceCandidate.sessionKey === offerer.sessionKey
            ) {
              rawRemoteIceCount += 1;
              recordCandidate('remote', decoded.iceCandidate.candidate);
              if (
                candidateMatchesPathMode(decoded.iceCandidate.candidate, mode)
              ) {
                try {
                  await offerer.addRemoteIce(decoded.iceCandidate.candidate);
                } catch {
                  // ignore single malformed candidate
                }
              }
            }
          }
          continue;
        }
        response = decoded;
      }
    } catch (error) {
      if (error instanceof SessionError && error.code === 'cancelled') {
        return fail('aborted');
      }
      if (error instanceof SessionError && error.code === 'timeout') {
        return fail('timeout');
      }
      return fail('gateway_error');
    }

    answerLatencyMs = Date.now() - punchSentAt;
    const relay = response.relayResponse;
    if (!relay) {
      const failure = response.punchHoleResponse;
      if (failure?.otherFailure) return fail('peer_refused');
      return fail('peer_offline');
    }
    if (relay.refuseReason) return fail('peer_refused');
    if (relay.version) peerVersion = relay.version;
    const webrtcAnswer = relay.webrtcSdpAnswer || '';
    if (!webrtcAnswer) return fail('peer_no_answer');

    const activeOfferer = offerer;
    const activeRendezvous = rendezvous;
    activeOfferer.onLocalIce((candidate) => {
      recordCandidate('local', candidate);
      if (!candidateMatchesPathMode(candidate, mode)) return;
      try {
        activeRendezvous.send(
          hbb.RendezvousMessage.encode({
            iceCandidate: {
              id: targetId,
              sessionKey: activeOfferer.sessionKey,
              candidate,
            },
          }).finish(),
        );
        localIceCount += 1;
      } catch {
        // signaling socket closed
      }
    });

    let readingIce = true;
    const iceLoop = (async () => {
      try {
        while (readingIce) {
          const bytes = await activeRendezvous.receive();
          if (!readingIce) return;
          const msg = hbb.RendezvousMessage.decode(bytes);
          const ice = msg.iceCandidate;
          if (
            ice?.candidate &&
            activeOfferer.sessionKey &&
            ice.sessionKey === activeOfferer.sessionKey
          ) {
            rawRemoteIceCount += 1;
            recordCandidate('remote', ice.candidate);
            if (candidateMatchesPathMode(ice.candidate, mode)) {
              try {
                await activeOfferer.addRemoteIce(ice.candidate);
              } catch {
                // ignore single rejected candidate
              }
            }
          }
        }
      } catch {
        // rendezvous closed
      }
    })();
    void iceLoop.catch(() => {});

    try {
      await withAbortAndTimeout(
        activeOfferer.setRemoteAnswer(webrtcAnswer),
        remaining(),
        signal,
      );
    } catch (error) {
      readingIce = false;
      if (error instanceof SessionError && error.code === 'cancelled') {
        return fail('aborted');
      }
      if (error instanceof SessionError && error.code === 'timeout') {
        return fail('timeout');
      }
      return fail('answer_invalid');
    }

    try {
      waitingForOpen = true;
      armSameNatGraceIfNeeded();
      await withAbortAndTimeout(
        activeOfferer.whenOpen(remaining()),
        remaining(),
        pathAbort.signal,
      );
      waitingForOpen = false;
      readingIce = false;
      const route = await withAbortAndTimeout(
        activeOfferer.readSelectedRoute(readSelectedRoute),
        500,
        signal,
      ).catch(() => undefined);
      const usage: P2pPathProbeResult['iceServerUsage'] =
        mode === 'direct'
          ? 'none'
          : (route?.iceServerUsage ??
            (route?.candidateType === 'relay' ? 'turn' : 'stun'));
      return {
        path: {
          mode,
          status: 'ok',
          code: 'ok',
          latencyMs: Date.now() - startedAt,
          candidateType:
            mode === 'direct'
              ? 'host'
              : (route?.candidateType ??
                (usage === 'turn' ? 'relay' : 'srflx')),
          ...(route?.protocol ? { protocol: route.protocol } : {}),
          ...(route?.remoteAddress
            ? { remoteAddress: route.remoteAddress }
            : {}),
          iceServerUsage: usage,
          ...(route?.iceServerUrl ? { iceServerUrl: route.iceServerUrl } : {}),
        },
        answerLatencyMs,
        ...(peerVersion ? { peerVersion } : {}),
        localIceCount,
        remoteIceCount: rawRemoteIceCount,
      };
    } catch (error) {
      waitingForOpen = false;
      readingIce = false;
      if (signal.aborted) {
        return fail('aborted');
      }
      if (sameNatTimedOut || hasSameNatWithoutRelay()) {
        return fail('same_nat_no_hairpin');
      }
      if (error instanceof SessionError && error.code === 'cancelled') {
        return fail('aborted');
      }
      if (rawRemoteIceCount === 0 && !activeOfferer.remoteHasInlineCandidates) {
        return fail('no_remote_ice');
      }
      if (error instanceof SessionError && error.code === 'timeout') {
        return fail('timeout');
      }
      return fail('ice_failed');
    }
  } finally {
    cleanedUp = true;
    if (sameNatTimer) {
      clearTimeout(sameNatTimer);
      sameNatTimer = undefined;
    }
    signal.removeEventListener('abort', onParentAbort);
    offerer?.close();
    rendezvous?.close();
    revokeGrant(grantGuid);
  }
}

/**
 * Runs a real, non-intrusive dual-path browser-to-peer WebRTC P2P handshake
 * probe sequentially (NAT first, then LAN / overlay direct) so the remote peer
 * never handles two simultaneous STUN/ICE gathering bursts:
 *  - `nat`: public NAT / TURN path (configured/default STUN/TURN, `srflx`/`relay` only)
 *  - `direct`: pure LAN / overlay path (`iceServers: []`, `host` candidates only)
 *
 * Neither path sends LoginRequest (no remote user popup or password prompt),
 * and both immediately close their DataChannel and revoke temporary grants.
 */
export async function probeWebRtcHandshake(
  options: P2pHandshakeProbeOptions,
): Promise<P2pHandshakeProbeResult> {
  const startedAt = Date.now();
  const natAttemptTimeoutMs =
    options.timeoutMs ?? DEFAULT_NAT_ATTEMPT_TIMEOUT_MS;
  const directTimeoutMs = options.timeoutMs
    ? Math.min(options.timeoutMs, DEFAULT_DIRECT_TIMEOUT_MS)
    : DEFAULT_DIRECT_TIMEOUT_MS;
  const origin =
    options.origin ??
    (typeof window !== 'undefined' ? window.location.origin : '');
  const rtcCtor =
    options.rtcFactory?.RTCPeerConnection ?? globalThis.RTCPeerConnection;

  const failTop = (
    code: P2pHandshakeProbeCode,
    extra?: {
      answerLatencyMs?: number | null;
      peerVersion?: string;
      localIceCount?: number;
      remoteIceCount?: number;
    },
  ): P2pHandshakeProbeResult => ({
    status: 'error',
    code,
    totalLatencyMs: Date.now() - startedAt,
    answerLatencyMs: extra?.answerLatencyMs ?? null,
    ...(extra?.peerVersion ? { peerVersion: extra.peerVersion } : {}),
    localIceCount: extra?.localIceCount ?? 0,
    remoteIceCount: extra?.remoteIceCount ?? 0,
  });

  if (typeof rtcCtor !== 'function') {
    return failTop('webrtc_unavailable');
  }
  if (options.signal?.aborted) {
    return failTop('aborted');
  }

  let targetId: string;
  try {
    targetId = normalizeTargetId(options.targetId);
  } catch {
    return failTop('peer_offline');
  }

  const natIceServers = options.iceServers?.length
    ? options.iceServers
    : DEFAULT_ICE_SERVERS;
  const serverPublicKey = options.serverPublicKey.trim();

  const sharedAbort = new AbortController();
  const onOuterAbort = () => sharedAbort.abort();
  options.signal?.addEventListener('abort', onOuterAbort, { once: true });

  try {
    let natRes = await probeSinglePath({
      mode: 'nat',
      targetId,
      serverPublicKey,
      iceServers: natIceServers,
      origin,
      timeoutMs: natAttemptTimeoutMs,
      signal: sharedAbort.signal,
      rtcFactory: options.rtcFactory,
    });

    if (options.signal?.aborted) {
      return failTop('aborted');
    }

    if (
      natRes.path.status === 'error' &&
      SHARED_FATAL_CODES.has(natRes.path.code)
    ) {
      return failTop(natRes.path.code, {
        answerLatencyMs: natRes.answerLatencyMs,
        peerVersion: natRes.peerVersion,
        localIceCount: natRes.localIceCount,
        remoteIceCount: natRes.remoteIceCount,
      });
    }

    // Overseas UDP STUN packets can drop on a single gathering attempt (the peer's
    // ICE agent only gathers once per RTCPeerConnection). Retry once cleanly for
    // transient timeout / ice_failed while keeping same-NAT non-hairpin fast.
    if (
      natRes.path.status === 'error' &&
      (natRes.path.code === 'timeout' || natRes.path.code === 'ice_failed') &&
      !options.signal?.aborted
    ) {
      const retryRes = await probeSinglePath({
        mode: 'nat',
        targetId,
        serverPublicKey,
        iceServers: natIceServers,
        origin,
        timeoutMs: natAttemptTimeoutMs,
        signal: sharedAbort.signal,
        rtcFactory: options.rtcFactory,
      });
      if (options.signal?.aborted) {
        return failTop('aborted');
      }
      if (
        retryRes.path.status === 'error' &&
        SHARED_FATAL_CODES.has(retryRes.path.code)
      ) {
        return failTop(retryRes.path.code, {
          answerLatencyMs: retryRes.answerLatencyMs ?? natRes.answerLatencyMs,
          peerVersion: retryRes.peerVersion ?? natRes.peerVersion,
          localIceCount: natRes.localIceCount + retryRes.localIceCount,
          remoteIceCount: natRes.remoteIceCount + retryRes.remoteIceCount,
        });
      }
      if (
        retryRes.path.status === 'ok' ||
        retryRes.path.code === 'same_nat_no_hairpin'
      ) {
        natRes = retryRes;
      }
    }

    const directRes = await probeSinglePath({
      mode: 'direct',
      targetId,
      serverPublicKey,
      iceServers: [],
      origin,
      timeoutMs: directTimeoutMs,
      signal: sharedAbort.signal,
      rtcFactory: options.rtcFactory,
    });

    if (options.signal?.aborted) {
      return failTop('aborted');
    }

    const peerVersion = directRes.peerVersion ?? natRes.peerVersion;
    const answerLatencyMs = directRes.answerLatencyMs ?? natRes.answerLatencyMs;
    const localIceCount = directRes.localIceCount + natRes.localIceCount;
    const remoteIceCount = directRes.remoteIceCount + natRes.remoteIceCount;

    if (natRes.path.status === 'error' && directRes.path.status === 'error') {
      if (
        natRes.path.code === 'no_remote_ice' &&
        directRes.path.code === 'no_remote_ice'
      ) {
        return failTop('no_remote_ice', {
          answerLatencyMs,
          peerVersion,
          localIceCount,
          remoteIceCount,
        });
      }
      if (SHARED_FATAL_CODES.has(directRes.path.code)) {
        return failTop(directRes.path.code, {
          answerLatencyMs,
          peerVersion,
          localIceCount,
          remoteIceCount,
        });
      }
    }

    const directOk = directRes.path.status === 'ok';
    const natOk = natRes.path.status === 'ok';
    const winner = directOk ? directRes.path : natOk ? natRes.path : undefined;

    return {
      status: winner ? 'ok' : 'error',
      code: winner
        ? 'ok'
        : directRes.path.code !== 'timeout'
          ? directRes.path.code
          : natRes.path.code,
      totalLatencyMs: Date.now() - startedAt,
      answerLatencyMs,
      ...(peerVersion ? { peerVersion } : {}),
      localIceCount,
      remoteIceCount,
      direct: directRes.path,
      nat: natRes.path,
      ...(winner?.candidateType ? { candidateType: winner.candidateType } : {}),
      ...(winner?.protocol ? { protocol: winner.protocol } : {}),
      ...(winner?.remoteAddress ? { remoteAddress: winner.remoteAddress } : {}),
      ...(winner?.iceServerUsage
        ? { iceServerUsage: winner.iceServerUsage }
        : {}),
      ...(winner?.iceServerUrl ? { iceServerUrl: winner.iceServerUrl } : {}),
    };
  } finally {
    options.signal?.removeEventListener('abort', onOuterAbort);
  }
}
