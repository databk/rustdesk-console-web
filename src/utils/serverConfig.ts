export interface ServerConfigValues {
  host: string;
  relay: string;
  api: string;
  key: string;
}

export function encodeServerConfig(config: ServerConfigValues): string {
  const json = JSON.stringify({
    host: config.host.trim(),
    relay: config.relay.trim(),
    api: config.api.trim(),
    key: config.key.trim(),
  });
  const base64 = btoa(json);
  const base64url = base64
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return base64url.split('').reverse().join('');
}
