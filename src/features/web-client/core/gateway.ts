import { SessionError } from './errors';
import {
  GATEWAY_RELAY_TARGET,
  GATEWAY_RENDEZVOUS_TARGET,
  isLoopbackHostname,
  type ServerProfile,
} from './profile';
import type { SocketFactory, TransportSocket } from './transport';

export interface WebClientGrant {
  sessionGuid: string;
  kind?: 'desktop' | 'camera' | 'file';
  gatewayPath: '/api/web-client/socket';
  tickets: { rendezvous: string; relay: string };
  expiresAt: string;
}

export interface GatewayProbeGrant {
  gatewayPath: '/api/web-client/socket';
  ticket: string;
  expiresAt: string;
}

export interface GatewayProbeResult {
  status: 'ok' | 'error';
  code: 'ok' | 'insecure_origin' | 'timeout' | 'rejected' | 'upgrade_failed';
  latencyMs: number | null;
  entryDirect?: boolean;
}

function resolveGatewayEndpoint(
  origin: string,
  gatewayPath: string,
): URL | null {
  try {
    const trimmed = origin.trim();
    const endpoint = new URL(trimmed);
    const allowedProtocol =
      endpoint.protocol === 'https:' ||
      (endpoint.protocol === 'http:' && isLoopbackHostname(endpoint.hostname));
    if (
      !allowedProtocol ||
      !endpoint.hostname ||
      endpoint.username ||
      endpoint.password ||
      !trimmed.toLowerCase().startsWith(`${endpoint.protocol}//`) ||
      trimmed
        .slice(endpoint.protocol.length + 2)
        .split('/')[0]
        .includes('@') ||
      gatewayPath !== '/api/web-client/socket'
    ) {
      return null;
    }
    endpoint.protocol = endpoint.protocol === 'https:' ? 'wss:' : 'ws:';
    endpoint.pathname = gatewayPath;
    endpoint.search = '';
    endpoint.hash = '';
    return endpoint;
  } catch {
    return null;
  }
}

/**
 * Browser-side one-shot probe over `/api/web-client/socket` using a single-use
 * admin probe ticket issued by `POST /api/settings/web-client/probe`.
 * Verifies reverse-proxy WebSocket Upgrade & Origin forwarding without opening
 * any upstream connection.
 */
export function probeGatewaySocket(
  grant: GatewayProbeGrant,
  origin: string,
  timeoutMs = 5000,
  createSocket: SocketFactory = (url) => new WebSocket(url),
): Promise<GatewayProbeResult> {
  if (grant.gatewayPath !== '/api/web-client/socket') {
    return Promise.resolve({
      status: 'error',
      code: 'rejected',
      latencyMs: null,
    });
  }
  const expiresAt = Date.parse(grant.expiresAt);
  if (
    typeof grant.ticket !== 'string' ||
    !grant.ticket ||
    grant.ticket.length > 1024 ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= Date.now()
  ) {
    return Promise.resolve({
      status: 'error',
      code: 'rejected',
      latencyMs: null,
    });
  }
  const endpoint = resolveGatewayEndpoint(origin, grant.gatewayPath);
  if (!endpoint) {
    return Promise.resolve({
      status: 'error',
      code: 'insecure_origin',
      latencyMs: null,
    });
  }
  const startedAt = performance.now();
  return new Promise<GatewayProbeResult>((resolve) => {
    let settled = false;
    let opened = false;
    let socket: TransportSocket;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (result: GatewayProbeResult) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      timer = undefined;
      if (socket) {
        socket.onopen =
          socket.onmessage =
          socket.onclose =
          socket.onerror =
            null;
        try {
          if (socket.readyState < 2) socket.close();
        } catch {
          // ignore cleanup errors
        }
      }
      resolve(result);
    };

    try {
      socket = createSocket(endpoint.href);
    } catch {
      finish({ status: 'error', code: 'upgrade_failed', latencyMs: null });
      return;
    }

    timer = setTimeout(() => {
      finish({ status: 'error', code: 'timeout', latencyMs: null });
    }, timeoutMs);

    socket.onopen = () => {
      opened = true;
      try {
        socket.send(JSON.stringify({ probe: grant.ticket }));
      } catch {
        finish({ status: 'error', code: 'upgrade_failed', latencyMs: null });
      }
    };

    socket.onmessage = (event) => {
      if (typeof event.data !== 'string') {
        finish({ status: 'error', code: 'rejected', latencyMs: null });
        return;
      }
      try {
        const parsed = JSON.parse(event.data) as {
          probe?: unknown;
          entryDirect?: unknown;
        } | null;
        if (parsed?.probe === 'ok') {
          const latencyMs = Math.max(
            0,
            Math.round(performance.now() - startedAt),
          );
          finish({
            status: 'ok',
            code: 'ok',
            latencyMs,
            ...(typeof parsed.entryDirect === 'boolean'
              ? { entryDirect: parsed.entryDirect }
              : {}),
          });
          return;
        }
      } catch {
        // invalid JSON reply
      }
      finish({ status: 'error', code: 'rejected', latencyMs: null });
    };

    socket.onclose = (event) => {
      const code = event?.code;
      finish({
        status: 'error',
        code: !opened
          ? 'upgrade_failed'
          : code === 4401 || code === 4403
            ? 'rejected'
            : 'upgrade_failed',
        latencyMs: null,
      });
    };

    socket.onerror = () => {
      if (!opened) {
        finish({ status: 'error', code: 'upgrade_failed', latencyMs: null });
      }
    };
  });
}

