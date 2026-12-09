import { util } from 'protobufjs/minimal';
import { imagePacketFits, imagePixels } from '../clipboard/image';
import {
  type CodecPreference,
  decodingOptions,
  supportsTrueColor,
  type VideoCapabilities,
  videoBatch,
} from '../media/video-codecs';
import { hbb } from '../protocol';
import { CHAT_LIMITS, validChat } from './chat';
import {
  challengeFromHash,
  createKeyExchange,
  cryptoReady,
  decodeServerKey,
  derivePasswordHash,
  dtlsFingerprintBound,
  type KxVersion,
  verifyIdentity,
} from './crypto';
import {
  DISPLAY_LIMITS,
  DisplayCatalog,
  validDisplay,
  validFrameSize,
} from './display';
import { SessionError, type SessionErrorCode } from './errors';
import {
  GATEWAY_RELAY_TARGET,
  GATEWAY_RENDEZVOUS_TARGET,
  type IceServer,
  normalizeTargetId,
  type ServerProfile,
  validateAdvertisedRelay,
  validateProfile,
} from './profile';
import type {
  CredentialBinding,
  RememberedCredentials,
} from './remembered-credentials';
import { BinaryTransport, type SocketFactory } from './transport';
import { type RtcFactory, WebRtcOfferer } from './webrtc-transport';

export type SessionState =
  | 'idle'
  | 'connecting'
  | 'securing'
  | 'checkingCredentials'
  | 'automaticAuthenticating'
  | 'authenticating'
  | 'awaitingApproval'
  | 'twoFactor'
  | 'connected'
  | 'closed'
  | 'failed';
export type WebRtcFallbackReason =
  | 'disabled'
  | 'offer_failed'
  | 'peer_no_answer'
  | 'answer_invalid'
  | 'no_remote_ice'
  | 'ice_failed'
  | 'timeout';

export interface TransportSelectionDetail {
  fallbackReason?: WebRtcFallbackReason;
}

export interface WindowsSessionOption {
  sid: number;
  name: string;
}

export interface WindowsSessionsInfo {
  sessions: WindowsSessionOption[];
  currentSid: number;
}

export const EMPTY_DISPLAY_GRACE_MS = 5000;

export interface SessionEvents {
  authentication?: (succeeded: boolean) => void;
  security: (kxVersion: KxVersion | undefined) => void;
  state: (state: SessionState) => void;
  error: (code: SessionErrorCode) => void;
  message: (message: hbb.Message) => void | Promise<void>;
  permissions: (permissions: SessionPermissions) => void;
  displayTransition?: (active: boolean) => void;
  windowsSessions?: (info: WindowsSessionsInfo | undefined) => void;
  transportSelected?: (
    transport: 'webrtc' | 'relay',
    detail?: TransportSelectionDetail,
  ) => void | Promise<void>;
}
export interface SessionPermissions {
  keyboard: boolean;
  clipboard: boolean;
  audio: boolean;
  file: boolean;
  recording?: boolean;
  restart?: boolean;
  blockInput?: boolean;
  privacyMode?: boolean;
}
export interface ViewOptions {
  quality: 'low' | 'balanced' | 'best' | 'custom';
  customQuality?: number;
  fps: number;
  remoteCursor: boolean;
}
export type VideoFlowMode = 'decoded-ack' | 'bounded-stream';

const MAX_HELD_KEYS = 256;

// 只在 Worker 的桌面/文件会话之间移交，不得发布到页面或持久化。
export interface FileAuthentication {
  profile: ServerProfile;
  targetId: string;
  sessionId: NonNullable<hbb.ILoginRequest['sessionId']>;
  salt: string;
  passwordH1: Uint8Array;
}
function randomSessionId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  // uint64 使用 protobuf 的 Long，禁止将完整随机值转成 number。
  let value = 0n;
  for (const byte of bytes) value = (value << 8n) | BigInt(byte);
  if (!util.Long) throw new SessionError('protocol');
  value ||= 1n;
  // protobuf 的 util 类型只声明 low/high；运行时为生成协议所用的同一 Long。
  return new util.Long(
    Number(value & 0xffffffffn) | 0,
    Number(value >> 32n) | 0,
    true,
  ) as NonNullable<hbb.ILoginRequest['sessionId']>;
}
function sameIceServers(
  a: IceServer[] | undefined,
  b: IceServer[] | undefined,
) {
  if (!a && !b) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every((server, index) => {
    const other = b[index];
    return (
      server.urls === other.urls &&
      server.username === other.username &&
      server.credential === other.credential
    );
  });
}
function sameProfile(a: ServerProfile, b: ServerProfile) {
  return (
    a.idServerUrl === b.idServerUrl &&
    a.relayServerUrl === b.relayServerUrl &&
    a.serverPublicKey === b.serverPublicKey &&
    sameIceServers(a.iceServers, b.iceServers)
  );
}

// Mirrors the native controller's relay-fallback delay: an already-established
// relay result is held back this long while a WebRTC attempt is still in flight.
const RELAY_FALLBACK_DELAY_MS = 2500;
const WEBRTC_OFFER_TIMEOUT_MS = 4000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new SessionError('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

interface TransportRace {
  transport: BinaryTransport;
  kind: 'webrtc' | 'relay';
  webrtcTimedOut?: boolean;
  webrtcError?: unknown;
}

// WebRTC is preferred: a WebRTC success wins immediately, a relay success is
// held for the fallback delay before it is used. If the held relay closes early
// due to a relay transport error, discard it so an in-flight WebRTC attempt can
// still win; auth/session revocation closes fail immediately.
function isFatalRelayError(error: unknown): error is SessionError {
  return (
    error instanceof SessionError &&
    (error.code === 'sessionExpired' || error.code === 'authorization')
  );
}

function raceTransports(
  webrtc: Promise<BinaryTransport>,
  relay: Promise<BinaryTransport>,
  fallbackDelayMs: number,
  webrtcEnabled: boolean,
): Promise<TransportRace> {
  if (!webrtcEnabled)
    return relay.then((transport) => ({ transport, kind: 'relay' as const }));
  return new Promise<TransportRace>((resolve, reject) => {
    let settled = false;
    let webrtcResult:
      | { ok: true; value: BinaryTransport }
      | { ok: false; error: unknown }
      | undefined;
    let relayResult:
      | { ok: true; value: BinaryTransport }
      | { ok: false; error: unknown }
      | undefined;
    let relayTimer: ReturnType<typeof setTimeout> | undefined;
    let unsubRelayClose: (() => void) | undefined;
    const cleanup = () => {
      if (relayTimer) {
        clearTimeout(relayTimer);
        relayTimer = undefined;
      }
      unsubRelayClose?.();
      unsubRelayClose = undefined;
    };
    const finish = (
      kind: 'webrtc' | 'relay',
      value: BinaryTransport,
      meta?: { webrtcTimedOut?: boolean; webrtcError?: unknown },
    ) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({ transport: value, kind, ...meta });
    };
    const failAll = (error: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const settle = () => {
      if (webrtcResult?.ok) {
        finish('webrtc', webrtcResult.value);
        return;
      }
      // If WebRTC has already failed, resolve an active relay immediately without
      // waiting for the fallback delay. Never select a relay that already closed.
      if (
        relayResult?.ok &&
        !relayResult.value.closed &&
        (!relayTimer || webrtcResult?.ok === false)
      ) {
        finish('relay', relayResult.value, {
          webrtcTimedOut: webrtcResult === undefined,
          ...(webrtcResult && !webrtcResult.ok
            ? { webrtcError: webrtcResult.error }
            : {}),
        });
        return;
      }
      if (webrtcResult && !webrtcResult.ok && relayResult && !relayResult.ok) {
        failAll(webrtcResult.error);
      }
    };
    webrtc.then(
      (value) => {
        webrtcResult = { ok: true, value };
        settle();
      },
      (error) => {
        webrtcResult = { ok: false, error };
        settle();
      },
    );
    relay.then(
      (value) => {
        if (settled) return;
        if (value.closed) {
          const err = value.endError ?? new SessionError('transport');
          if (isFatalRelayError(err)) {
            failAll(err);
            return;
          }
          relayResult = { ok: false, error: err };
          settle();
          return;
        }
        relayResult = { ok: true, value };
        unsubRelayClose = value.onClose((err) => {
          if (settled) return;
          if (relayTimer) {
            clearTimeout(relayTimer);
            relayTimer = undefined;
          }
          unsubRelayClose = undefined;
          if (isFatalRelayError(err)) {
            failAll(err);
            return;
          }
          relayResult = { ok: false, error: err };
          settle();
        });
        if (webrtcResult && !webrtcResult.ok) {
          settle();
          return;
        }
        relayTimer = setTimeout(() => {
          relayTimer = undefined;
          settle();
        }, fallbackDelayMs);
      },
      (error) => {
        if (settled) return;
        if (isFatalRelayError(error)) {
          failAll(error);
          return;
        }
        relayResult = { ok: false, error };
        settle();
      },
    );
  });
}

const MAX_PRIVACY_IMPL_KEY = 128;

function parseSupportedPrivacyImpls(
  platformAdditions?: string | null,
): string[] {
  if (!platformAdditions) return [];
  try {
    const parsed = JSON.parse(platformAdditions) as Record<string, unknown>;
    const raw = parsed?.supported_privacy_mode_impl;
    if (!Array.isArray(raw)) return [];
    const keys: string[] = [];
    for (const entry of raw) {
      const candidate = Array.isArray(entry) ? entry[0] : entry;
      if (typeof candidate !== 'string') continue;
      const key = candidate.trim();
      if (key && key.length <= MAX_PRIVACY_IMPL_KEY && !keys.includes(key)) {
        keys.push(key);
      }
    }
    return keys;
  } catch {
    return [];
  }
}

function parseSupportsViewCamera(platformAdditions?: string | null): boolean {
  if (!platformAdditions) return false;
  try {
    const parsed = JSON.parse(platformAdditions) as Record<string, unknown>;
    return parsed?.support_view_camera === true;
  } catch {
    return false;
  }
}

const MAX_WINDOWS_SESSIONS = 64;
const MAX_WINDOWS_SESSION_NAME = 128;

function sanitizeSessionName(raw: string | null | undefined, sid: number) {
  let clean = '';
  for (const ch of raw ?? '') {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x20 && code !== 0x7f) clean += ch;
  }
  const trimmed = clean.trim().slice(0, MAX_WINDOWS_SESSION_NAME);
  return trimmed || `Session ${sid}`;
}

