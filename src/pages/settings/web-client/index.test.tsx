import '@/features/web-client/input/dom-test-encoding';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from '@jest/globals';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  waitFor,
} from '@testing-library/react';
import React from 'react';
import { useWebClientSettings } from './useWebClientSettings';

type GatewayProbeResult =
  import('@/features/web-client/core/gateway').GatewayProbeResult;

const mockGetSettings = jest.fn<() => Promise<API.WebClientSettings>>();
const mockUpdateSettings =
  jest.fn<
    (data: API.UpdateWebClientSettingsParams) => Promise<API.WebClientSettings>
  >();
const mockProbeSettings =
  jest.fn<
    (
      data?: API.ProbeWebClientSettingsParams,
    ) => Promise<API.WebClientProbeResult>
  >();
const mockGetDevices =
  jest.fn<
    (
      params?: API.AdminDeviceListParams,
      options?: Record<string, unknown>,
    ) => Promise<API.PaginatedResult<API.DeviceItem>>
  >();
const mockProbeGateway =
  jest.fn<(...args: unknown[]) => Promise<GatewayProbeResult>>();
const mockProbeWebRtcHandshake =
  jest.fn<
    (
      options: import('@/features/web-client/core/p2p-probe').P2pHandshakeProbeOptions,
    ) => Promise<
      import('@/features/web-client/core/p2p-probe').P2pHandshakeProbeResult
    >
  >();
const mockHistoryPush = jest.fn();

jest.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: (
      descriptor: { defaultMessage?: string; id: string },
      values?: Record<string, string | number>,
    ) => {
      let out = descriptor.defaultMessage ?? descriptor.id;
      if (values) {
        for (const [k, v] of Object.entries(values)) {
          out = out.replace(`{${k}}`, String(v));
        }
      }
      return out;
    },
  }),
  useModel: () => ({
    initialState: {
      currentUser: { guid: 'u-1', name: 'admin', is_admin: true },
      permissions: { permissions: ['web_client.connect'], scopes: {} },
    },
  }),
  history: {
    push: (...args: unknown[]) => mockHistoryPush(...args),
  },
}));

jest.mock('@/services/rustdesk-console', () => ({
  getWebClientSettings: () => mockGetSettings(),
  updateWebClientSettings: (data: API.UpdateWebClientSettingsParams) =>
    mockUpdateSettings(data),
  probeWebClientSettings: (data?: API.ProbeWebClientSettingsParams) =>
    mockProbeSettings(data),
  getAdminDeviceList: (
    params?: API.AdminDeviceListParams,
    options?: Record<string, unknown>,
  ) => mockGetDevices(params, options),
}));

jest.mock('@/features/web-client/core/gateway', () => ({
  probeGatewaySocket: (...args: unknown[]) => mockProbeGateway(...args),
}));

jest.mock('@/features/web-client/core/p2p-probe', () => ({
  probeWebRtcHandshake: (
    options: import('@/features/web-client/core/p2p-probe').P2pHandshakeProbeOptions,
  ) => mockProbeWebRtcHandshake(options),
}));

import WebClientSettingsPage from './index';

const VALID_KEY = Buffer.alloc(32, 7).toString('base64');
const MASKED_KEY = `${VALID_KEY.slice(0, 4)}••••••••${VALID_KEY.slice(-4)}`;

