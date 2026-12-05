import type { WebRtcFallbackReason } from '@/features/web-client/core/session';
import type { WebRtcRouteInfo } from '@/features/web-client/worker/webrtc-bridge';

export const WEBRTC_PREFERENCE_STORAGE_KEY = 'rustdesk.webClient.preferWebRtc';

export type TransportText = (key: string, fallback: string) => string;

export type TransportTone = 'webrtc' | 'relay';

export interface TransportHudBadge {
  tone: TransportTone;
  label: string;
  title: string;
}

export function readPreferWebRtc(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    return window.localStorage.getItem(WEBRTC_PREFERENCE_STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function writePreferWebRtc(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      WEBRTC_PREFERENCE_STORAGE_KEY,
      enabled ? '1' : '0',
    );
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

export function formatWebRtcRoute(
  route: WebRtcRouteInfo | undefined,
  text: TransportText,
): string {
  const modeLabel =
    route?.candidateType === 'host'
      ? text('webrtcRouteHost', 'LAN')
      : route?.candidateType === 'relay'
        ? text('webrtcRouteTurn', 'TURN')
        : route?.candidateType === 'srflx' || route?.candidateType === 'prflx'
          ? text('webrtcRouteNat', 'NAT')
          : '';
  const proto = route?.protocol ? route.protocol.toUpperCase() : '';
  return [modeLabel, proto].filter(Boolean).join(' ');
}

export function formatTransportFallback(
  reason: WebRtcFallbackReason | undefined,
  text: TransportText,
): string | undefined {
  if (!reason || reason === 'disabled') return undefined;
  switch (reason) {
    case 'peer_no_answer':
      return text(
        'webrtcFallback.peer_no_answer',
        'Fallback to relay: peer or hbbs returned no WebRTC answer (requires client 1.5.0+ with WebRTC enabled and WebRTC-capable hbbs)',
      );
    case 'timeout':
      return text(
        'webrtcFallback.timeout',
        'Fallback to relay: P2P hole-punch timed out after 2.5s',
      );
    case 'ice_failed':
      return text(
        'webrtcFallback.ice_failed',
        'Fallback to relay: ICE/NAT traversal failed (UDP blocked or symmetric NAT; configure TURN if needed)',
      );
    case 'answer_invalid':
      return text(
        'webrtcFallback.answer_invalid',
        'Fallback to relay: invalid remote WebRTC answer SDP',
      );
    case 'no_remote_ice':
      return text(
        'webrtcFallback.no_remote_ice',
        'Fallback to relay: received peer WebRTC answer but 0 remote ICE candidates (hbbs did not forward trickle ICE; upgrade or patch hbbs)',
      );
    case 'offer_failed':
      return text(
        'webrtcFallback.offer_failed',
        'Fallback to relay: browser failed to create WebRTC offer (check browser or ICE config)',
      );
  }
}

export function resolveTransportTone(
  transport: 'webrtc' | 'relay' | undefined,
): TransportTone | undefined {
  if (transport === 'webrtc') return 'webrtc';
  if (transport === 'relay') return 'relay';
  return undefined;
}

export function formatTransportDetail(
  transport: 'webrtc' | 'relay' | undefined,
  route: WebRtcRouteInfo | undefined,
  text: TransportText,
): string {
  if (transport === 'webrtc') {
    const base = text('webrtcConnection', 'P2P');
    const suffix = formatWebRtcRoute(route, text);
    return suffix ? `${base} · ${suffix}` : base;
  }
  if (transport === 'relay') {
    return text('relayConnection', 'Encrypted relay');
  }
  return '—';
}

export function formatTransportHudBadge(
  transport: 'webrtc' | 'relay' | undefined,
  route: WebRtcRouteInfo | undefined,
  text: TransportText,
): TransportHudBadge | undefined {
  const tone = resolveTransportTone(transport);
  if (!tone) return undefined;
  const clickHint = text(
    'hudTransportClickQuality',
    'Click to view quality monitor',
  );
  if (tone === 'webrtc') {
    const detail = formatTransportDetail('webrtc', route, text);
    return {
      tone,
      label: text('hudTransportP2p', 'P2P'),
      title: `${detail} — ${clickHint}`,
    };
  }
  return {
    tone,
    label: text('hudTransportRelay', 'Relay'),
    title: `${text('relayConnection', 'Encrypted relay')} — ${clickHint}`,
  };
}