export function parseWindowsSessions(
  raw?: hbb.IWindowsSessions | null,
): WindowsSessionsInfo | undefined {
  if (!raw?.sessions?.length) return undefined;
  const seen = new Set<number>();
  const sessions: WindowsSessionOption[] = [];
  for (const item of raw.sessions.slice(0, MAX_WINDOWS_SESSIONS)) {
    const sid = item?.sid;
    if (
      typeof sid !== 'number' ||
      !Number.isInteger(sid) ||
      sid < 0 ||
      sid > 0xffffffff ||
      seen.has(sid)
    )
      continue;
    seen.add(sid);
    sessions.push({ sid, name: sanitizeSessionName(item.name, sid) });
  }
  const currentSid = raw.currentSid;
  if (
    sessions.length <= 1 ||
    typeof currentSid !== 'number' ||
    !Number.isInteger(currentSid) ||
    !seen.has(currentSid)
  )
    return undefined;
  return { sessions, currentSid };
}

export class RemoteSession {
  private generation = 0;
  private state: SessionState = 'idle';
  private transport?: BinaryTransport;
  private offerer?: WebRtcOfferer;
  private challenge?: { salt: string; challenge: string };
  private targetId = '';
  private profile?: ServerProfile;
  private sessionId?: NonNullable<hbb.ILoginRequest['sessionId']>;
  private passwordCandidate?: { salt: string; passwordH1: Uint8Array };
  private reuse?: FileAuthentication;
  private credentialEpoch = 0;
  private remember = false;
  private rememberedAttempted = false;
  private rememberedUsed = false;
  private peerKey = '';
  private readOnly = false;
  private clipboardEnabled = true;
  private videoBytes = 0;
  private received = 0;
  private networkDelay: number | undefined;
  private targetBitrateKbps: number | undefined;
  private testDelayReceived = 0;
  private testDelayReplied = 0;
  private lastProbeAt: number | undefined;
  private capabilities: VideoCapabilities = {
    vp9: true,
    vp8: false,
    av1: false,
    vp9_444: false,
    av1_444: false,
  };
  private codecPreference: CodecPreference = 'auto';
  private encoding: hbb.ISupportedEncoding | undefined;
  private trueColor = false;
  private chatSent = -Infinity;
  private callTimestamp = 0;
  private voiceActive = false;
  private videoDisplay = 0;
  private sasEnabled = false;
  private attempts = 0;
  private twoFactorAttempts = 0;
  private authenticationRequest = 0;
  private authTimer?: ReturnType<typeof setTimeout>;
  private permissions: SessionPermissions = {
    keyboard: true,
    clipboard: true,
    audio: true,
    file: true,
    recording: true,
    restart: true,
    blockInput: true,
    privacyMode: true,
  };
  private displays: hbb.IDisplayInfo[] = [];
  private displayCatalog = new DisplayCatalog();
  // Track accepted wire input separately from the DOM's focus/key state.
  private heldKeys = new Map<string, hbb.IKeyEvent>();
  private heldButtons = new Set<number>();
  private mode: 'desktop' | 'camera' = 'desktop';
  private supportedPrivacyImpls: string[] = [];
  private activePrivacyImplKey = '';
  private emptyDisplayTimer?: ReturnType<typeof setTimeout>;
  private displayTransitioning = false;
  private windowsSessions?: WindowsSessionsInfo;

  private clearEmptyDisplayGrace(notify = false) {
    clearTimeout(this.emptyDisplayTimer);
    this.emptyDisplayTimer = undefined;
    if (this.displayTransitioning) {
      this.displayTransitioning = false;
      if (notify) this.events.displayTransition?.(false);
    }
  }

  private armEmptyDisplayGrace(generation: number) {
    if (this.displayTransitioning && this.emptyDisplayTimer !== undefined) {
      return;
    }
    if (!this.displayTransitioning) {
      this.displayTransitioning = true;
      this.events.displayTransition?.(true);
    }
    this.emptyDisplayTimer = setTimeout(() => {
      if (generation !== this.generation || this.state !== 'connected') return;
      this.emptyDisplayTimer = undefined;
      this.displayTransitioning = false;
      this.fail('displayTransition');
    }, EMPTY_DISPLAY_GRACE_MS);
  }

  constructor(
    private readonly events: SessionEvents,
    private readonly socketFactory?: SocketFactory,
    private readonly kind: 'desktop' | 'file' = 'desktop',
    private readonly credentials?: Pick<
      RememberedCredentials,
      'load' | 'save' | 'forget' | 'cancel'
    >,
    // 调用者明确选择视频反馈；保留解码后ACK作为同条件对照与兼容回退。
    private readonly videoFlow: VideoFlowMode = 'decoded-ack',
    private readonly rtcFactory?: RtcFactory,
  ) {}

  private transition(state: SessionState) {
    this.state = state;
    this.events.state(state);
  }
  private current(generation: number) {
    if (generation !== this.generation) throw new SessionError('cancelled');
  }

