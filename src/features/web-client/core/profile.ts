import { decodeServerKey } from './crypto';
import { SessionError } from './errors';

export interface IceServer {
  urls: string;
  username?: string;
  credential?: string;
}

export const GATEWAY_RENDEZVOUS_TARGET = 'gateway:rendezvous';
export const GATEWAY_RELAY_TARGET = 'gateway:relay';

const LOOPBACK_IPV4 =
  /^127\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
const LOCALHOST_SUBDOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+localhost$/;

export function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === 'localhost' ||
    LOCALHOST_SUBDOMAIN.test(normalized) ||
    normalized === '[::1]' ||
    normalized === '::1' ||
    LOOPBACK_IPV4.test(normalized)
  );
}

export interface ServerProfile {
  idServerUrl?: string;
  relayServerUrl?: string;
  serverPublicKey: string;
  iceServers?: IceServer[];
}

// Browser ICE servers are administrator-configured; bound to reject runaway input.
export const ICE_LIMITS = {
  count: 16,
  urls: 512,
  host: 253,
  credential: 256,
  maxTextLength: 8192,
};

const VALID_ICE_PORT = /^[1-9][0-9]{0,4}$/;
const ICE_DNS_LABEL = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const ICE_IPV4_OCTET = /^(?:0|[1-9][0-9]{0,2})$/;

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function isValidIcePort(port: string): boolean {
  return VALID_ICE_PORT.test(port) && Number(port) <= 65535;
}

function isValidIceIpv4(host: string): boolean {
  const parts = host.split('.');
  if (parts.length !== 4) return false;
  return parts.every(
    (part) => ICE_IPV4_OCTET.test(part) && Number(part) <= 255,
  );
}

function isValidIceDnsHost(host: string): boolean {
  if (!host || host.length > ICE_LIMITS.host) return false;
  const normalized = host.endsWith('.') ? host.slice(0, -1) : host;
  if (!normalized || normalized.endsWith('.')) return false;
  if (/^[0-9.]+$/.test(normalized)) {
    return !host.endsWith('.') && isValidIceIpv4(normalized);
  }
  return normalized.split('.').every((label) => ICE_DNS_LABEL.test(label));
}

function isValidIceIpv6(address: string): boolean {
  if (!address.includes(':') || !/^[0-9a-fA-F:.]+$/.test(address)) return false;
  try {
    const parsed = new URL(`http://[${address}]`);
    return parsed.hostname.startsWith('[') && parsed.hostname.endsWith(']');
  } catch {
    return false;
  }
}

function isValidIceAuthority(authority: string): boolean {
  if (!authority || /[\s/\\@#?]/.test(authority) || hasControlChar(authority)) {
    return false;
  }
  if (authority.startsWith('[')) {
    const match = /^\[([^\]]+)\](?::(.*))?$/.exec(authority);
    if (!match) return false;
    const [, ipv6, port] = match;
    if (!isValidIceIpv6(ipv6)) return false;
    return port === undefined || isValidIcePort(port);
  }
  if (authority.includes('[') || authority.includes(']')) return false;
  const colonIndex = authority.indexOf(':');
  if (colonIndex === -1) {
    return isValidIceDnsHost(authority);
  }
  if (authority.indexOf(':', colonIndex + 1) !== -1) return false;
  const host = authority.slice(0, colonIndex);
  const port = authority.slice(colonIndex + 1);
  return isValidIceDnsHost(host) && isValidIcePort(port);
}

/**
 * Validates an RTCIceServer URL strictly against RFC 7064 / RFC 7065 and
 * browser RTCPeerConnection parsing rules (scheme, host/IPv4/IPv6, optional
 * port 1-65535, no path/userinfo, and ?transport=udp|tcp on TURN only).
 */
export function isValidIceServerUrl(urls: string): boolean {
  if (
    typeof urls !== 'string' ||
    !urls ||
    urls.length > ICE_LIMITS.urls ||
    hasControlChar(urls)
  ) {
    return false;
  }
  // Reject stuns: because Chromium throws SyntaxError in RTCPeerConnection
  // construction (and Firefox ignores it). Only stun:, turn:, turns: are valid.
  const match = /^(stun|turn|turns):(.*)$/.exec(urls);
  if (!match) return false;
  const [, scheme, rest] = match;
  if (!rest || rest.startsWith('//')) return false;
  const isTurn = scheme === 'turn' || scheme === 'turns';
  const queryIndex = rest.indexOf('?');
  if (queryIndex !== -1) {
    if (!isTurn) return false;
    const query = rest.slice(queryIndex + 1);
    if (query !== 'transport=udp' && query !== 'transport=tcp') return false;
    return isValidIceAuthority(rest.slice(0, queryIndex));
  }
  return isValidIceAuthority(rest);
}

