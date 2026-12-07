import {
  ICE_LIMITS,
  isLoopbackHostname,
  validIceServer,
} from '@/features/web-client/core/profile';

export type NodeTone = 'ok' | 'error' | 'warn' | 'probing' | 'idle';
export type ServerMode = 'local' | 'external';
export type RouteTab = 'relay' | 'webrtc';

export const MAX_ALLOWED_ORIGINS = 16;

export const MINIMAL_NGINX_SNIPPET = `location /api/web-client/socket {
  proxy_pass http://127.0.0.1:21114;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_read_timeout 3600s;
}`;

const UNSAFE_CHARS = /[\s\\?#]/;

export function normalizeOriginEntry(
  raw: string | undefined,
  allowPath = false,
): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || UNSAFE_CHARS.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    const allowedProtocol =
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' && isLoopbackHostname(parsed.hostname));
    if (
      !allowedProtocol ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password ||
      !trimmed.toLowerCase().startsWith(`${parsed.protocol}//`) ||
      trimmed
        .slice(parsed.protocol.length + 2)
        .split('/')[0]
        .includes('@')
    ) {
      return null;
    }
    if (!allowPath && parsed.pathname !== '/' && parsed.pathname !== '') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function parseOriginList(raw: string | undefined): string[] {
  if (!raw) return [];
  const out: string[] = [];
  for (const part of raw.split(/[\r\n,]+/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const normalized = normalizeOriginEntry(trimmed, false) ?? trimmed;
    if (!out.includes(normalized)) out.push(normalized);
  }
  return out;
}

export function resolveEffectiveOrigins(
  customOrigins: readonly string[],
  siteFrontendOrigin: string | undefined,
): { origins: string[]; inherited: boolean; valid: boolean } {
  if (customOrigins.length > 0) {
    if (customOrigins.length > MAX_ALLOWED_ORIGINS) {
      return { origins: [], inherited: false, valid: false };
    }
    const out: string[] = [];
    for (const entry of customOrigins) {
      const normalized = normalizeOriginEntry(entry, false);
      if (!normalized) return { origins: [], inherited: false, valid: false };
      if (!out.includes(normalized)) out.push(normalized);
    }
    return { origins: out, inherited: false, valid: true };
  }
  const inherited = normalizeOriginEntry(siteFrontendOrigin, true);
  return inherited
    ? { origins: [inherited], inherited: true, valid: true }
    : { origins: [], inherited: false, valid: false };
}

/**
 * Option A origin initialization:
 * - Existing config or explicit stored origins: preserve stored entries.
 * - First-time unconfigured visit over loopback (`http://localhost[:port]` or
 *   `http://127.0.0.1[:port]`): prefill both `localhost` and `127.0.0.1` using
 *   the exact current port so local testing works immediately.
 * - First-time visit over HTTPS: leave empty to inherit General Settings
 *   `site.frontendUrl` cleanly.
 */
export function buildInitialOrigins(
  configExists: boolean,
  storedAllowedOrigin: string | undefined,
  siteFrontendOrigin: string | undefined,
  currentOrigin: string,
): string[] {
  const parsedStored = parseOriginList(storedAllowedOrigin);
  if (configExists || parsedStored.length > 0) {
    return parsedStored;
  }
  const normalizedSite = normalizeOriginEntry(siteFrontendOrigin, true);
  if (normalizedSite) {
    return [];
  }
  try {
    const current = new URL(currentOrigin);
    if (current.protocol === 'http:' && isLoopbackHostname(current.hostname)) {
      const portSuffix = current.port ? `:${current.port}` : '';
      return Array.from(
        new Set([
          `http://localhost${portSuffix}`,
          `http://127.0.0.1${portSuffix}`,
          current.origin,
        ]),
      );
    }
  } catch {
    // ignore invalid browser origin
  }
  return [];
}

/**
 * Compute loopback quick-add preset origins matching the current port when
 * browsing via loopback, or defaulting to `:21114` otherwise.
 */
export function getLoopbackPresetOrigins(currentOrigin: string): string[] {
  let portSuffix = ':21114';
  let extraOrigin: string | null = null;
  try {
    const current = new URL(currentOrigin);
    if (current.protocol === 'http:' && isLoopbackHostname(current.hostname)) {
      portSuffix = current.port ? `:${current.port}` : '';
      extraOrigin = current.origin;
    }
  } catch {
    // keep default :21114
  }
  return Array.from(
    new Set([
      `http://localhost${portSuffix}`,
      `http://127.0.0.1${portSuffix}`,
      ...(extraOrigin ? [extraOrigin] : []),
    ]),
  );
}

export function isValidWsUrl(raw: string | undefined): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || UNSAFE_CHARS.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'ws:' || parsed.protocol === 'wss:') &&
      Boolean(parsed.hostname) &&
      !parsed.username &&
      !parsed.password &&
      trimmed.toLowerCase().startsWith(`${parsed.protocol}//`) &&
      !trimmed
        .slice(parsed.protocol.length + 2)
        .split('/')[0]
        .includes('@')
    );
  } catch {
    return false;
  }
}