  async connect(
    input: ServerProfile,
    rawId: string,
    reuse?: FileAuthentication,
    mode?: 'desktop' | 'camera',
    readOnly = false,
  ) {
    this.dispose();
    this.reuse = reuse;
    this.mode = mode ?? 'desktop';
    this.readOnly = Boolean(readOnly);
    const generation = this.generation;
    this.transition('connecting');
    const isCamera = this.mode === 'camera';
    this.permissions = {
      keyboard: !isCamera,
      clipboard: !isCamera,
      audio: true,
      file: !isCamera,
      recording: true,
      restart: !isCamera,
      blockInput: !isCamera,
      privacyMode: !isCamera,
    };
    this.attempts = 0;
    this.twoFactorAttempts = 0;
    try {
      await cryptoReady();
      this.current(generation);
      const profile = validateProfile(input);
      this.targetId = normalizeTargetId(rawId);
      this.profile = profile;
      if (
        this.reuse &&
        (this.kind !== 'file' ||
          this.reuse.targetId !== this.targetId ||
          !sameProfile(this.reuse.profile, profile) ||
          this.reuse.passwordH1.length !== 32)
      ) {
        this.clearReuse();
      }
      this.sessionId = this.reuse?.sessionId ?? randomSessionId();
      // WebRTC offerer: browser P2P over ICE, optional and best-effort.
      // File transfer channels and camera sessions stay on Controlled Relay so
      // server-side revocation and grant lifecycles remain enforced in the data plane.
      let offerer: WebRtcOfferer | undefined;
      let webrtcSdpOffer = '';
      const allowWebRtc =
        this.kind === 'desktop' &&
        this.mode !== 'camera' &&
        Boolean(profile.iceServers?.length);
      let preRaceFallback: WebRtcFallbackReason | undefined = allowWebRtc
        ? undefined
        : 'disabled';
      if (allowWebRtc && profile.iceServers?.length) {
        try {
          offerer = new WebRtcOfferer(profile.iceServers, this.rtcFactory);
          this.offerer = offerer;
          webrtcSdpOffer = await withTimeout(
            offerer.createOffer(),
            WEBRTC_OFFER_TIMEOUT_MS,
          );
          this.current(generation);
        } catch (error) {
          offerer?.close();
          if (this.offerer === offerer) this.offerer = undefined;
          offerer = undefined;
          webrtcSdpOffer = '';
          preRaceFallback = 'offer_failed';
          this.current(generation);
          if (error instanceof SessionError && error.code === 'cancelled') {
            throw error;
          }
        }
      }
      const rendezvous = new BinaryTransport(this.socketFactory);
      this.transport = rendezvous;
      await rendezvous.open(profile.idServerUrl ?? GATEWAY_RENDEZVOUS_TARGET);
      this.current(generation);
      rendezvous.send(
        hbb.RendezvousMessage.encode({
          punchHoleRequest: {
            id: this.targetId,
            licenceKey: profile.serverPublicKey,
            connType:
              this.kind === 'file'
                ? hbb.ConnType.FILE_TRANSFER
                : this.mode === 'camera'
                  ? hbb.ConnType.VIEW_CAMERA
                  : hbb.ConnType.DEFAULT_CONN,
            natType: hbb.NatType.SYMMETRIC,
            forceRelay: true,
            version: '1.4.9',
            webrtcSdpOffer,
          },
        }).finish(),
      );
      let response: hbb.RendezvousMessage | undefined;
      let remoteIceReceived = 0;
      let preReplyIceCount = 0;
      const replyDeadline = Date.now() + 12_000;
      while (!response) {
        const remainingReplyMs = replyDeadline - Date.now();
        if (remainingReplyMs <= 0) throw new SessionError('timeout');
        const decoded = hbb.RendezvousMessage.decode(
          await rendezvous.receive(remainingReplyMs),
        );
        this.current(generation);
        if (decoded.iceCandidate) {
          const earlyCandidate = decoded.iceCandidate.candidate;
          if (offerer && earlyCandidate && preReplyIceCount < 64) {
            preReplyIceCount += 1;
            const ice = decoded.iceCandidate;
            if (offerer.sessionKey && ice.sessionKey === offerer.sessionKey) {
              remoteIceReceived += 1;
              try {
                await offerer.addRemoteIce(earlyCandidate);
              } catch {
                // Ignore a malformed early candidate so the reply loop continues.
              }
            }
          }
          continue;
        }
        response = decoded;
      }
      const relay = response.relayResponse;
      if (!relay) {
        const failure = response.punchHoleResponse;
        if (!failure) throw new SessionError('protocol');
        if (failure.failure === hbb.PunchHoleResponse.Failure.LICENSE_MISMATCH)
          throw new SessionError('identity');
        if (
          failure.failure === hbb.PunchHoleResponse.Failure.LICENSE_OVERUSE ||
          failure.otherFailure
        )
          throw new SessionError('denied');
        throw new SessionError('offline');
      }
      if (relay.refuseReason) throw new SessionError('denied');
      if (!relay.uuid || !relay.version || !relay.pk)
        throw new SessionError('identity');
      if (profile.relayServerUrl !== undefined) {
        validateAdvertisedRelay(
          relay.relayServer || '',
          profile.relayServerUrl,
        );
      }
      const peerIdentity = verifyIdentity(
        relay.pk,
        decodeServerKey(profile.serverPublicKey),
        this.targetId,
      );
      this.peerKey = Array.from(peerIdentity.publicKey, (value) =>
        value.toString(16).padStart(2, '0'),
      ).join('');
      this.transition('securing');
      const webrtcAnswer = relay.webrtcSdpAnswer || '';
      const rtc = offerer && webrtcAnswer ? offerer : undefined;
      const webrtcViable = rtc !== undefined;
      if (!webrtcViable && !preRaceFallback) {
        preRaceFallback = 'peer_no_answer';
      }
      // Trickle ICE candidates ride the rendezvous socket until the DataChannel
      // opens or the relay wins and signaling is torn down.
      if (rtc) {
        rtc.onLocalIce((candidate) => {
          if (generation !== this.generation || rendezvous !== this.transport)
            return;
          try {
            rendezvous.send(
              hbb.RendezvousMessage.encode({
                iceCandidate: {
                  id: this.targetId,
                  sessionKey: rtc.sessionKey,
                  candidate,
                },
              }).finish(),
            );
          } catch {
            // signaling socket closed; the WebRTC leg fails on its own.
          }
        });
      }
      const iceBridgePromise = rtc
        ? (async () => {
            try {
              while (generation === this.generation) {
                const bytes = await rendezvous.receive();
                if (generation !== this.generation) return;
                const message = hbb.RendezvousMessage.decode(bytes);
                const ice = message.iceCandidate;
                if (
                  ice?.candidate &&
                  rtc.sessionKey &&
                  ice.sessionKey === rtc.sessionKey
                ) {
                  remoteIceReceived += 1;
                  try {
                    await rtc.addRemoteIce(ice.candidate);
                  } catch {
                    // Ignore a single rejected/malformed candidate so trickle ICE continues.
                  }
                }
              }
            } catch {
              // rendezvous closed; the WebRTC leg fails on its own.
            }
          })()
        : undefined;
      void iceBridgePromise?.catch(() => {});
      let relayTransport: BinaryTransport | undefined;
      const relayLeg = (async (): Promise<BinaryTransport> => {
        const transport = new BinaryTransport(this.socketFactory);
        relayTransport = transport;
        await transport.open(profile.relayServerUrl ?? GATEWAY_RELAY_TARGET);
        this.current(generation);
        transport.send(
          hbb.RendezvousMessage.encode({
            requestRelay: {
              connType:
                this.kind === 'file'
                  ? hbb.ConnType.FILE_TRANSFER
                  : this.mode === 'camera'
                    ? hbb.ConnType.VIEW_CAMERA
                    : hbb.ConnType.DEFAULT_CONN,
              id: this.targetId,
              uuid: relay.uuid,
              licenceKey: profile.serverPublicKey,
            },
          }).finish(),
        );
        return transport;
      })();
      let answerInvalid = false;
      const webrtcLeg = rtc
        ? (async (): Promise<BinaryTransport> => {
            try {
              await rtc.setRemoteAnswer(webrtcAnswer);
            } catch (error) {
              answerInvalid = true;
              throw error;
            }
            await rtc.whenOpen();
            const transport = new BinaryTransport(() => rtc.asSocket());
            await transport.open('webrtc');
            this.current(generation);
            return transport;
          })()
        : new Promise<BinaryTransport>(() => {});
      let transport: BinaryTransport;
      let usingWebRtc = false;
      let verifiedWebRtcOffer: ReturnType<typeof verifyIdentity> | undefined;
      try {
        const winner = await raceTransports(
          webrtcLeg,
          relayLeg,
          RELAY_FALLBACK_DELAY_MS,
          webrtcViable,
        );
        // The user may have cancelled while the race was pending.
        this.current(generation);
        transport = winner.transport;
        usingWebRtc = winner.kind === 'webrtc';
        if (usingWebRtc) {
          const remoteFingerprint = rtc?.remoteFingerprint ?? '';
          // Verify peer identity and DTLS certificate fingerprint binding BEFORE
          // requesting Console takeover or closing the backup relay socket so an
          // unverified/MITM peer never marks the grant as WebRTC.
          try {
            const signed = hbb.Message.decode(await transport.receive())
              .signedId?.id;
            this.current(generation);
            if (!signed) throw new SessionError('identity');
            const offer = verifyIdentity(
              signed,
              peerIdentity.publicKey,
              this.targetId,
            );
            if (
              !dtlsFingerprintBound(
                offer.dtlsFingerprint ?? '',
                remoteFingerprint,
              )
            ) {
              throw new SessionError('identity');
            }
            verifiedWebRtcOffer = offer;
            if (
              relayTransport?.closed &&
              isFatalRelayError(relayTransport.endError)
            ) {
              throw relayTransport.endError;
            }
            if (transport.closed) {
              throw transport.endError ?? new SessionError('transport');
            }
            const takeover = this.events.transportSelected?.('webrtc');
            if (takeover) {
              await new Promise<void>((resolve, reject) => {
                let done = false;
                const finish = (ok: boolean, err?: unknown) => {
                  if (done) return;
                  done = true;
                  unsubClose();
                  if (ok) resolve();
                  else reject(err);
                };
                const unsubClose = transport.onClose((err) =>
                  finish(false, err),
                );
                Promise.resolve(takeover).then(
                  () => finish(true),
                  (err) => finish(false, err),
                );
              });
            }
            this.current(generation);
            if (transport.closed) {
              throw transport.endError ?? new SessionError('transport');
            }
          } catch (error) {
            transport.close();
            throw error;
          }
          relayTransport?.close();
          relayTransport = undefined;
        } else {
          const fallbackReason: WebRtcFallbackReason =
            preRaceFallback ??
            (answerInvalid
              ? 'answer_invalid'
              : remoteIceReceived === 0 && !rtc?.remoteHasInlineCandidates
                ? 'no_remote_ice'
                : winner.webrtcTimedOut
                  ? 'timeout'
                  : 'ice_failed');
          await this.events.transportSelected?.('relay', { fallbackReason });
          this.current(generation);
          offerer?.close();
        }
        if (this.offerer === offerer) this.offerer = undefined;
        // Either way the signaling socket is no longer needed.
        rendezvous.close();
      } catch (error) {
        offerer?.close();
        if (this.offerer === offerer) this.offerer = undefined;
        relayTransport?.close();
        rendezvous.close();
        throw error;
      }
      this.transport = transport;
      if (usingWebRtc) {
        const exchange = createKeyExchange(verifiedWebRtcOffer!, 0);
        try {
          transport.send(
            hbb.Message.encode({ publicKey: exchange.publicKey }).finish(),
          );
        } finally {
          // WebRTC DataChannels are encrypted by DTLS; RustDesk's WebRTCStream
          // treats set_key as a no-op and sends raw framed protobufs.
          exchange.cipher.dispose();
        }
        this.events.security(0);
      } else {
        const signed = hbb.Message.decode(await transport.receive()).signedId
          ?.id;
        this.current(generation);
        if (!signed) throw new SessionError('identity');
        // Only the peer-signed session offer negotiates KX, not relay metadata.
        const offer = verifyIdentity(
          signed,
          peerIdentity.publicKey,
          this.targetId,
        );
        const exchange = createKeyExchange(offer);
        try {
          transport.send(
            hbb.Message.encode({ publicKey: exchange.publicKey }).finish(),
          );
          transport.secure(exchange.cipher);
        } catch (error) {
          exchange.cipher.dispose();
          throw error;
        }
        this.events.security(exchange.kxVersion);
      }
      this.transition(
        this.kind === 'desktop' && this.credentials
          ? 'checkingCredentials'
          : 'authenticating',
      );
      this.armAuthenticationTimeout();
      while (generation === this.generation) {
        const message = hbb.Message.decode(await transport.receive(120000));
        this.current(generation);
        if (message.hash) {
          if (this.state === 'connected') throw new SessionError('protocol');
          const { salt, challenge } = message.hash;
          if (
            !salt ||
            !challenge ||
            salt.length > 4096 ||
            challenge.length > 4096
          )
            throw new SessionError('protocol');
          this.challenge = { salt, challenge };
          if (this.reuse && this.reuse.salt === salt)
            await this.submitAuthentication(undefined, true);
          else {
            this.clearReuse();
            const request = this.authenticationRequest;
            const binding = this.credentialBinding(salt);
            if (
              !this.rememberedAttempted &&
              binding &&
              this.kind === 'desktop' &&
              this.credentials
            )
              this.transition('checkingCredentials');
            const stored =
              !this.rememberedAttempted && binding && this.kind === 'desktop'
                ? await this.credentials?.load(binding).catch(() => undefined)
                : undefined;
            if (
              generation !== this.generation ||
              request !== this.authenticationRequest
            ) {
              stored?.fill(0);
              continue;
            }
            this.rememberedAttempted = true;
            if (stored && this.sessionId && this.profile) {
              this.rememberedUsed = true;
              this.reuse = {
                profile: this.profile,
                targetId: this.targetId,
                sessionId: this.sessionId,
                salt,
                passwordH1: stored,
              };
              await this.submitAuthentication(undefined, true);
            } else {
              this.transition('authenticating');
              await this.submitPassword('');
            }
          }
        } else if (message.loginResponse) {
          if (this.state === 'connected') throw new SessionError('protocol');
          const response = message.loginResponse;
          if (response.error) {
            if (
              response.error === '2FA Required' ||
              response.error === 'Wrong 2FA Code'
            ) {
              // 原生被控端在校验密码后复用同一加密通道等待 TOTP，不能按普通登录错误断开。
              ++this.authenticationRequest;
              this.clearReuse();
              if (response.error === 'Wrong 2FA Code') {
                this.events.authentication?.(false);
                if (++this.twoFactorAttempts >= 5) {
                  this.fail('denied');
                  return;
                }
                this.events.error('twoFactor');
              } else {
                this.twoFactorAttempts = 0;
              }
              this.transition('twoFactor');
              this.armAuthenticationTimeout();
              continue;
            }
            if (response.error !== 'No Password Access')
              this.events.authentication?.(false);
            if (this.rememberedUsed) {
              this.rememberedUsed = false;
              if (response.error === 'Wrong Password') {
                void this.credentials?.forget();
              }
            }
            ++this.authenticationRequest;
            this.clearPassword();
            this.clearReuse();
            if (response.error === 'Wrong Password') {
              this.transition('authenticating');
              this.events.error('password');
            } else if (response.error === 'No Password Access') {
              // Native click-only approval keeps this encrypted session open.
              // Repeated notices must not extend the authentication deadline.
              this.transition('awaitingApproval');
            } else if (
              this.mode === 'camera' &&
              response.error === 'No permission of viewing camera'
            ) {
              throw new SessionError('cameraDenied');
            } else throw new SessionError('denied');
          } else if (response.peerInfo) {
            const selected = response.peerInfo.currentDisplay ?? 0;
            const rawDisplays = response.peerInfo.displays || [];
            if (this.kind === 'desktop' && this.mode === 'camera') {
              if (
                !parseSupportsViewCamera(response.peerInfo.platformAdditions)
              ) {
                throw new SessionError('cameraUnsupported');
              }
              if (!rawDisplays.length) {
                throw new SessionError('noCamera');
              }
            }
            if (
              rawDisplays.length > DISPLAY_LIMITS.count ||
              !rawDisplays.every(validDisplay) ||
              !Number.isInteger(selected) ||
              selected < 0 ||
              (this.kind === 'desktop' &&
                rawDisplays.length > 0 &&
                selected >= rawDisplays.length)
            )
              throw new SessionError('protocol');
            const winSessions = parseWindowsSessions(
              response.peerInfo.windowsSessions,
            );
            clearTimeout(this.authTimer);
            this.twoFactorAttempts = 0;
            this.displays = rawDisplays;
            this.displayCatalog.updatePeer(response.peerInfo);
            this.videoDisplay = rawDisplays.length > 0 ? selected : 0;
            this.sasEnabled = !!response.peerInfo.sasEnabled;
            this.supportedPrivacyImpls = parseSupportedPrivacyImpls(
              response.peerInfo.platformAdditions,
            );
            if (!this.updateEncoding(response.peerInfo.encoding)) return;
            this.challenge = undefined;
            this.clearReuse();
            if (this.kind === 'file') this.clearPassword();
            this.events.authentication?.(true);
            this.transition('connected');
            const binding =
              this.passwordCandidate &&
              this.credentialBinding(this.passwordCandidate.salt);
            if (this.remember && binding && this.passwordCandidate)
              void this.credentials?.save(
                binding,
                this.passwordCandidate.passwordH1,
              );
            this.events.permissions({ ...this.permissions });
            await this.events.message(message);
            if (generation !== this.generation) return;
            // Native 1.2.4+ pauses stream/dir listing until selected_sid is confirmed
            // when multiple Windows sessions (e.g. Console + RDP) are active.
            if (this.kind === 'file') {
              if (winSessions) {
                this.sendConnected({
                  misc: { selectedSid: winSessions.currentSid },
                });
              }
            } else if (this.kind === 'desktop') {
              if (winSessions) {
                this.windowsSessions = winSessions;
                this.events.windowsSessions?.(winSessions);
              } else if (rawDisplays.length === 0) {
                this.armEmptyDisplayGrace(generation);
              } else {
                // Since native 1.2.4, a versioned client explicitly subscribes displays.
                this.send({
                  misc: {
                    captureDisplays: {
                      set: [selected],
                    },
                  },
                });
              }
            }
          } else throw new SessionError('protocol');
        } else if (message.testDelay && !message.testDelay.fromClient) {
          this.testDelayReceived = Math.min(
            this.testDelayReceived + 1,
            Number.MAX_SAFE_INTEGER,
          );
          this.lastProbeAt = performance.now();
          // 原生被控端发送上一次往返探测结果（毫秒），0 表示尚无结果。
          const delay = message.testDelay.lastDelay;
          this.networkDelay =
            typeof delay === 'number' && Number.isInteger(delay) && delay > 0
              ? delay
              : undefined;
          // 原生编码器目标单位为kbit/s；不转换成实际接收码率或字节吞吐。
          const target = message.testDelay.targetBitrate;
          this.targetBitrateKbps =
            typeof target === 'number' &&
            Number.isInteger(target) &&
            target > 0 &&
            target <= 0xffffffff
              ? target
              : undefined;
          this.send({ testDelay: message.testDelay });
          // 仅确认本地Socket接受原样回包，不代表远端已收到。
          this.testDelayReplied = Math.min(
            this.testDelayReplied + 1,
            Number.MAX_SAFE_INTEGER,
          );
        } else if (message.misc?.closeReason) {
          throw new SessionError('denied');
        } else if (message.misc?.permissionInfo) {
          const info = message.misc.permissionInfo;
          const isCamera = this.mode === 'camera';
          if (info.permission === hbb.PermissionInfo.Permission.Keyboard) {
            const nextKeyboard = !isCamera && !!info.enabled;
            const restored = !this.permissions.keyboard && nextKeyboard;
            this.permissions.keyboard = nextKeyboard;
            // Revoked input stays blocked, including releases. Once restored,
            // release only previously sent holds before enabling the UI again.
            if (restored)
              for (const release of this.takeInputReleases())
                this.send(release);
          }
          if (info.permission === hbb.PermissionInfo.Permission.Clipboard)
            this.permissions.clipboard = !isCamera && !!info.enabled;
          if (info.permission === hbb.PermissionInfo.Permission.Audio)
            this.permissions.audio = !!info.enabled;
          if (info.permission === hbb.PermissionInfo.Permission.Recording)
            this.permissions.recording = !!info.enabled;
          if (info.permission === hbb.PermissionInfo.Permission.Restart)
            this.permissions.restart = !isCamera && !!info.enabled;
          if (info.permission === hbb.PermissionInfo.Permission.BlockInput)
            this.permissions.blockInput = !isCamera && !!info.enabled;
          if (info.permission === hbb.PermissionInfo.Permission.PrivacyMode)
            this.permissions.privacyMode = !isCamera && !!info.enabled;
          if (!this.permissions.audio) this.closeVoiceCall();
          if (info.permission === hbb.PermissionInfo.Permission.File) {
            this.permissions.file = !isCamera && !!info.enabled;
            if (!this.permissions.file) {
              ++this.credentialEpoch;
              if (!this.remember) this.clearPassword();
              this.clearReuse();
            }
          }
          this.events.permissions({ ...this.permissions });
        } else if (this.state === 'connected') {
          if (message.peerInfo) {
            const peer = message.peerInfo;
            const peerDisplays = peer.displays || [];
            if (peerDisplays.length === 0) {
              if (this.kind !== 'desktop' || this.mode !== 'desktop')
                throw new SessionError('protocol');
              if (this.permissions.keyboard) {
                for (const release of this.takeInputReleases())
                  if (!this.sendConnected(release)) return;
              }
              this.displays = [];
              this.displayCatalog.updatePeer(peer);
              if (!this.updateEncoding(peer.encoding)) return;
              if (Object.hasOwn(peer, 'sasEnabled'))
                this.sasEnabled = !!peer.sasEnabled;
              if (peer.platformAdditions) {
                this.supportedPrivacyImpls = parseSupportedPrivacyImpls(
                  peer.platformAdditions,
                );
              }
              const winSessions = parseWindowsSessions(peer.windowsSessions);
              if (winSessions) {
                this.clearEmptyDisplayGrace(true);
                this.windowsSessions = winSessions;
                this.events.windowsSessions?.(winSessions);
              } else {
                this.armEmptyDisplayGrace(generation);
              }
              await this.events.message(message);
              continue;
            }
            if (
              peerDisplays.length > DISPLAY_LIMITS.count ||
              !peerDisplays.every(validDisplay) ||
              !Number.isInteger(peer.currentDisplay ?? 0) ||
              (peer.currentDisplay ?? 0) < 0 ||
              (peer.currentDisplay ?? 0) >= peerDisplays.length
            )
              throw new SessionError('protocol');
            const hadDisplays = this.displays.length > 0;
            const wasTransitioning = this.displayTransitioning;
            this.clearEmptyDisplayGrace(true);
            this.displays = peerDisplays;
            this.displayCatalog.updatePeer(peer);
            this.videoDisplay =
              hadDisplays && peerDisplays[this.videoDisplay]
                ? this.videoDisplay
                : (peer.currentDisplay ?? 0);
            if (!this.updateEncoding(peer.encoding)) return;
            if (Object.hasOwn(peer, 'sasEnabled'))
              this.sasEnabled = !!peer.sasEnabled;
            if (peer.platformAdditions) {
              this.supportedPrivacyImpls = parseSupportedPrivacyImpls(
                peer.platformAdditions,
              );
            }
            const winSessions = parseWindowsSessions(peer.windowsSessions);
            if (winSessions) {
              this.windowsSessions = winSessions;
              this.events.windowsSessions?.(winSessions);
            }
            if (
              wasTransitioning &&
              this.kind === 'desktop' &&
              !this.sendConnected({
                misc: {
                  captureDisplays: {
                    set: [this.videoDisplay],
                  },
                },
              })
            ) {
              return;
            }
          }
          if (
            message.misc?.supportedEncoding &&
            !this.updateEncoding(message.misc.supportedEncoding)
          )
            return;
          if (message.misc?.switchDisplay) {
            const index = message.misc.switchDisplay.display ?? -1;
            if (
              !validDisplay(message.misc.switchDisplay) ||
              !Number.isInteger(message.misc.switchDisplay.display) ||
              index < 0 ||
              index >= DISPLAY_LIMITS.count
            )
              throw new SessionError('protocol');
            if (
              this.displays.length === 0 &&
              (this.displayTransitioning || !!this.windowsSessions)
            )
              continue;
            if (index >= this.displays.length)
              throw new SessionError('protocol');
          }
          if (
            (message.peerInfo || message.misc?.switchDisplay) &&
            this.permissions.keyboard
          )
            for (const release of this.takeInputReleases())
              if (!this.sendConnected(release)) return;
          if (message.misc?.switchDisplay) {
            this.displayCatalog.updateSwitch(message.misc.switchDisplay);
            const index = message.misc.switchDisplay.display ?? -1;
            this.displays[index] = {
              ...this.displays[index],
              ...message.misc.switchDisplay,
            };
          }
          if (
            (message.clipboard || message.multiClipboards) &&
            (!this.clipboardEnabled || !this.permissions.clipboard)
          )
            continue;
          if (message.voiceCallResponse) {
            if (
              Number(message.voiceCallResponse.reqTimestamp) !==
                this.callTimestamp ||
              !this.callTimestamp ||
              this.voiceActive
            )
              continue;
            this.voiceActive =
              !!message.voiceCallResponse.accepted && this.permissions.audio;
            if (!this.voiceActive) this.callTimestamp = 0;
          }
          if (message.voiceCallRequest && !message.voiceCallRequest.isConnect) {
            this.callTimestamp = 0;
            this.voiceActive = false;
          }
          const backNotification = message.misc?.backNotification;
          if (
            backNotification &&
            backNotification.privacyModeState !== undefined &&
            backNotification.privacyModeState !== null &&
            (backNotification.union === undefined ||
              backNotification.union === 'privacyModeState')
          ) {
            const privacyState = backNotification.privacyModeState;
            if (
              privacyState ===
              hbb.BackNotification.PrivacyModeState.PrvOnSucceeded
            ) {
              const confirmedKey = backNotification.implKey?.trim();
              if (confirmedKey) this.activePrivacyImplKey = confirmedKey;
            } else if (
              privacyState ===
                hbb.BackNotification.PrivacyModeState.PrvOffSucceeded ||
              privacyState ===
                hbb.BackNotification.PrivacyModeState.PrvOffByPeer ||
              privacyState ===
                hbb.BackNotification.PrivacyModeState.PrvOffUnknown ||
              privacyState ===
                hbb.BackNotification.PrivacyModeState.PrvNotSupported
            ) {
              this.activePrivacyImplKey = '';
            }
          }
          await this.events.message(message);
          if (
            generation === this.generation &&
            this.state === 'connected' &&
            message.videoFrame?.display === this.videoDisplay
          ) {
            for (const frame of videoBatch(message.videoFrame)?.batch.frames ||
              []) {
              const bytes = frame.data?.byteLength ?? 0;
              if (Number.isSafeInteger(this.videoBytes + bytes))
                this.videoBytes += bytes;
              if (bytes && this.received < Number.MAX_SAFE_INTEGER)
                ++this.received;
            }
          }
        }
      }
    } catch (error) {
      if (generation !== this.generation) return;

      this.fail(error instanceof SessionError ? error.code : 'protocol');
    }
  }

