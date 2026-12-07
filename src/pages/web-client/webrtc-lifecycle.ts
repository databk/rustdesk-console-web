import {
  getWebClientSessionStatus,
  markWebClientWebRtcOpen,
  webClientHttpStatus,
} from '@/services/rustdesk-console/webClient';

export const WEBRTC_STATUS_POLL_MS = 15_000;
export const WEBRTC_MAX_CONSECUTIVE_POLL_FAILURES = 3;

export type WebRtcAckErrorCode =
  | 'sessionExpired'
  | 'authorization'
  | 'transport';

export interface WebRtcTakeoverOptions {
  guid: string;
  req?: number;
  ownerGen: number;
  isCurrent: () => boolean;
  onConfirmed: () => void;
  onAck: (
    req: number,
    ownerGen: number,
    ok: boolean,
    code?: WebRtcAckErrorCode,
  ) => void;
  onRevoked: (code: WebRtcAckErrorCode) => void;
}

export interface WebRtcLifecycleDeps {
  markOpen?: typeof markWebClientWebRtcOpen;
  checkStatus?: typeof getWebClientSessionStatus;
  pollIntervalMs?: number;
  maxConsecutiveFailures?: number;
}

/**
 * Coordinates the post-signaling WebRTC P2P takeover handshake and cooperative
 * 15-second Console revocation polling for a single active desktop session.
 *
 * Centralizes AbortControllers, stale-generation / stale-GUID guards, and
 * consecutive transient failure counting so disconnects and reconnects cleanly
 * cancel all in-flight timers and HTTP requests.
 */
export class WebRtcSessionLifecycle {
  private openAbort?: AbortController;
  private statusTimer?: ReturnType<typeof setInterval>;
  private statusAbort?: AbortController;
  private readonly markOpen: typeof markWebClientWebRtcOpen;
  private readonly checkStatus: typeof getWebClientSessionStatus;
  private readonly pollIntervalMs: number;
  private readonly maxConsecutiveFailures: number;

  constructor(deps: WebRtcLifecycleDeps = {}) {
    this.markOpen = deps.markOpen ?? markWebClientWebRtcOpen;
    this.checkStatus = deps.checkStatus ?? getWebClientSessionStatus;
    this.pollIntervalMs = deps.pollIntervalMs ?? WEBRTC_STATUS_POLL_MS;
    this.maxConsecutiveFailures =
      deps.maxConsecutiveFailures ?? WEBRTC_MAX_CONSECUTIVE_POLL_FAILURES;
  }

  stop() {
    if (this.statusTimer) {
      clearInterval(this.statusTimer);
      this.statusTimer = undefined;
    }
    this.openAbort?.abort();
    this.openAbort = undefined;
    this.statusAbort?.abort();
    this.statusAbort = undefined;
  }

  startTakeover(options: WebRtcTakeoverOptions) {
    this.stop();
    const { guid, req, ownerGen, isCurrent, onConfirmed, onAck, onRevoked } =
      options;
    const openController = new AbortController();
    this.openAbort = openController;

    void this.markOpen(guid, { signal: openController.signal })
      .then(() => {
        if (openController.signal.aborted || !isCurrent()) return;
        onConfirmed();
        if (req !== undefined) {
          onAck(req, ownerGen, true);
        }
        this.startStatusPoll(guid, isCurrent, onRevoked);
      })
      .catch((err: unknown) => {
        if (openController.signal.aborted || !isCurrent()) return;
        const status = webClientHttpStatus(err);
        if (req !== undefined) {
          onAck(
            req,
            ownerGen,
            false,
            status === 401
              ? 'sessionExpired'
              : status === 403
                ? 'authorization'
                : 'transport',
          );
        }
      });
  }

  private startStatusPoll(
    guid: string,
    isCurrent: () => boolean,
    onRevoked: (code: WebRtcAckErrorCode) => void,
  ) {
    if (this.statusTimer) {
      clearInterval(this.statusTimer);
      this.statusTimer = undefined;
    }
    // Cooperative client-side revocation sync: standard browsers disconnect on
    // 401/403/404, non-active replies, or sustained transient poll failures.
    let consecutiveFailures = 0;
    this.statusTimer = setInterval(() => {
      if (!isCurrent()) {
        this.stop();
        return;
      }
      this.statusAbort?.abort();
      const controller = new AbortController();
      this.statusAbort = controller;
      void this.checkStatus(guid, { signal: controller.signal })
        .then((res) => {
          if (controller.signal.aborted || !isCurrent()) return;
          if (res?.active === true) {
            consecutiveFailures = 0;
            return;
          }
          this.stop();
          onRevoked('authorization');
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted || !isCurrent()) return;
          const status = webClientHttpStatus(err);
          if (status === 401 || status === 403 || status === 404) {
            this.stop();
            onRevoked(status === 401 ? 'sessionExpired' : 'authorization');
            return;
          }
          consecutiveFailures += 1;
          if (consecutiveFailures >= this.maxConsecutiveFailures) {
            this.stop();
            onRevoked('transport');
          }
        });
    }, this.pollIntervalMs);
  }
}