export function isValidServerPublicKey(raw: string | undefined): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const decoded = atob(trimmed);
    return decoded.length === 32 && btoa(decoded) === trimmed;
  } catch {
    return false;
  }
}

/**
 * Privacy display for the server public key:
 * Always reveals only the leading 4 and trailing 4 characters separated by
 * fixed-width privacy bullets (never mirrors real key length).
 */
export function maskServerPublicKey(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

export function isLoopbackOriginString(origin: string): boolean {
  try {
    const u = new URL(origin);
    return u.protocol === 'http:' && isLoopbackHostname(u.hostname);
  } catch {
    return false;
  }
}

export function isSecureOriginForWebClient(origin: string): boolean {
  return normalizeOriginEntry(origin, false) !== null;
}

export function parseSemverWebRtcCapable(version: string | undefined): boolean {
  if (!version) return false;
  const match = version.trim().match(/^(\d+)\.(\d+)/);
  if (!match) return false;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return major > 1 || (major === 1 && minor >= 5);
}

export interface DeviceCheckFactor {
  key: 'access' | 'status' | 'heartbeat' | 'hbbs';
  ok: boolean;
  tone: 'ok' | 'error' | 'idle';
  detailKey: string;
  detailValues?: Record<string, string>;
}

export interface EvaluatedDeviceReadiness {
  hasDevice: boolean;
  passed: number;
  total: number;
  allReady: boolean;
  firstBlockerKey: string | null;
  checks: DeviceCheckFactor[];
  version: string;
  webrtcCapable: boolean;
}

export function evaluateTargetDevice(
  device: API.WebClientDeviceReadiness | undefined,
  fallbackItem: API.DeviceItem | undefined,
  viewerCanConnect: boolean,
): EvaluatedDeviceReadiness {
  if (!device && !fallbackItem) {
    return {
      hasDevice: false,
      passed: 0,
      total: 4,
      allReady: true,
      firstBlockerKey: null,
      checks: [],
      version: '',
      webrtcCapable: false,
    };
  }

  const accessVerified = Boolean(device);
  const authorized = device ? device.authorized : false;
  const status = device
    ? device.deviceStatus
    : fallbackItem?.status === 1
      ? 'ACTIVE'
      : 'DISABLED';
  const consoleOnline = device
    ? device.consoleOnline
    : Boolean(fallbackItem?.is_online);
  const hbbsStatus: API.WebClientDeviceReadiness['hbbsStatus'] = device
    ? device.hbbsStatus
    : fallbackItem?.presence
      ? fallbackItem.presence.banned
        ? 'banned'
        : fallbackItem.presence.online
          ? 'online'
          : 'offline'
      : 'unavailable';
  const version = device?.version || fallbackItem?.info?.version || '';
  const webrtcCapable = device
    ? device.webrtcCapable
    : parseSemverWebRtcCapable(version);

  const checks: DeviceCheckFactor[] = [
    {
      key: 'access',
      ok: viewerCanConnect && accessVerified && authorized,
      tone: !viewerCanConnect
        ? 'error'
        : !accessVerified
          ? 'idle'
          : authorized
            ? 'ok'
            : 'error',
      detailKey: !viewerCanConnect
        ? 'deviceCheck.noConnectPerm'
        : !accessVerified
          ? 'deviceCheck.unverified'
          : authorized
            ? 'deviceCheck.authorized'
            : 'deviceCheck.noDeviceScope',
    },
    {
      key: 'status',
      ok: status === 'ACTIVE',
      tone: status === 'ACTIVE' ? 'ok' : 'error',
      detailKey:
        status === 'ACTIVE'
          ? 'deviceCheck.statusActive'
          : status === 'DUPLICATE'
            ? 'deviceCheck.statusDuplicate'
            : status === 'NOT_FOUND'
              ? 'deviceCheck.statusNotFound'
              : 'deviceCheck.statusDisabled',
    },
    {
      key: 'heartbeat',
      ok: consoleOnline,
      tone: consoleOnline ? 'ok' : 'error',
      detailKey: consoleOnline
        ? 'deviceCheck.consoleOnline'
        : 'deviceCheck.consoleOffline',
    },
    {
      key: 'hbbs',
      ok: hbbsStatus === 'online',
      tone:
        hbbsStatus === 'online'
          ? 'ok'
          : hbbsStatus === 'unavailable'
            ? 'idle'
            : 'error',
      detailKey:
        hbbsStatus === 'online'
          ? 'deviceCheck.hbbsOnline'
          : hbbsStatus === 'banned'
            ? 'deviceCheck.hbbsBanned'
            : hbbsStatus === 'unavailable'
              ? device?.hbbsStatusSource === 'mismatched'
                ? 'deviceCheck.hbbsMismatched'
                : 'deviceCheck.hbbsUnavailable'
              : 'deviceCheck.hbbsOffline',
    },
  ];

  const passed = checks.filter((c) => c.ok).length;
  const allReady = checks.every(
    (c) => c.ok || (c.key === 'hbbs' && c.tone === 'idle'),
  );
  const firstFail =
    checks.find((c) => !c.ok && c.tone === 'error') ??
    checks.find((c) => !c.ok && c.key !== 'hbbs');

  return {
    hasDevice: true,
    passed,
    total: checks.length,
    allReady,
    firstBlockerKey: firstFail?.detailKey ?? null,
    checks,
    version,
    webrtcCapable,
  };
}

export type IceValidationErrorReason =
  | 'too_long'
  | 'too_many'
  | 'invalid_syntax';

/**
 * Validate newline-separated site-wide STUN/TURN entries using the exact same
 * rules enforced by Console backend DTO (`@MaxLength(8192)`) and
 * `parseAndValidateIceServers`. Blank text is valid (uses built-in defaults).
 */
export function validateIceServersText(text: string): {
  valid: boolean;
  count: number;
  reason?: IceValidationErrorReason;
} {
  const trimmed = text.trim();
  if (!trimmed) return { valid: true, count: 0 };
  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) return { valid: true, count: 0 };
  if (trimmed.length > ICE_LIMITS.maxTextLength) {
    return { valid: false, count: lines.length, reason: 'too_long' };
  }
  if (lines.length > ICE_LIMITS.count) {
    return { valid: false, count: lines.length, reason: 'too_many' };
  }
  for (const line of lines) {
    const tokens = line.split(/\s+/);
    if (tokens.length !== 1 && tokens.length !== 3) {
      return { valid: false, count: lines.length, reason: 'invalid_syntax' };
    }
    const [urls, username, credential] = tokens;
    if (
      !urls ||
      !validIceServer({
        urls,
        ...(username !== undefined ? { username } : {}),
        ...(credential !== undefined ? { credential } : {}),
      })
    ) {
      return { valid: false, count: lines.length, reason: 'invalid_syntax' };
    }
  }
  return { valid: true, count: lines.length };
}