// 原生握手、端到端加密和服务器身份仍由 RemoteSession 校验。
// 此适配器只把固定上游连接送入已授权的 Console 通道。
export function gatewaySocketFactory(
  grant: WebClientGrant,
  profile: ServerProfile,
  origin: string,
  createSocket: SocketFactory = (url) => new WebSocket(url),
): SocketFactory {
  const endpoint = resolveGatewayEndpoint(origin, grant.gatewayPath);
  if (!endpoint) throw new SessionError('configuration');
  const used = new Set<string>();
  return (url) => {
    const kind =
      url === GATEWAY_RENDEZVOUS_TARGET ||
      (profile.idServerUrl !== undefined && url === profile.idServerUrl)
        ? 'rendezvous'
        : url === GATEWAY_RELAY_TARGET ||
            (profile.relayServerUrl !== undefined &&
              url === profile.relayServerUrl)
          ? 'relay'
          : undefined;
    const expiresAt = Date.parse(grant.expiresAt);
    if (
      !kind ||
      used.has(kind) ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= Date.now()
    )
      throw new SessionError('authorization');
    const ticket = grant.tickets[kind];
    if (typeof ticket !== 'string' || !ticket || ticket.length > 1024)
      throw new SessionError('authorization');
    used.add(kind);
    return new GatewaySocket(
      createSocket(endpoint.href),
      ticket,
    ) as unknown as TransportSocket;
  };
}

class GatewaySocket {
  onopen: WebSocket['onopen'] = null;
  onmessage: WebSocket['onmessage'] = null;
  onclose: WebSocket['onclose'] = null;
  onerror: WebSocket['onerror'] = null;
  private ready = false;
  private ended = false;
  constructor(
    private readonly socket: TransportSocket,
    ticket: string,
  ) {
    socket.binaryType = 'arraybuffer';
    socket.onopen = () => {
      if (!this.ended) socket.send(JSON.stringify({ ticket }));
      ticket = '';
    };
    socket.onmessage = (event) => {
      if (this.ended) return;
      if (!this.ready) {
        // 认证 ready 永远不送入 protobuf/密文解码器。
        if (event.data !== '{"ready":true}') {
          this.reject();
          return;
        }
        this.ready = true;
        this.onopen?.call(this as unknown as WebSocket, new Event('open'));
      } else if (event.data instanceof ArrayBuffer) {
        this.onmessage?.call(this as unknown as WebSocket, event);
      } else this.reject();
    };
    socket.onclose = (event) => {
      this.ended = true;
      this.onclose?.call(this as unknown as WebSocket, event);
      socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null;
    };
    socket.onerror = (event) =>
      this.onerror?.call(this as unknown as WebSocket, event);
  }
  get readyState() {
    return this.ended ? 3 : this.ready ? this.socket.readyState : 0;
  }
  get bufferedAmount() {
    return this.socket.bufferedAmount;
  }
  get binaryType() {
    return this.socket.binaryType;
  }
  set binaryType(value: BinaryType) {
    this.socket.binaryType = value;
  }
  send(value: Parameters<WebSocket['send']>[0]) {
    if (!this.ready || this.ended) throw new SessionError('authorization');
    this.socket.send(value);
  }
  close() {
    this.ended = true;
    this.socket.onopen =
      this.socket.onmessage =
      this.socket.onclose =
      this.socket.onerror =
        null;
    if (this.socket.readyState < 2) this.socket.close();
  }
  private reject() {
    this.onclose?.call(
      this as unknown as WebSocket,
      { code: 4403 } as CloseEvent,
    );
    this.close();
  }
}