describe('WebClientSettings page', () => {
  beforeEach(() => {
    if (!window.matchMedia) {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: (query: string) => ({
          matches: false,
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          dispatchEvent: jest.fn(),
        }),
      });
    }
    mockGetSettings.mockReset();
    mockUpdateSettings.mockReset();
    mockProbeSettings.mockReset();
    mockGetDevices.mockReset();
    mockProbeGateway.mockReset();
    mockProbeWebRtcHandshake.mockReset();
    mockHistoryPush.mockReset();

    mockGetDevices.mockResolvedValue({
      data: [
        {
          guid: 'dev-1',
          id: '842910331',
          status: 1,
          is_online: true,
          info: { device_name: 'Dev-Win11', version: '1.5.2' },
        } as API.DeviceItem,
      ],
      total: 1,
    });
    mockProbeGateway.mockResolvedValue({
      status: 'ok',
      code: 'ok',
      latencyMs: 6,
    });
  });

  afterEach(() => {
    cleanup();
  });

  test('auto-adopts detected local server, disables inputs, and strictly masks public key (4+dots+4)', async () => {
    mockGetSettings.mockRejectedValueOnce({ response: { status: 404 } });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: true,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbs:21118',
        latencyMs: 2,
      },
      relayServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbr:21119',
        latencyMs: 3,
      },
      gatewayProbe: {
        gatewayPath: '/api/web-client/socket',
        ticket: 'probe-1',
        expiresAt: '2026-12-04T08:00:15.000Z',
      },
      localServer: {
        available: true,
        source: 'docker',
        idServerUrl: 'ws://hbbs:21118',
        relayServerUrl: 'ws://hbbr:21119',
        idLatencyMs: 2,
        relayLatencyMs: 3,
        publicKeyReadable: true,
        serverPublicKey: VALID_KEY,
      },
      viewer: {
        canConnect: true,
        canFileTransfer: true,
        canManageRoles: true,
      },
      device: {
        found: true,
        uuid: 'dev-1',
        id: '842910331',
        authorized: true,
        deviceStatus: 'ACTIVE',
        consoleOnline: true,
        lastOnline: '2026-12-04T07:59:55.000Z',
        hbbsStatus: 'online',
        version: '1.5.2',
        webrtcCapable: true,
      },
    });

    const view = render(React.createElement(WebClientSettingsPage));

    await waitFor(() => {
      const idInput = view.container.querySelector(
        '#fIdServerUrl',
      ) as HTMLInputElement;
      expect(idInput.value).toBe('ws://hbbs:21118');
      expect(idInput.disabled).toBe(true);
    });

    const relayInput = view.container.querySelector(
      '#fRelayServerUrl',
    ) as HTMLInputElement;
    const keyInput = view.container.querySelector(
      '#fServerPublicKey',
    ) as HTMLInputElement;
    expect(relayInput.value).toBe('ws://hbbr:21119');
    expect(relayInput.disabled).toBe(true);
    expect(keyInput.disabled).toBe(true);
    expect(keyInput.value).toBe(MASKED_KEY);
    expect(keyInput.value).not.toBe(VALID_KEY);

    // Switch to External Server mode -> same 2-row inputs become editable, key stays masked
    fireEvent.click(view.getByText('External Server'));
    await waitFor(() => {
      expect(
        (view.container.querySelector('#fIdServerUrl') as HTMLInputElement)
          .disabled,
      ).toBe(false);
    });
    expect(
      (view.container.querySelector('#fServerPublicKey') as HTMLInputElement)
        .value,
    ).toBe(MASKED_KEY);

    // Switch to WebRTC P2P Acceleration tab
    fireEvent.click(view.getByText('WebRTC P2P Acceleration'));
    expect(view.getByText('WebRTC P2P Strategy')).toBeTruthy();
    expect(view.getByText('STUN / TURN Servers')).toBeTruthy();
  });

  test('gates Role Management link on viewer.canManageRoles when connect permission is missing', async () => {
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: '',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: true,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbs:21118',
        latencyMs: 2,
      },
      relayServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbr:21119',
        latencyMs: 3,
      },
      gatewayProbe: null,
      localServer: {
        available: false,
        source: 'none',
        idServerUrl: '',
        relayServerUrl: '',
        idLatencyMs: null,
        relayLatencyMs: null,
        publicKeyReadable: false,
      },
      viewer: {
        canConnect: false,
        canFileTransfer: false,
        canManageRoles: false,
      },
    });

    const view = render(React.createElement(WebClientSettingsPage));

    await waitFor(() => {
      expect(
        view.getByText(
          'Your account lacks Web Remote Control permission. Please request access from an administrator.',
        ),
      ).toBeTruthy();
    });
    // Must NOT render Role Management jump link when canManageRoles is false
    expect(view.queryByText('Edit in Role Management ›')).toBeNull();
  });

  test('keeps saved co-located setup clean (!isDirty), preserves key on empty blur-cancel, and shows Role Management link when canManageRoles is true', async () => {
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: false,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbs:21118',
        latencyMs: 2,
      },
      relayServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbr:21119',
        latencyMs: 3,
      },
      gatewayProbe: null,
      localServer: {
        available: true,
        source: 'docker',
        idServerUrl: 'ws://hbbs:21118',
        relayServerUrl: 'ws://hbbr:21119',
        idLatencyMs: 2,
        relayLatencyMs: 3,
        publicKeyReadable: true,
        serverPublicKey: VALID_KEY,
      },
      viewer: {
        canConnect: false,
        canFileTransfer: false,
        canManageRoles: true,
      },
    });
    mockUpdateSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });

    const view = render(React.createElement(WebClientSettingsPage));

    await waitFor(() => {
      expect(view.getByText('Edit in Role Management ›')).toBeTruthy();
    });
    // Auto-adopting matching local server must NOT trigger false "Unsaved" indicator.
    expect(view.queryByText(/Unsaved/)).toBeNull();

    // Switching to External, clicking Change Key, clearing, and blurring preserves VALID_KEY.
    fireEvent.click(view.getByText('External Server'));
    fireEvent.click(view.getByText('Change Key'));
    const keyInput = view.container.querySelector(
      '#fServerPublicKey',
    ) as HTMLInputElement;
    fireEvent.change(keyInput, { target: { value: '' } });
    fireEvent.blur(keyInput);
    expect(keyInput.value).toBe(MASKED_KEY);

    // Saving must transmit the real VALID_KEY, never the masked dots.
    fireEvent.click(view.getByText('Save'));
    await waitFor(() => {
      expect(mockUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          serverPublicKey: VALID_KEY,
        }),
      );
    });
  });

  test('keeps invalid legacy origins visible with Remove buttons instead of blanking the list', async () => {
    mockGetSettings.mockResolvedValueOnce({
      enabled: false,
      allowedOrigin: 'http://192.168.1.5:21114\nhttps://console.example.com',
      idServerUrl: '',
      relayServerUrl: '',
      serverPublicKey: '',
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: '',
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'invalid',
        effectiveOrigins: [],
        inherited: false,
        siteFrontendOrigin: '',
      },
      publicKey: { status: 'unconfigured' },
      idServer: {
        status: 'unconfigured',
        code: 'unconfigured',
        url: '',
        latencyMs: null,
      },
      relayServer: {
        status: 'unconfigured',
        code: 'unconfigured',
        url: '',
        latencyMs: null,
      },
      gatewayProbe: null,
    });

    const view = render(React.createElement(WebClientSettingsPage));

    await waitFor(() => {
      expect(view.getByText('http://192.168.1.5:21114')).toBeTruthy();
      expect(view.getByText('https://console.example.com')).toBeTruthy();
    });
    const removeButtons = view.getAllByText('Remove');
    expect(removeButtons.length).toBe(2);
    fireEvent.click(removeButtons[0]);
    expect(view.queryByText('http://192.168.1.5:21114')).toBeNull();
    expect(view.getByText('https://console.example.com')).toBeTruthy();
  });

  test('does not overwrite a differently pinned server public key during automatic local discovery', async () => {
    const OTHER_KEY = Buffer.alloc(32, 9).toString('base64');
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: false,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbs:21118',
        latencyMs: 2,
      },
      relayServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbr:21119',
        latencyMs: 3,
      },
      gatewayProbe: null,
      localServer: {
        available: true,
        source: 'docker',
        idServerUrl: 'ws://hbbs:21118',
        relayServerUrl: 'ws://hbbr:21119',
        idLatencyMs: 2,
        relayLatencyMs: 3,
        publicKeyReadable: true,
        serverPublicKey: OTHER_KEY,
      },
    });
    mockUpdateSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });

    const view = render(React.createElement(WebClientSettingsPage));
    await waitFor(() => {
      const keyInput = view.container.querySelector(
        '#fServerPublicKey',
      ) as HTMLInputElement;
      expect(keyInput?.value).toBe(MASKED_KEY);
    });
    // Must stay in External mode and preserve VALID_KEY rather than adopting OTHER_KEY
    fireEvent.click(view.getByText('Save'));
    await waitFor(() => {
      expect(mockUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({ serverPublicKey: VALID_KEY }),
      );
    });
  });

  test('renders master enable switch inside Console Gateway node and avoids hardcoded 21118/21119 labels', async () => {
    mockGetSettings.mockResolvedValueOnce({
      enabled: false,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'wss://id.custom.example/ws/id',
      relayServerUrl: 'wss://relay.custom.example/ws/relay',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: false,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'error',
        code: 'connection_refused',
        url: 'wss://id.custom.example/ws/id',
        latencyMs: null,
      },
      relayServer: {
        status: 'unconfigured',
        code: 'unconfigured',
        url: '',
        latencyMs: null,
      },
      gatewayProbe: null,
    });

    const rectSpy = jest
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 960,
        bottom: 240,
        width: 960,
        height: 240,
        toJSON: () => ({}),
      } as DOMRect);

    try {
      const view = render(React.createElement(WebClientSettingsPage));
      await waitFor(() => {
        const sw = view.container.querySelector('#masterWebClientSwitch');
        expect(sw).toBeTruthy();
        expect(sw?.getAttribute('aria-checked')).toBe('false');
      });

      // Custom URL wire label actually renders when stage bounds are non-zero,
      // while hardcoded default port chips must never appear on custom URLs.
      expect(
        view.getAllByText('wss://id.custom.example/ws/id').length,
      ).toBeGreaterThanOrEqual(1);
      expect(view.queryByText('21118')).toBeNull();
      expect(view.queryByText('21119')).toBeNull();

      // Toggling inline switch inside Console Gateway node flips enabled state.
      const sw = view.container.querySelector('#masterWebClientSwitch');
      expect(sw).toBeTruthy();
      if (sw) {
        fireEvent.click(sw);
        expect(sw.getAttribute('aria-checked')).toBe('true');
      }

      // Relay tab renders Controlled Relay nodes (hbbs/hbbr) without WebRTC STUN / TURN.
      expect(view.getByText('hbbs · ID & Key')).toBeTruthy();
      expect(view.getByText('hbbr · Relay')).toBeTruthy();
      expect(view.queryByText('STUN / TURN')).toBeNull();

      // Switching to WebRTC tab renders pure P2P topology (Browser, Peer, STUN / TURN) without Relay nodes.
      fireEvent.click(view.getByRole('tab', { name: /WebRTC/i }));
      expect(view.getByText('STUN / TURN')).toBeTruthy();
      expect(view.queryByText('hbbs · ID & Key')).toBeNull();
      expect(view.queryByText('hbbr · Relay')).toBeNull();
      expect(view.queryByText('Console Gateway')).toBeNull();
    } finally {
      rectSpy.mockRestore();
    }
  });

  test('keeps Console, hbbs, and hbbr nodes out of error state on path-only reachability failures', async () => {
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'wss://id.unreachable.example/ws/id',
      relayServerUrl: 'wss://relay.unreachable.example/ws/relay',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: false,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'error',
        code: 'dns_not_found',
        url: 'wss://id.unreachable.example/ws/id',
        latencyMs: null,
      },
      relayServer: {
        status: 'error',
        code: 'connection_refused',
        url: 'wss://relay.unreachable.example/ws/relay',
        latencyMs: null,
      },
      gatewayProbe: {
        gatewayPath: '/api/web-client/socket',
        ticket: 'probe-tok',
        expiresAt: '2026-12-04T08:05:00.000Z',
      },
    });
    mockProbeGateway.mockResolvedValue({
      status: 'error',
      code: 'upgrade_failed',
      latencyMs: null,
    });

    const view = render(React.createElement(WebClientSettingsPage));
    await waitFor(() => {
      expect(mockProbeGateway).toHaveBeenCalledTimes(1);
      expect(view.getByText('Route Blocked')).toBeTruthy();
      expect(view.getByText(/WebSocket Upgrade failed/)).toBeTruthy();
    });

    // Reverse-proxy & upstream network failures belong to wires, not node cards.
    expect(view.container.querySelectorAll('.nodeStateError').length).toBe(0);
    expect(view.container.querySelectorAll('.nodeErrorBadge').length).toBe(0);
  });

  test('never silently replaces an accepted public key when later local discovery rotates keys', async () => {
    const ROTATED_KEY = Buffer.alloc(32, 9).toString('base64');
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings
      .mockResolvedValueOnce({
        checkedAt: '2026-12-04T08:00:00.000Z',
        origin: {
          status: 'ok',
          effectiveOrigins: ['https://console.example.com'],
          inherited: false,
          siteFrontendOrigin: 'https://console.example.com',
        },
        publicKey: { status: 'ok' },
        idServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbs:21118',
          latencyMs: 2,
        },
        relayServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbr:21119',
          latencyMs: 3,
        },
        gatewayProbe: null,
        localServer: {
          available: true,
          source: 'docker',
          idServerUrl: 'ws://hbbs:21118',
          relayServerUrl: 'ws://hbbr:21119',
          idLatencyMs: 2,
          relayLatencyMs: 3,
          publicKeyReadable: true,
          serverPublicKey: VALID_KEY,
        },
      })
      .mockResolvedValue({
        checkedAt: '2026-12-04T08:01:00.000Z',
        origin: {
          status: 'ok',
          effectiveOrigins: ['https://console.example.com'],
          inherited: false,
          siteFrontendOrigin: 'https://console.example.com',
        },
        publicKey: { status: 'ok' },
        idServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbs:21118',
          latencyMs: 2,
        },
        relayServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbr:21119',
          latencyMs: 3,
        },
        gatewayProbe: null,
        localServer: {
          available: true,
          source: 'docker',
          idServerUrl: 'ws://hbbs:21118',
          relayServerUrl: 'ws://hbbr:21119',
          idLatencyMs: 2,
          relayLatencyMs: 3,
          publicKeyReadable: true,
          serverPublicKey: ROTATED_KEY,
        },
      });
    mockUpdateSettings.mockResolvedValue({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });

    const { result } = renderHook(() => useWebClientSettings());
    await waitFor(() => {
      expect(result.current.isLocalMode).toBe(true);
      expect(result.current.effServers.serverPublicKey).toBe(VALID_KEY);
    });

    // Connectivity probe detects rotated key B; accepted key A must remain unchanged.
    await act(async () => {
      await result.current.runProbe({ discoverLocal: true });
    });
    expect(result.current.discoveredKeyMismatch).toBe(true);
    expect(result.current.effServers.serverPublicKey).toBe(VALID_KEY);

    await act(async () => {
      await result.current.handleSave();
    });
    expect(mockUpdateSettings).toHaveBeenCalledWith(
      expect.objectContaining({ serverPublicKey: VALID_KEY }),
    );

    // Explicit adoption updates the draft to the newly discovered key.
    act(() => {
      result.current.handleAdoptDiscoveredKey();
    });
    expect(result.current.effServers.serverPublicKey).toBe(ROTATED_KEY);
    expect(result.current.discoveredKeyMismatch).toBe(false);
  });

  test('preserves concurrent ICE/key edits during save and clears stale site origin when probe returns empty', async () => {
    const NEW_KEY = Buffer.alloc(32, 8).toString('base64');
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: '',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings
      .mockResolvedValueOnce({
        checkedAt: '2026-12-04T08:00:00.000Z',
        origin: {
          status: 'ok',
          effectiveOrigins: ['https://console.example.com'],
          inherited: true,
          siteFrontendOrigin: 'https://console.example.com',
        },
        publicKey: { status: 'ok' },
        idServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbs:21118',
          latencyMs: 2,
        },
        relayServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbr:21119',
          latencyMs: 3,
        },
        gatewayProbe: null,
      })
      .mockResolvedValueOnce({
        checkedAt: '2026-12-04T08:01:00.000Z',
        origin: {
          status: 'unconfigured',
          effectiveOrigins: [],
          inherited: false,
          siteFrontendOrigin: '',
        },
        publicKey: { status: 'ok' },
        idServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbs:21118',
          latencyMs: 2,
        },
        relayServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbr:21119',
          latencyMs: 3,
        },
        gatewayProbe: null,
      });

    let resolveSave!: (value: API.WebClientSettings) => void;
    mockUpdateSettings.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );

    const { result } = renderHook(() => useWebClientSettings());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.siteFrontendOrigin).toBe(
        'https://console.example.com',
      );
    });

    // Probe reports cleared siteFrontendOrigin -> must clear stale origin immediately.
    await act(async () => {
      await result.current.runProbe({ discoverLocal: false });
    });
    expect(result.current.siteFrontendOrigin).toBe('');

    // Start save, then concurrently edit ICE text and key input while save is in flight.
    act(() => {
      result.current.setDraft((prev) => ({ ...prev, enabled: false }));
    });
    let pendingSave!: Promise<void>;
    act(() => {
      pendingSave = result.current.handleSave();
    });
    act(() => {
      result.current.setDraft((prev) => ({
        ...prev,
        iceServers: 'stun:new.example.com:3478',
      }));
      result.current.handleKeyChange(NEW_KEY);
    });
    await act(async () => {
      resolveSave({
        enabled: false,
        allowedOrigin: '',
        idServerUrl: 'ws://hbbs:21118',
        relayServerUrl: 'ws://hbbr:21119',
        serverPublicKey: VALID_KEY,
        idUpstreamUrl: '',
        relayUpstreamUrl: '',
        siteFrontendOrigin: '',
      });
      await pendingSave;
    });

    expect(result.current.draft.iceServers).toBe('stun:new.example.com:3478');
    expect(result.current.editingKey).toBe(true);
    expect(result.current.keyDraftInput).toBe(NEW_KEY);
  });

  test('falls back to scrollIntoView on narrow screens and queries server-side device search', async () => {
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: false,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbs:21118',
        latencyMs: 2,
      },
      relayServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbr:21119',
        latencyMs: 3,
      },
      gatewayProbe: null,
    });

    const view = render(React.createElement(WebClientSettingsPage));
    await waitFor(() => {
      expect(view.getByText('hbbs · ID & Key')).toBeTruthy();
    });

    // When scrollPane is non-scrollable (mobile auto height), clicking a node calls scrollIntoView.
    const serversSection = document.getElementById('grp-servers');
    expect(serversSection).toBeTruthy();
    const scrollIntoViewMock = jest.fn();
    if (serversSection) {
      serversSection.scrollIntoView = scrollIntoViewMock;
    }
    fireEvent.click(view.getByLabelText('hbbs · ID & Key'));
    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    });

    // Server-side search queries beyond the initial 50 devices.
    const initialDevice: API.DeviceItem = {
      guid: 'guid-init',
      id: '111222333',
      status: 1,
      is_online: true,
      info: { device_name: 'Initial-Host-1' },
    } as API.DeviceItem;
    const remoteDevice: API.DeviceItem = {
      guid: 'guid-999',
      id: '999888777',
      status: 1,
      is_online: true,
      info: { device_name: 'Lab-Host-999' },
    } as API.DeviceItem;
    mockGetDevices.mockImplementation(async (params) => {
      if (params?.device_name === 'Lab-Host-999') {
        return { data: [remoteDevice], total: 1 };
      }
      if (params?.id) {
        return { data: [], total: 0 };
      }
      return { data: [initialDevice], total: 1 };
    });

    const { result } = renderHook(() => useWebClientSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.devices.some((d) => d.guid === 'guid-999')).toBe(
      false,
    );
    act(() => {
      result.current.handleSearchDevices('Lab-Host-999');
    });
    await waitFor(() => {
      expect(mockGetDevices).toHaveBeenCalledWith(
        expect.objectContaining({ device_name: 'Lab-Host-999' }),
        expect.anything(),
      );
      expect(result.current.devices.some((d) => d.guid === 'guid-999')).toBe(
        true,
      );
    });
  });

  test('continues paginating disjoint ID and hostname device search streams beyond page 1', async () => {
    const makeItems = (prefix: string, start: number, count: number) =>
      Array.from({ length: count }, (_, idx) => ({
        guid: `${prefix}-guid-${start + idx}`,
        id: `${prefix === 'id' ? '1' : '2'}${String(start + idx).padStart(8, '0')}`,
        status: 1,
        is_online: true,
        info: { device_name: `${prefix}-host-${start + idx}` },
      })) as API.DeviceItem[];

    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: false,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbs:21118',
        latencyMs: 2,
      },
      relayServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbr:21119',
        latencyMs: 3,
      },
      gatewayProbe: null,
    });
    mockGetDevices.mockImplementation(async (params) => {
      if (params?.id) {
        const page = params.current ?? 1;
        return {
          data: makeItems('id', (page - 1) * 50, 50),
          total: 100,
        };
      }
      if (params?.device_name) {
        const page = params.current ?? 1;
        return {
          data: makeItems('name', (page - 1) * 50, 50),
          total: 100,
        };
      }
      return { data: [], total: 0 };
    });

    const { result } = renderHook(() => useWebClientSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    // Page 1 returns 50 ID matches + 50 disjoint name matches = 100 merged items,
    // with 50 remaining in each stream (200 total across both streams).
    act(() => {
      result.current.handleSearchDevices('100');
    });
    await waitFor(() => {
      expect(result.current.devices.length).toBe(100);
    });

    // Scrolling near bottom must load page 2 for both streams -> 200 total items.
    act(() => {
      result.current.handleDevicePopupScroll({
        currentTarget: {
          scrollTop: 980,
          offsetHeight: 200,
          scrollHeight: 1180,
        },
      } as Parameters<typeof result.current.handleDevicePopupScroll>[0]);
    });
    await waitFor(() => {
      expect(result.current.devices.length).toBe(200);
    });
  });

  test('shows discovered key mismatch on reload, clears stale probe on origin edit or failed retest, and retries failed device pages', async () => {
    const KEY_B = Buffer.alloc(32, 9).toString('base64');
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings
      .mockResolvedValueOnce({
        checkedAt: '2026-12-05T08:00:00.000Z',
        origin: {
          status: 'ok',
          effectiveOrigins: ['https://console.example.com'],
          inherited: false,
          siteFrontendOrigin: 'https://console.example.com',
        },
        publicKey: { status: 'ok' },
        idServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbs:21118',
          latencyMs: 2,
        },
        relayServer: {
          status: 'ok',
          code: 'ok',
          url: 'ws://hbbr:21119',
          latencyMs: 3,
        },
        localServer: {
          available: true,
          source: 'docker',
          idServerUrl: 'ws://hbbs:21118',
          relayServerUrl: 'ws://hbbr:21119',
          idLatencyMs: 2,
          relayLatencyMs: 3,
          publicKeyReadable: true,
          serverPublicKey: KEY_B,
        },
        device: {
          found: true,
          uuid: 'dev-1',
          id: '100000001',
          authorized: true,
          deviceStatus: 'ACTIVE',
          consoleOnline: true,
          lastOnline: new Date().toISOString(),
          hbbsStatus: 'online',
          hbbsStatusSource: 'matched',
          version: '1.5.2',
          webrtcCapable: true,
        },
        gatewayProbe: {
          gatewayPath: '/api/web-client/socket',
          ticket: 'probe-ticket-1',
          expiresAt: '2026-12-05T08:00:15.000Z',
        },
      })
      .mockRejectedValueOnce(new Error('network down'));

    let page2Attempts = 0;
    mockGetDevices.mockImplementation(async (params) => {
      if (params?.current === 2) {
        page2Attempts += 1;
        if (page2Attempts === 1) throw new Error('temporary 503');
        return {
          data: [
            {
              guid: 'dev-2',
              id: '100000002',
              status: 1,
              is_online: true,
              info: { device_name: 'Host-2' },
            } as API.DeviceItem,
          ],
          total: 51,
        };
      }
      return {
        data: [
          {
            guid: 'dev-1',
            id: '100000001',
            status: 1,
            is_online: true,
            info: { device_name: 'Host-1' },
          } as API.DeviceItem,
        ],
        total: 51,
      };
    });

    const { result } = renderHook(() => useWebClientSettings());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.discoveredKeyMismatch).toBe(true);
    });
    // Reload with matching endpoints + changed key stays in local mode without overwriting VALID_KEY.
    expect(result.current.isLocalMode).toBe(true);
    expect(result.current.effServers.serverPublicKey).toBe(VALID_KEY);
    expect(result.current.isDirty).toBe(false);
    expect(result.current.deviceEval.allReady).toBe(true);

    // Editing origins must clear stale gateway probe result.
    act(() => {
      result.current.handleRemoveOrigin(0);
    });
    expect(result.current.gatewayProbe).toBeUndefined();

    // Failed retest must stop presenting stale device readiness.
    await act(async () => {
      await result.current.runProbe({
        discoverLocal: false,
        deviceUuid: 'dev-1',
      });
    });
    expect(result.current.deviceEval.allReady).toBe(false);

    // Failed page 2 must stay retryable on next scroll.
    const scrollBottomEvent = {
      currentTarget: { scrollTop: 980, offsetHeight: 200, scrollHeight: 1180 },
    } as Parameters<typeof result.current.handleDevicePopupScroll>[0];
    act(() => {
      result.current.handleDevicePopupScroll(scrollBottomEvent);
    });
    await waitFor(() => expect(page2Attempts).toBe(1));
    await waitFor(() => expect(result.current.devicesLoading).toBe(false));
    act(() => {
      result.current.handleDevicePopupScroll(scrollBottomEvent);
    });
    await waitFor(() => {
      expect(page2Attempts).toBe(2);
      expect(result.current.devices.some((d) => d.guid === 'dev-2')).toBe(true);
    });
  });

  test('toggles site-wide WebRTC P2P switch and persists validated ICE servers to Console backend', async () => {
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      webrtcEnabled: false,
      iceServers: '',
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-04T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: false,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbs:21118',
        latencyMs: 2,
      },
      relayServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbr:21119',
        latencyMs: 3,
      },
      gatewayProbe: null,
    });
    mockUpdateSettings.mockResolvedValueOnce({
      enabled: true,
      webrtcEnabled: true,
      iceServers:
        'stun:stun.example.com:3478\nturn:turn.example.com:3478 user pass',
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });

    const view = render(React.createElement(WebClientSettingsPage));
    await waitFor(() => {
      expect(
        view.container
          .querySelector('#masterWebClientSwitch')
          ?.getAttribute('aria-checked'),
      ).toBe('true');
    });

    // Invalid ICE syntax blocks Save even when Web Client master switch is off.
    // Master switch lives on the Relay topology node, so disable it there first.
    const masterSwitchOff = view.container.querySelector(
      '#masterWebClientSwitch',
    );
    expect(masterSwitchOff).toBeTruthy();
    if (masterSwitchOff) {
      fireEvent.click(masterSwitchOff);
      expect(masterSwitchOff.getAttribute('aria-checked')).toBe('false');
    }

    fireEvent.click(view.getByText('WebRTC P2P Acceleration'));
    const rtcSwitch = view.container.querySelector('#fWebRtcEnabled');
    expect(rtcSwitch).toBeTruthy();
    if (rtcSwitch) fireEvent.click(rtcSwitch);

    const iceInput = view.container.querySelector(
      '#fIceServers',
    ) as HTMLTextAreaElement;
    for (const invalidIce of [
      'https://not-ice.example',
      'turn:turn.example.com:3478 useronly',
      'stun://bad.example.com:3478',
    ]) {
      fireEvent.change(iceInput, { target: { value: invalidIce } });
      fireEvent.click(view.getByText('Save'));
      expect(mockUpdateSettings).not.toHaveBeenCalled();
    }

    // 16 individually valid TURN entries exceeding backend 8192-char DTO cap
    // show the concrete length error during editing and block Save.
    const oversizedIce = Array.from(
      { length: 16 },
      () => `turn:turn.example.com:3478 ${'u'.repeat(256)} ${'p'.repeat(256)}`,
    ).join('\n');
    fireEvent.change(iceInput, { target: { value: oversizedIce } });
    expect(view.getByText('Exceeds 8192 chars')).toBeTruthy();
    expect(
      view.getByText('ICE server list must not exceed 8192 characters'),
    ).toBeTruthy();
    fireEvent.click(view.getByText('Save'));
    expect(mockUpdateSettings).not.toHaveBeenCalled();

    // 17 valid short entries show the concrete count error and block Save.
    const tooManyIce = Array.from(
      { length: 17 },
      (_, idx) => `stun:stun${idx}.example.com:3478`,
    ).join('\n');
    fireEvent.change(iceInput, { target: { value: tooManyIce } });
    expect(view.getByText('Exceeds 16 entries')).toBeTruthy();
    expect(
      view.getByText('ICE server list allows at most 16 entries'),
    ).toBeTruthy();
    fireEvent.click(view.getByText('Save'));
    expect(mockUpdateSettings).not.toHaveBeenCalled();

    // Re-enable master switch on Relay tab before verifying valid save.
    fireEvent.click(view.getByRole('tab', { name: /Controlled Relay/i }));
    const masterSwitchOn = view.container.querySelector(
      '#masterWebClientSwitch',
    );
    expect(masterSwitchOn).toBeTruthy();
    if (masterSwitchOn) {
      fireEvent.click(masterSwitchOn);
      expect(masterSwitchOn.getAttribute('aria-checked')).toBe('true');
    }
    fireEvent.click(view.getByText('WebRTC P2P Acceleration'));

    // Valid STUN + TURN saves cleanly with webrtcEnabled=true
    const iceInputAgain = view.container.querySelector(
      '#fIceServers',
    ) as HTMLTextAreaElement;
    fireEvent.change(iceInputAgain, {
      target: {
        value:
          'stun:stun.example.com:3478\nturn:turn.example.com:3478 user pass',
      },
    });
    fireEvent.click(view.getByText('Save'));
    await waitFor(() => {
      expect(mockUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          webrtcEnabled: true,
          iceServers:
            'stun:stun.example.com:3478\nturn:turn.example.com:3478 user pass',
        }),
      );
    });
  });

  test('renders unified Permissions & Target Device in WebRTC tab and in-place peer selector on topology node', async () => {
    mockGetSettings.mockResolvedValueOnce({
      enabled: true,
      webrtcEnabled: true,
      iceServers: '',
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://hbbs:21118',
      relayServerUrl: 'ws://hbbr:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    });
    mockGetDevices.mockResolvedValueOnce({
      data: [
        {
          guid: 'dev-rtc-1',
          id: '283818172',
          status: 1,
          is_online: true,
          info: { device_name: 'yardbirds', version: '1.5.3' },
        } as API.DeviceItem,
      ],
      total: 1,
    });
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-06T10:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: false,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbs:21118',
        latencyMs: 1,
      },
      relayServer: {
        status: 'ok',
        code: 'ok',
        url: 'ws://hbbr:21119',
        latencyMs: 2,
      },
      gatewayProbe: null,
      viewer: {
        canConnect: false,
        canFileTransfer: false,
        canManageRoles: true,
      },
      device: {
        found: true,
        uuid: 'dev-rtc-1',
        id: '283818172',
        authorized: false,
        deviceStatus: 'ACTIVE',
        consoleOnline: true,
        lastOnline: '2026-12-06T10:00:00.000Z',
        hbbsStatus: 'online',
        hbbsStatusSource: 'matched',
        version: '1.5.3',
        webrtcCapable: true,
      },
    });

    const view = render(React.createElement(WebClientSettingsPage));
    await waitFor(() => {
      expect(view.getByLabelText('Select Target Device')).toBeTruthy();
    });

    fireEvent.click(view.getByText('WebRTC P2P Acceleration'));
    await waitFor(() => {
      expect(view.container.querySelector('#grp-rtc-access')).toBeTruthy();
    });
    expect(view.getByText('Permissions & Target Device')).toBeTruthy();
    expect(view.getByText(/WebRTC P2P: Requires Web Control/)).toBeTruthy();
    expect(view.getByText('Edit in Role Management ›')).toBeTruthy();
    expect(view.getByLabelText('Target Device Diagnostics')).toBeTruthy();
    expect(view.getByText('Peer & Signaling')).toBeTruthy();
    expect(view.getByText('Client Version')).toBeTruthy();
    expect(view.getByText('Expected Route')).toBeTruthy();
  });

  test('clears stale P2P probe result on config edits, key changes, and Save (including aborting in-flight probe)', async () => {
    const NEW_KEY = Buffer.alloc(32, 11).toString('base64');
    const savedConfig: API.WebClientSettings = {
      enabled: true,
      webrtcEnabled: true,
      iceServers: '',
      allowedOrigin: 'https://console.example.com',
      idServerUrl: 'ws://old-id.example:21118',
      relayServerUrl: 'ws://old-relay.example:21119',
      serverPublicKey: VALID_KEY,
      idUpstreamUrl: '',
      relayUpstreamUrl: '',
      siteFrontendOrigin: 'https://console.example.com',
    };
    const okP2pResult: import('@/features/web-client/core/p2p-probe').P2pHandshakeProbeResult =
      {
        status: 'ok',
        code: 'ok',
        totalLatencyMs: 220,
        answerLatencyMs: 45,
        peerVersion: '1.5.3',
        localIceCount: 3,
        remoteIceCount: 3,
        candidateType: 'host',
        protocol: 'udp',
        remoteAddress: '10.144.144.10',
        iceServerUsage: 'none',
        direct: {
          mode: 'direct',
          status: 'ok',
          code: 'ok',
          latencyMs: 120,
          candidateType: 'host',
          protocol: 'udp',
          remoteAddress: '10.144.144.10',
          iceServerUsage: 'none',
        },
        nat: {
          mode: 'nat',
          status: 'ok',
          code: 'ok',
          latencyMs: 210,
          candidateType: 'srflx',
          protocol: 'udp',
          remoteAddress: '198.51.100.2',
          iceServerUsage: 'stun',
        },
      };

    mockGetSettings.mockResolvedValueOnce(savedConfig);
    mockProbeSettings.mockResolvedValue({
      checkedAt: '2026-12-07T08:00:00.000Z',
      origin: {
        status: 'ok',
        effectiveOrigins: ['https://console.example.com'],
        inherited: false,
        siteFrontendOrigin: 'https://console.example.com',
      },
      publicKey: { status: 'ok' },
      idServer: {
        status: 'ok',
        code: 'ok',
        url: savedConfig.idServerUrl,
        latencyMs: 2,
      },
      relayServer: {
        status: 'ok',
        code: 'ok',
        url: savedConfig.relayServerUrl,
        latencyMs: 3,
      },
      gatewayProbe: null,
      viewer: {
        canConnect: true,
        canFileTransfer: true,
        canManageRoles: true,
      },
      device: {
        found: true,
        uuid: 'dev-1',
        id: '842910331',
        authorized: true,
        deviceStatus: 'ACTIVE',
        consoleOnline: true,
        lastOnline: '2026-12-07T07:59:55.000Z',
        hbbsStatus: 'online',
        version: '1.5.3',
        webrtcCapable: true,
      },
    });
    mockUpdateSettings.mockResolvedValue(savedConfig);
    mockProbeWebRtcHandshake.mockResolvedValue(okP2pResult);

    const { result } = renderHook(() => useWebClientSettings());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.selectedDeviceItem?.id).toBe('842910331');
    });

    // 1. Live P2P probe succeeds, then saving config immediately clears it.
    await act(async () => {
      await result.current.runP2pProbe();
    });
    expect(result.current.p2pProbe?.status).toBe('ok');

    await act(async () => {
      await result.current.handleSave();
    });
    expect(result.current.p2pProbe).toBeUndefined();

    // 2. Editing server URL clears previous P2P probe result immediately.
    await act(async () => {
      await result.current.runP2pProbe();
    });
    expect(result.current.p2pProbe?.status).toBe('ok');

    act(() => {
      result.current.setDraft((prev) => ({
        ...prev,
        idServerUrl: 'ws://new-id.example:21118',
      }));
    });
    expect(result.current.p2pProbe).toBeUndefined();

    // 3. Editing server public key clears previous P2P probe result immediately.
    await act(async () => {
      await result.current.runP2pProbe();
    });
    expect(result.current.p2pProbe?.status).toBe('ok');

    act(() => {
      result.current.handleKeyChange(NEW_KEY);
    });
    expect(result.current.p2pProbe).toBeUndefined();

    // 4. Saving while a P2P probe is in flight aborts it and discards late results.
    let resolveDeferred!: (
      value: import('@/features/web-client/core/p2p-probe').P2pHandshakeProbeResult,
    ) => void;
    let capturedSignal: AbortSignal | undefined;
    mockProbeWebRtcHandshake.mockImplementationOnce(
      (options) =>
        new Promise((resolve) => {
          capturedSignal = options.signal;
          resolveDeferred = resolve;
        }),
    );

    let pendingProbe!: Promise<void>;
    act(() => {
      pendingProbe = result.current.runP2pProbe();
    });
    await waitFor(() => {
      expect(result.current.p2pProbing).toBe(true);
    });
    await act(async () => {
      await result.current.handleSave();
    });
    expect(capturedSignal?.aborted).toBe(true);
    expect(result.current.p2pProbing).toBe(false);
    expect(result.current.p2pProbe).toBeUndefined();

    await act(async () => {
      resolveDeferred(okP2pResult);
      await pendingProbe;
    });
    expect(result.current.p2pProbe).toBeUndefined();
  });
});
