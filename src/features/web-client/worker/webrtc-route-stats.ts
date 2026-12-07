export interface WebRtcRouteInfo {
  candidateType?: 'host' | 'srflx' | 'prflx' | 'relay';
  localCandidateType?: 'host' | 'srflx' | 'prflx' | 'relay';
  remoteCandidateType?: 'host' | 'srflx' | 'prflx' | 'relay';
  protocol?: 'udp' | 'tcp';
  remoteAddress?: string;
  iceServerUrl?: string;
  /** Whether the selected candidate pair actually relied on an external STUN or TURN server. */
  iceServerUsage?: 'none' | 'stun' | 'turn';
}

function asNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function isPrivateOrOverlayAddress(address?: string): boolean {
  if (!address) return false;
  const lower = address
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '');
  if (!lower) return false;
  if (lower.endsWith('.local')) return true;
  if (lower.includes(':')) {
    if (
      lower === '::1' ||
      /^fe[89ab][0-9a-f]:/.test(lower) ||
      /^f[cd][0-9a-f]{2}:/.test(lower)
    ) {
      return true;
    }
    if (!lower.startsWith('::ffff:')) return false;
  }
  const v4 = lower.startsWith('::ffff:') ? lower.slice(7) : lower;
  const parts = v4.split('.');
  if (parts.length !== 4 || !parts.every((p) => /^\d{1,3}$/.test(p))) {
    return false;
  }
  const octets = parts.map((p) => Number(p));
  if (octets.some((n) => n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = octets;
  if (a === 10 || a === 127) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  // RFC 6598 CGNAT (100.64.0.0/10): Tailscale / EasyTier / overlay VPN ranges
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  return false;
}

function normalizeCandidateType(
  value: unknown,
): WebRtcRouteInfo['candidateType'] {
  if (
    value === 'host' ||
    value === 'srflx' ||
    value === 'prflx' ||
    value === 'relay'
  ) {
    return value;
  }
  return undefined;
}

function normalizeProtocol(value: unknown): WebRtcRouteInfo['protocol'] {
  if (typeof value !== 'string') return undefined;
  const lower = value.toLowerCase();
  return lower === 'udp' || lower === 'tcp' ? lower : undefined;
}

export async function readSelectedRoute(
  pc: RTCPeerConnection,
): Promise<WebRtcRouteInfo | undefined> {
  if (typeof pc.getStats !== 'function') return undefined;
  try {
    const stats = await pc.getStats();
    let selectedPairId: string | undefined;
    const pairs: Array<Record<string, unknown>> = [];
    const locals = new Map<string, Record<string, unknown>>();
    const remotes = new Map<string, Record<string, unknown>>();
    stats.forEach((raw) => {
      const report = raw as Record<string, unknown>;
      const type = report.type;
      if (
        type === 'transport' &&
        typeof report.selectedCandidatePairId === 'string'
      ) {
        selectedPairId = report.selectedCandidatePairId;
      } else if (type === 'candidate-pair') {
        pairs.push(report);
      } else if (type === 'local-candidate' && typeof report.id === 'string') {
        locals.set(report.id, report);
      } else if (type === 'remote-candidate' && typeof report.id === 'string') {
        remotes.set(report.id, report);
      }
    });
    const pair =
      (selectedPairId
        ? pairs.find((p) => p.id === selectedPairId)
        : undefined) ??
      pairs.find((p) => p.nominated === true && p.state === 'succeeded');
    if (!pair) return undefined;
    const local =
      typeof pair.localCandidateId === 'string'
        ? locals.get(pair.localCandidateId)
        : undefined;
    const remote =
      typeof pair.remoteCandidateId === 'string'
        ? remotes.get(pair.remoteCandidateId)
        : undefined;
    const localType = normalizeCandidateType(local?.candidateType);
    const remoteType = normalizeCandidateType(remote?.candidateType);
    const remoteAddress =
      asNonEmptyString(remote?.address) ?? asNonEmptyString(remote?.ip);
    const iceServerUrl = asNonEmptyString(local?.url);
    const iceServerUsage: WebRtcRouteInfo['iceServerUsage'] =
      localType === 'relay' || remoteType === 'relay'
        ? 'turn'
        : localType === 'srflx' || remoteType === 'srflx' || iceServerUrl
          ? 'stun'
          : localType || remoteType
            ? 'none'
            : undefined;
    const directOverlay =
      iceServerUsage === 'none' &&
      ((localType === 'host' && remoteType === 'host') ||
        isPrivateOrOverlayAddress(remoteAddress));
    const candidateType =
      iceServerUsage === 'turn'
        ? 'relay'
        : iceServerUsage === 'stun'
          ? 'srflx'
          : directOverlay
            ? 'host'
            : localType === 'prflx' || remoteType === 'prflx'
              ? 'prflx'
              : (localType ?? remoteType);
    const protocol =
      normalizeProtocol(local?.protocol) ?? normalizeProtocol(remote?.protocol);
    if (!candidateType && !protocol && !remoteAddress && !iceServerUsage) {
      return undefined;
    }
    return {
      ...(candidateType ? { candidateType } : {}),
      ...(localType ? { localCandidateType: localType } : {}),
      ...(remoteType ? { remoteCandidateType: remoteType } : {}),
      ...(protocol ? { protocol } : {}),
      ...(remoteAddress ? { remoteAddress } : {}),
      ...(iceServerUrl ? { iceServerUrl } : {}),
      ...(iceServerUsage ? { iceServerUsage } : {}),
    };
  } catch {
    return undefined;
  }
}