export function validIceServer(server: IceServer): server is IceServer {
  if (!isValidIceServerUrl(server.urls)) return false;
  const isTurn =
    server.urls.startsWith('turn:') || server.urls.startsWith('turns:');
  const hasUser = server.username !== undefined;
  const hasCred = server.credential !== undefined;
  if (isTurn) {
    // W3C WebRTC RTCPeerConnection rejects TURN/TURNS entries missing username or credential.
    if (
      !hasUser ||
      !hasCred ||
      typeof server.username !== 'string' ||
      !server.username ||
      server.username.length > ICE_LIMITS.credential ||
      hasControlChar(server.username) ||
      typeof server.credential !== 'string' ||
      !server.credential ||
      server.credential.length > ICE_LIMITS.credential ||
      hasControlChar(server.credential)
    ) {
      return false;
    }
    return true;
  }
  return !hasUser && !hasCred;
}

export function normalizeIceServers(
  servers: IceServer[] | undefined,
): IceServer[] | undefined {
  if (!Array.isArray(servers) || servers.length === 0) return undefined;
  if (servers.length > ICE_LIMITS.count)
    throw new SessionError('configuration');
  const normalized: IceServer[] = [];
  for (const server of servers) {
    if (!server || typeof server !== 'object' || !validIceServer(server))
      throw new SessionError('configuration');
    normalized.push({
      urls: server.urls,
      ...(server.username !== undefined ? { username: server.username } : {}),
      ...(server.credential !== undefined
        ? { credential: server.credential }
        : {}),
    });
  }
  return normalized;
}

export function validateProfile(profile: ServerProfile): ServerProfile {
  for (const value of [profile.idServerUrl, profile.relayServerUrl]) {
    if (value === undefined) continue;
    try {
      const url = new URL(value);
      if (
        !value.toLowerCase().startsWith('wss://') ||
        /[\s\\?#]/.test(value) ||
        url.protocol !== 'wss:' ||
        !url.hostname ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        value.trim() !== value
      )
        throw new Error();
    } catch {
      throw new SessionError('configuration');
    }
  }
  decodeServerKey(profile.serverPublicKey);
  const iceServers = normalizeIceServers(profile.iceServers);
  return {
    ...(profile.idServerUrl !== undefined
      ? { idServerUrl: profile.idServerUrl }
      : {}),
    ...(profile.relayServerUrl !== undefined
      ? { relayServerUrl: profile.relayServerUrl }
      : {}),
    serverPublicKey: profile.serverPublicKey,
    ...(iceServers ? { iceServers } : {}),
  };
}

export function normalizeTargetId(raw: string): string {
  if (raw.length > 256) throw new SessionError('configuration');
  const value = raw.trim();
  if (/^[0-9 ]+$/.test(value)) {
    const id = value.replace(/ /g, '');
    if (id) return id;
  }
  // hbb_common::is_valid_custom_id; Rust regex \w is Unicode-aware.
  if (
    /^[a-zA-Z](?:[\p{Alphabetic}\p{Mark}\p{Decimal_Number}\p{Connector_Punctuation}-]|\u200c|\u200d){5,15}$/u.test(
      value,
    )
  )
    return value;
  throw new SessionError('configuration');
}

export function validateAdvertisedRelay(
  advertised: string,
  configured: string,
) {
  if (!advertised) return;
  // Native clients may advertise the complete configured WSS endpoint. Reject
  // unsafe spellings before URL normalization; never use this as a destination.
  if (advertised.toLowerCase().startsWith('wss://')) {
    try {
      const address = new URL(advertised);
      if (
        /[?#\s\\]/.test(advertised) ||
        advertised.slice(6).split('/')[0].includes('@') ||
        /\/(?:\.|%2e){1,2}(?:\/|$)/i.test(advertised) ||
        address.protocol !== 'wss:' ||
        address.username ||
        address.password ||
        address.href !== new URL(configured).href
      )
        throw new Error();
    } catch {
      throw new SessionError('configuration');
    }
    return;
  }
  // TCP advertisements retain the hostname-only compatibility check. The
  // actual connection always uses the fixed administrator WSS URL.
  if (/[/?#@\s\\]/.test(advertised)) throw new SessionError('configuration');
  try {
    const address = new URL(`tcp://${advertised}`);
    if (address.hostname !== new URL(configured).hostname) throw new Error();
  } catch {
    throw new SessionError('configuration');
  }
}
