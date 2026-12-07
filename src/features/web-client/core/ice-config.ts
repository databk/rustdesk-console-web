import { ICE_LIMITS, type IceServer, validIceServer } from './profile';

// Built-in public STUN fallback used when WebRTC P2P is enabled on Console
// without custom site-wide ICE servers. Mirrors RustDesk's
// `hbb_common::webrtc::DEFAULT_ICE_SERVERS`: four independent networks so
// webrtc-ice gets real path redundancy, including port 443 for strict firewalls.
export const DEFAULT_ICE_SERVERS: IceServer[] = [
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun.antisip.com:3478' },
  { urls: 'stun:stun.nextcloud.com:443' },
];

function parseLine(line: string): IceServer | undefined {
  const trimmed = line.trim();
  if (!trimmed) return undefined;
  const tokens = trimmed.split(/\s+/);
  if (tokens.length !== 1 && tokens.length !== 3) return undefined;
  const [urls, username, credential] = tokens;
  if (!urls) return undefined;
  const server: IceServer = {
    urls,
    ...(username !== undefined ? { username } : {}),
    ...(credential !== undefined ? { credential } : {}),
  };
  return validIceServer(server) ? server : undefined;
}

export function parseIceServersText(text: string): IceServer[] {
  const servers: IceServer[] = [];
  for (const line of text.split(/\r?\n/)) {
    const server = parseLine(line);
    if (server) {
      servers.push(server);
      if (servers.length >= ICE_LIMITS.count) break;
    }
  }
  return servers;
}

export function formatIceServersText(servers: IceServer[] | undefined): string {
  if (!servers || servers.length === 0) return '';
  return servers
    .map((server) =>
      [server.urls, server.username ?? '', server.credential ?? '']
        .filter((value) => value !== '')
        .join(' '),
    )
    .join('\n');
}