  // 返回独立副本，文件会话取得所有权；桌面成功只是允许尝试新挑战。
  authenticationForFiles(): FileAuthentication | undefined {
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      !this.permissions.file ||
      !this.profile ||
      !this.sessionId ||
      !this.passwordCandidate
    )
      return;
    return {
      profile: { ...this.profile },
      targetId: this.targetId,
      sessionId: this.sessionId,
      salt: this.passwordCandidate.salt,
      passwordH1: this.passwordCandidate.passwordH1.slice(),
    };
  }
  private clearPassword() {
    this.passwordCandidate?.passwordH1.fill(0);
    this.passwordCandidate = undefined;
  }
  private clearReuse() {
    this.reuse?.passwordH1.fill(0);
    this.reuse = undefined;
  }
  private credentialBinding(salt: string): CredentialBinding | undefined {
    if (!this.profile || !this.peerKey) return undefined;
    return {
      profile: this.profile,
      targetId: this.targetId,
      peerKey: this.peerKey,
      salt,
    };
  }
  forgetPassword() {
    this.remember = false;
    ++this.credentialEpoch;
    void this.credentials?.forget();
  }
  async submitPassword(password: string, remember = false) {
    if (
      !this.challenge ||
      !['authenticating', 'awaitingApproval'].includes(this.state)
    )
      return;
    this.remember = !!password && remember;
    return this.submitAuthentication(password, false);
  }
  async submitTwoFactor(code: string) {
    if (this.state !== 'twoFactor') return;
    const value = code.trim();
    // 验证码只保留在当前加密会话，不写入日志、状态或持久化存储。
    if (!value || value.length > 64) return;
    try {
      this.send({ auth_2fa: { code: value } });
      this.armAuthenticationTimeout();
    } catch (error) {
      this.fail(error instanceof SessionError ? error.code : 'protocol');
    }
  }
  private async submitAuthentication(
    password: string | undefined,
    automatic: boolean,
  ) {
    if (
      !this.challenge ||
      ![
        'authenticating',
        'awaitingApproval',
        'checkingCredentials',
        'automaticAuthenticating',
      ].includes(this.state)
    )
      return;
    if ((password?.length || 0) > 4096 || ++this.attempts > 5) {
      this.fail('denied');
      return;
    }
    const generation = this.generation;
    const request = ++this.authenticationRequest;
    const hash = this.challenge;
    const credentialEpoch = this.credentialEpoch;
    this.clearPassword();
    const remembered =
      automatic && this.kind === 'desktop' && this.rememberedUsed;
    this.transition(remembered ? 'automaticAuthenticating' : 'authenticating');
    let first: Uint8Array | undefined;
    let response: Uint8Array | undefined;
    try {
      first = automatic
        ? this.reuse?.passwordH1.slice()
        : password
          ? await derivePasswordHash(password, hash.salt)
          : undefined;
      response = first
        ? await challengeFromHash(first, hash.challenge)
        : new Uint8Array();
      if (
        generation !== this.generation ||
        request !== this.authenticationRequest ||
        hash !== this.challenge ||
        this.state === 'connected'
      )
        return;
      this.send({
        loginRequest: {
          username: this.targetId,
          password: response,
          myId: 'console-web',
          myName: 'Console Web Client',
          myPlatform: 'Web',
          sessionId: this.sessionId,
          version: '1.4.9',
          videoAckRequired:
            this.kind === 'desktop' && this.videoFlow === 'decoded-ack',
          fileTransfer:
            this.kind === 'file' ? { dir: '', showHidden: false } : undefined,
          viewCamera: this.mode === 'camera' ? {} : undefined,
          option:
            this.kind === 'file'
              ? undefined
              : this.mode === 'camera'
                ? {
                    // RustDesk 1.4.9+/1.5.x scoped_view_camera_option rejects desktop-only BoolOptions
                    // (disableClipboard, enableFileTransfer, showRemoteCursor) in VIEW_CAMERA sessions.
                    disableAudio: hbb.OptionMessage.BoolOption.Yes,
                    imageQuality: hbb.ImageQuality.Balanced,
                    customFps: 30,
                    supportedDecoding: decodingOptions(
                      this.capabilities,
                      this.codecPreference,
                      this.trueColor,
                    ),
                  }
                : {
                    disableAudio: hbb.OptionMessage.BoolOption.Yes,
                    disableClipboard: this.clipboardEnabled
                      ? hbb.OptionMessage.BoolOption.No
                      : hbb.OptionMessage.BoolOption.Yes,
                    enableFileTransfer: hbb.OptionMessage.BoolOption.No,
                    imageQuality: hbb.ImageQuality.Balanced,
                    showRemoteCursor: hbb.OptionMessage.BoolOption.Yes,
                    customFps: 30,
                    supportedDecoding: decodingOptions(
                      this.capabilities,
                      this.codecPreference,
                      this.trueColor,
                    ),
                  },
        },
      });
      if (
        first &&
        this.kind === 'desktop' &&
        (this.permissions.file || this.remember) &&
        (credentialEpoch === this.credentialEpoch || this.remember)
      ) {
        this.passwordCandidate = { salt: hash.salt, passwordH1: first };
        first = undefined;
      }
      this.clearReuse();
      this.transition(
        remembered ? 'automaticAuthenticating' : 'awaitingApproval',
      );
      this.armAuthenticationTimeout();
    } catch (error) {
      if (
        generation === this.generation &&
        request === this.authenticationRequest
      )
        this.fail(error instanceof SessionError ? error.code : 'protocol');
    } finally {
      first?.fill(0);
      response?.fill(0);
    }
  }

  private armAuthenticationTimeout() {
    const generation = this.generation;
    clearTimeout(this.authTimer);
    this.authTimer = setTimeout(() => {
      if (generation === this.generation) this.fail('timeout');
    }, 120000);
  }

  sendInput(input: { keyEvent?: hbb.IKeyEvent; mouseEvent?: hbb.IMouseEvent }) {
    if (
      this.kind !== 'desktop' ||
      this.mode === 'camera' ||
      this.state !== 'connected' ||
      !this.permissions.keyboard ||
      this.readOnly ||
      (input.keyEvent?.controlKey === hbb.ControlKey.CtrlAltDel &&
        !this.sasEnabled)
    )
      return false;
    const key = input.keyEvent;
    const functionKey =
      key?.controlKey === hbb.ControlKey.CtrlAltDel ||
      key?.controlKey === hbb.ControlKey.LockScreen;
    const keyId =
      key && !key.press && !functionKey
        ? key.controlKey != null
          ? `control:${key.mode ?? hbb.KeyboardMode.Legacy}:${key.controlKey}`
          : key.chr != null
            ? `chr:${key.mode ?? hbb.KeyboardMode.Legacy}:${key.chr}`
            : undefined
        : undefined;
    if (
      keyId &&
      key?.down &&
      !this.heldKeys.has(keyId) &&
      this.heldKeys.size >= MAX_HELD_KEYS
    ) {
      this.fail('protocol');
      return false;
    }
    if (!this.sendConnected(input)) return false;
    if (keyId && key) {
      if (key.down)
        this.heldKeys.set(keyId, {
          controlKey: key.controlKey,
          chr: key.chr,
          mode: key.mode,
          down: false,
        });
      else this.heldKeys.delete(keyId);
    }
    const mask = input.mouseEvent?.mask ?? 0;
    const button = mask >>> 3;
    if ([1, 2, 4].includes(button)) {
      if ((mask & 7) === 1) this.heldButtons.add(button);
      if ((mask & 7) === 2) this.heldButtons.delete(button);
    }
    return true;
  }

  private takeInputReleases(): hbb.IMessage[] {
    const releases: hbb.IMessage[] = Array.from(
      this.heldKeys.values(),
      (keyEvent) => ({ keyEvent }),
    );
    for (const button of this.heldButtons)
      releases.push({ mouseEvent: { mask: 2 | (button << 3) } });
    this.heldKeys.clear();
    this.heldButtons.clear();
    return releases;
  }

  sendClipboard(clipboard: hbb.IClipboard) {
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      !this.permissions.clipboard ||
      !this.clipboardEnabled
    )
      return false;
    return this.sendConnected({ clipboard });
  }

  sendImage(value: Uint8Array | hbb.IClipboard) {
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      !this.permissions.clipboard ||
      !this.clipboardEnabled
    )
      return false;
    const clipboard =
      value instanceof Uint8Array
        ? { format: hbb.ClipboardFormat.ImagePng, content: value }
        : value;
    // 拒绝本次大图，不进入会关闭会话的 transport 硬限路径。
    try {
      if (!imagePacketFits(clipboard)) return false;
      if (clipboard.format === hbb.ClipboardFormat.ImageRgba)
        imagePixels(clipboard);
      else if (clipboard.format !== hbb.ClipboardFormat.ImagePng) return false;
    } catch {
      return false;
    }
    return this.sendConnected({
      multiClipboards: {
        clipboards: [clipboard],
      },
    });
  }

  async flushClipboard() {
    const transport = this.transport;
    if (
      !transport ||
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      !this.permissions.clipboard ||
      !this.clipboardEnabled
    )
      throw new SessionError('denied');
    // 等待本地发送队列清空，不将其当作远端系统写入确认。
    await transport.drain(0);
    if (
      transport !== this.transport ||
      this.state !== 'connected' ||
      !this.permissions.clipboard ||
      !this.clipboardEnabled
    )
      throw new SessionError('cancelled');
  }

  selectWindowsSession(sid: number): { sent: boolean; switching: boolean } {
    if (
      this.state !== 'connected' ||
      !this.windowsSessions ||
      !Number.isInteger(sid) ||
      !this.windowsSessions.sessions.some((item) => item.sid === sid)
    )
      return { sent: false, switching: false };
    const switching = sid !== this.windowsSessions.currentSid;
    if (!this.sendConnected({ misc: { selectedSid: sid } })) {
      return { sent: false, switching: false };
    }
    this.windowsSessions = undefined;
    this.events.windowsSessions?.(undefined);
    if (!switching && this.kind === 'desktop') {
      if (this.displays.length > 0) {
        this.sendConnected({
          misc: { captureDisplays: { set: [this.videoDisplay] } },
        });
        this.refreshVideo();
      } else if (this.mode === 'desktop') {
        this.armEmptyDisplayGrace(this.generation);
      }
    }
    return { sent: true, switching };
  }

  selectDisplay(index: number) {
    if (
      this.state !== 'connected' ||
      !Number.isInteger(index) ||
      !this.displays[index]
    )
      return false;
    if (this.permissions.keyboard) {
      for (const release of this.takeInputReleases())
        if (!this.sendConnected(release)) return false;
    }
    this.videoDisplay = index;
    return (
      this.sendConnected({ misc: { switchDisplay: { display: index } } }) &&
      this.sendConnected({ misc: { captureDisplays: { set: [index] } } })
    );
  }

  qualityMetrics() {
    const probeAge =
      this.lastProbeAt === undefined
        ? undefined
        : performance.now() - this.lastProbeAt;
    return {
      received: this.received,
      videoBytes: this.videoBytes,
      delay: this.networkDelay,
      targetBitrateKbps: this.targetBitrateKbps,
      testDelayReceived: this.testDelayReceived,
      testDelayReplied: this.testDelayReplied,
      lastProbeAgeMs:
        probeAge === undefined
          ? undefined
          : Number.isFinite(probeAge)
            ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, probeAge))
            : 0,
      transport: this.transport?.metrics(),
    };
  }
  resetVideoCounters() {
    this.received = 0;
    this.videoBytes = 0;
  }

  changeResolution(display: number, width: number, height: number) {
    const options = this.displayCatalog.get(display);
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      !this.permissions.keyboard ||
      this.readOnly ||
      !Number.isInteger(display) ||
      display !== this.videoDisplay ||
      !options.supported ||
      !validFrameSize(width, height) ||
      !options.resolutions.some(
        (value) => value.width === width && value.height === height,
      )
    )
      return false;
    for (const release of this.takeInputReleases())
      if (!this.sendConnected(release)) return false;
    return this.sendConnected({
      misc: {
        changeDisplayResolution: { display, resolution: { width, height } },
      },
    });
  }

  configureVideo(capabilities: VideoCapabilities) {
    this.capabilities = { ...capabilities };
  }
  private acceptsCodec(prefer: CodecPreference) {
    return (
      prefer === 'auto' ||
      (this.capabilities[prefer] &&
        (prefer === 'vp9' || !this.encoding || !!this.encoding[prefer]))
    );
  }
  private updateEncoding(encoding?: hbb.ISupportedEncoding | null) {
    if (!encoding) return true;
    this.encoding = {
      ...encoding,
      i444: encoding.i444 ? { ...encoding.i444 } : undefined,
    };
    let changed = false;
    if (!this.acceptsCodec(this.codecPreference)) {
      this.codecPreference = 'auto';
      changed = true;
    }
    if (
      this.trueColor &&
      !supportsTrueColor(this.capabilities, this.codecPreference, this.encoding)
    ) {
      this.trueColor = false;
      changed = true;
    }
    return (
      !changed ||
      this.sendConnected({
        misc: {
          option: {
            supportedDecoding: decodingOptions(
              this.capabilities,
              this.codecPreference,
              this.trueColor,
            ),
          },
        },
      })
    );
  }
  setCodec(prefer: CodecPreference, trueColor: boolean) {
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      !['auto', 'vp9', 'vp8', 'av1'].includes(prefer) ||
      typeof trueColor !== 'boolean' ||
      !this.acceptsCodec(prefer) ||
      (trueColor &&
        !supportsTrueColor(this.capabilities, prefer, this.encoding))
    )
      return false;
    this.codecPreference = prefer;
    this.trueColor = trueColor;
    return this.sendConnected({
      misc: {
        option: {
          supportedDecoding: decodingOptions(
            this.capabilities,
            prefer,
            trueColor,
          ),
        },
      },
    });
  }
  sendChat(text: string) {
    const now = performance.now();
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      !validChat(text) ||
      now - this.chatSent < CHAT_LIMITS.intervalMs
    )
      return false;
    if (!this.sendConnected({ misc: { chatMessage: { text } } })) return false;
    this.chatSent = now;
    return true;
  }
  startVoiceCall(timestamp: number) {
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      !this.permissions.audio ||
      this.callTimestamp ||
      !Number.isSafeInteger(timestamp) ||
      timestamp <= 0
    )
      return false;
    this.callTimestamp = timestamp;
    return this.sendConnected({
      voiceCallRequest: { reqTimestamp: timestamp, isConnect: true },
    });
  }
  closeVoiceCall() {
    const active = !!this.callTimestamp;
    this.callTimestamp = 0;
    this.voiceActive = false;
    if (active && this.state === 'connected')
      this.sendConnected({ voiceCallRequest: { isConnect: false } });
  }
  sendVoiceFormat(timestamp: number) {
    return (
      this.voiceActive &&
      timestamp === this.callTimestamp &&
      this.permissions.audio &&
      this.state === 'connected' &&
      this.sendConnected({
        misc: { audioFormat: { sampleRate: 48000, channels: 1 } },
      })
    );
  }
  async sendVoiceAudio(timestamp: number, bytes: Uint8Array) {
    const transport = this.transport;
    if (
      !transport ||
      !this.voiceActive ||
      timestamp !== this.callTimestamp ||
      !this.permissions.audio ||
      bytes.length > 65536
    )
      return false;
    await transport.drain();
    return (
      transport === this.transport &&
      this.state === 'connected' &&
      this.voiceActive &&
      timestamp === this.callTimestamp &&
      this.permissions.audio &&
      this.sendConnected({ audioFrame: { data: bytes } })
    );
  }
  setRecording(enabled: boolean) {
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      (enabled && !this.permissions.recording)
    )
      return false;
    return this.sendConnected({ misc: { clientRecordStatus: enabled } });
  }

  setClipboardEnabled(enabled: boolean) {
    if (
      this.kind !== 'desktop' ||
      this.mode === 'camera' ||
      typeof enabled !== 'boolean'
    )
      return false;
    this.clipboardEnabled = enabled;
    if (this.state !== 'connected') return true;
    return this.sendConnected({
      misc: {
        option: {
          disableClipboard: enabled
            ? hbb.OptionMessage.BoolOption.No
            : hbb.OptionMessage.BoolOption.Yes,
        },
      },
    });
  }

  setAudio(enabled: boolean) {
    if (this.state !== 'connected') return false;
    return this.sendConnected({
      misc: {
        option: {
          disableAudio:
            enabled && this.permissions.audio
              ? hbb.OptionMessage.BoolOption.No
              : hbb.OptionMessage.BoolOption.Yes,
        },
      },
    });
  }

  setReadOnly(enabled: boolean) {
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      typeof enabled !== 'boolean'
    )
      return false;
    if (enabled && !this.readOnly && this.permissions.keyboard) {
      for (const release of this.takeInputReleases())
        if (!this.sendConnected(release)) return false;
    }
    this.readOnly = enabled;
    return true;
  }

  setPrivacyMode(enabled: boolean, implKey?: string) {
    if (
      this.kind !== 'desktop' ||
      this.mode === 'camera' ||
      this.state !== 'connected' ||
      typeof enabled !== 'boolean' ||
      (implKey !== undefined && typeof implKey !== 'string') ||
      (enabled && (this.readOnly || this.permissions.privacyMode === false))
    )
      return false;
    const requestedImpl = implKey?.trim() ?? '';
    if (requestedImpl.length > MAX_PRIVACY_IMPL_KEY) return false;
    if (
      enabled &&
      requestedImpl &&
      this.supportedPrivacyImpls.length > 0 &&
      !this.supportedPrivacyImpls.includes(requestedImpl)
    )
      return false;
    const resolvedImpl = enabled
      ? requestedImpl || this.supportedPrivacyImpls[0] || ''
      : requestedImpl ||
        this.activePrivacyImplKey ||
        this.supportedPrivacyImpls[0] ||
        '';
    return this.sendConnected({
      misc: {
        togglePrivacyMode: {
          on: enabled,
          implKey: resolvedImpl,
        },
      },
    });
  }

  setBlockInput(enabled: boolean) {
    if (
      this.kind !== 'desktop' ||
      this.mode === 'camera' ||
      this.state !== 'connected' ||
      typeof enabled !== 'boolean' ||
      (enabled &&
        (this.readOnly ||
          !this.permissions.keyboard ||
          this.permissions.blockInput === false))
    )
      return false;
    return this.sendConnected({
      misc: {
        option: {
          blockInput: enabled
            ? hbb.OptionMessage.BoolOption.Yes
            : hbb.OptionMessage.BoolOption.No,
        },
      },
    });
  }

  setLockAfterSessionEnd(enabled: boolean) {
    if (
      this.kind !== 'desktop' ||
      this.mode === 'camera' ||
      this.state !== 'connected' ||
      typeof enabled !== 'boolean' ||
      (enabled && (this.readOnly || !this.permissions.keyboard))
    )
      return false;
    return this.sendConnected({
      misc: {
        option: {
          lockAfterSessionEnd: enabled
            ? hbb.OptionMessage.BoolOption.Yes
            : hbb.OptionMessage.BoolOption.No,
        },
      },
    });
  }

  restartRemoteDevice() {
    if (
      this.kind !== 'desktop' ||
      this.mode === 'camera' ||
      this.state !== 'connected' ||
      this.readOnly ||
      this.permissions.restart === false
    )
      return false;
    return this.sendConnected({ misc: { restartRemoteDevice: true } });
  }

  setViewOptions(options: ViewOptions) {
    if (
      this.kind !== 'desktop' ||
      this.state !== 'connected' ||
      !options ||
      !['low', 'balanced', 'best', 'custom'].includes(options.quality) ||
      (options.quality === 'custom' &&
        (!Number.isInteger(options.customQuality) ||
          (options.customQuality ?? 0) < 10 ||
          (options.customQuality ?? 0) > 100)) ||
      !Number.isInteger(options.fps) ||
      options.fps < 5 ||
      options.fps > 120 ||
      typeof options.remoteCursor !== 'boolean'
    )
      return false;
    const quality = {
      low: hbb.ImageQuality.Low,
      balanced: hbb.ImageQuality.Balanced,
      best: hbb.ImageQuality.Best,
    };
    return this.sendConnected({
      misc: {
        option: {
          imageQuality:
            options.quality === 'custom'
              ? hbb.ImageQuality.NotSet
              : quality[options.quality],
          ...(options.quality === 'custom'
            ? { customImageQuality: (options.customQuality ?? 50) << 8 }
            : {}),
          customFps: options.fps,
          ...(this.mode === 'camera'
            ? {}
            : {
                showRemoteCursor: options.remoteCursor
                  ? hbb.OptionMessage.BoolOption.Yes
                  : hbb.OptionMessage.BoolOption.No,
              }),
        },
      },
    });
  }

  async sendFile(
    message: { fileAction?: hbb.IFileAction; fileResponse?: hbb.IFileResponse },
    current = () => true,
  ) {
    if (
      this.kind !== 'file' ||
      this.state !== 'connected' ||
      !this.permissions.file
    )
      throw new SessionError('denied');
    const transport = this.transport;
    if (!transport) throw new SessionError('cancelled');
    await transport.drain();
    if (transport !== this.transport || !this.permissions.file || !current())
      throw new SessionError('cancelled');
    this.send(message);
  }

  acknowledgeVideo() {
    // false模式由原生发送任务通知fetched，不再发送无序号的额外确认。
    if (
      this.kind === 'desktop' &&
      this.videoFlow === 'decoded-ack' &&
      this.state === 'connected'
    )
      this.sendConnected({ misc: { videoReceived: true } });
  }
  refreshVideo() {
    if (this.state === 'connected')
      this.sendConnected({ misc: { refreshVideo: true } });
  }

  private sendConnected(message: hbb.IMessage) {
    try {
      this.send(message);
      return true;
    } catch (error) {
      this.fail(error instanceof SessionError ? error.code : 'transport');
      return false;
    }
  }

  private send(message: hbb.IMessage) {
    if (!this.transport) throw new SessionError('cancelled');
    this.transport.send(hbb.Message.encode(message).finish());
  }

  private fail(code: SessionErrorCode) {
    this.dispose();
    this.transition('failed');
    this.events.error(code);
  }

  dispose() {
    ++this.generation;
    ++this.authenticationRequest;
    ++this.credentialEpoch;
    this.credentials?.cancel();
    this.remember = false;
    this.rememberedAttempted = false;
    this.rememberedUsed = false;
    this.peerKey = '';
    clearTimeout(this.authTimer);
    clearTimeout(this.emptyDisplayTimer);
    this.emptyDisplayTimer = undefined;
    this.displayTransitioning = false;
    this.windowsSessions = undefined;
    const releases = this.takeInputReleases();
    if (this.state === 'connected' && this.permissions.keyboard) {
      try {
        for (const release of releases) this.send(release);
      } catch {
        // Transport failure cannot prevent closing or replay input elsewhere.
      }
    }
    this.transport?.close();
    this.transport = undefined;
    this.offerer?.close();
    this.offerer = undefined;
    this.challenge = undefined;
    this.clearPassword();
    this.clearReuse();
    this.profile = undefined;
    this.sessionId = undefined;
    this.mode = 'desktop';
    this.readOnly = false;
    this.sasEnabled = false;
    this.supportedPrivacyImpls = [];
    this.activePrivacyImplKey = '';
    this.targetId = '';
    this.displays = [];
    this.displayCatalog = new DisplayCatalog();
    this.resetVideoCounters();
    this.networkDelay = undefined;
    this.targetBitrateKbps = undefined;
    this.testDelayReceived = 0;
    this.testDelayReplied = 0;
    this.lastProbeAt = undefined;
    this.videoDisplay = 0;
    this.callTimestamp = 0;
    this.voiceActive = false;
    this.chatSent = -Infinity;
    this.codecPreference = 'auto';
    this.encoding = undefined;
    this.trueColor = false;
    this.state = 'closed';
    this.events.security(undefined);
  }

  disconnect() {
    this.dispose();
    this.transition('closed');
  }
}
