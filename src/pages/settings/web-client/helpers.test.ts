/** @jest-environment node */
import { describe, expect, test } from '@jest/globals';
import {
  buildInitialOrigins,
  evaluateTargetDevice,
  getLoopbackPresetOrigins,
  isValidServerPublicKey,
  isValidWsUrl,
  maskServerPublicKey,
  normalizeOriginEntry,
  parseSemverWebRtcCapable,
  resolveEffectiveOrigins,
} from './helpers';
import { computeUnifiedTopologyGeom } from './topologyGeom';

const VALID_KEY = Buffer.alloc(32, 7).toString('base64');

describe('web-client settings helpers', () => {
  test('masks server public key to leading 4 + fixed dots + trailing 4 (length-independent)', () => {
    expect(maskServerPublicKey('')).toBe('');
    expect(maskServerPublicKey('short')).toBe('••••••••');
    const masked = maskServerPublicKey(VALID_KEY);
    expect(masked).toBe(
      `${VALID_KEY.slice(0, 4)}••••••••${VALID_KEY.slice(-4)}`,
    );
    // Fixed 8 privacy bullets regardless of original length
    expect(masked.length).toBe(16);
  });

  test('validates ws/wss URLs, origins, and canonical 32-byte keys', () => {
    expect(isValidWsUrl('ws://hbbs:21118')).toBe(true);
    expect(isValidWsUrl('wss://id.example.com/ws/id')).toBe(true);
    expect(isValidWsUrl('https://id.example.com')).toBe(false);
    expect(isValidWsUrl('ws://user:pass@hbbs:21118')).toBe(false);

    expect(normalizeOriginEntry('https://console.example.com/')).toBe(
      'https://console.example.com',
    );
    expect(normalizeOriginEntry('http://localhost:21114')).toBe(
      'http://localhost:21114',
    );
    expect(normalizeOriginEntry('http://127.0.0.1:21114')).toBe(
      'http://127.0.0.1:21114',
    );
    expect(normalizeOriginEntry('http://192.168.1.10:21114')).toBeNull();
    expect(normalizeOriginEntry('https://console.example.com/path')).toBeNull();

    expect(isValidServerPublicKey(VALID_KEY)).toBe(true);
    expect(isValidServerPublicKey(`  ${VALID_KEY}\n`)).toBe(true);
    expect(isValidServerPublicKey('not-a-key')).toBe(false);
  });

  test('Option A origin initialization: inherits site URL on HTTPS, auto-prefills exact port on loopback first visit', () => {
    expect(
      buildInitialOrigins(
        false,
        '',
        'https://console.example.com',
        'https://console.example.com',
      ),
    ).toEqual([]);

    expect(buildInitialOrigins(false, '', '', 'http://localhost:8080')).toEqual(
      ['http://localhost:8080', 'http://127.0.0.1:8080'],
    );

    expect(buildInitialOrigins(false, '', '', 'http://127.0.0.1')).toEqual([
      'http://localhost',
      'http://127.0.0.1',
    ]);

    expect(buildInitialOrigins(false, '', '', 'http://[::1]:8080')).toEqual([
      'http://localhost:8080',
      'http://127.0.0.1:8080',
      'http://[::1]:8080',
    ]);

    expect(getLoopbackPresetOrigins('http://dev.localhost:9000')).toEqual([
      'http://localhost:9000',
      'http://127.0.0.1:9000',
      'http://dev.localhost:9000',
    ]);

    expect(
      buildInitialOrigins(
        true,
        'https://a.example.com\nhttps://b.example.com',
        'https://console.example.com',
        'http://localhost:21114',
      ),
    ).toEqual(['https://a.example.com', 'https://b.example.com']);

    expect(getLoopbackPresetOrigins('http://localhost:9000')).toEqual([
      'http://localhost:9000',
      'http://127.0.0.1:9000',
    ]);
    expect(getLoopbackPresetOrigins('https://console.example.com')).toEqual([
      'http://localhost:21114',
      'http://127.0.0.1:21114',
    ]);
  });

  test('resolves inherited vs custom origin lists', () => {
    expect(
      resolveEffectiveOrigins([], 'https://console.example.com/app'),
    ).toEqual({
      origins: ['https://console.example.com'],
      inherited: true,
      valid: true,
    });

    expect(
      resolveEffectiveOrigins(
        ['https://console.example.com', 'http://localhost:21114'],
        'https://console.example.com',
      ),
    ).toEqual({
      origins: ['https://console.example.com', 'http://localhost:21114'],
      inherited: false,
      valid: true,
    });
  });

  test('evaluates 4-factor target device readiness and WebRTC version capability', () => {
    expect(parseSemverWebRtcCapable('1.5.0')).toBe(true);
    expect(parseSemverWebRtcCapable('1.5.2-1')).toBe(true);
    expect(parseSemverWebRtcCapable('1.4.9')).toBe(false);

    const ready = evaluateTargetDevice(
      {
        found: true,
        uuid: 'u1',
        id: '123456789',
        authorized: true,
        deviceStatus: 'ACTIVE',
        consoleOnline: true,
        lastOnline: new Date().toISOString(),
        hbbsStatus: 'online',
        version: '1.5.2',
        webrtcCapable: true,
      },
      undefined,
      true,
    );
    expect(ready.allReady).toBe(true);
    expect(ready.passed).toBe(4);
    expect(ready.webrtcCapable).toBe(true);

    const blocked = evaluateTargetDevice(
      {
        found: true,
        uuid: 'u2',
        id: '987654321',
        authorized: false,
        deviceStatus: 'DUPLICATE',
        consoleOnline: false,
        lastOnline: null,
        hbbsStatus: 'banned',
        version: '1.3.9',
        webrtcCapable: false,
      },
      undefined,
      false,
    );
    expect(blocked.allReady).toBe(false);
    expect(blocked.passed).toBe(0);
    expect(blocked.firstBlockerKey).toBe('deviceCheck.noConnectPerm');
    expect(blocked.webrtcCapable).toBe(false);

    // Unavailable hbbs stays non-blocking, but passed only counts confirmed ok checks (3/4).
    const noHbbs = evaluateTargetDevice(
      {
        found: true,
        uuid: 'u3',
        id: '111222333',
        authorized: true,
        deviceStatus: 'ACTIVE',
        consoleOnline: true,
        lastOnline: new Date().toISOString(),
        hbbsStatus: 'unavailable',
        hbbsStatusSource: 'mismatched',
        version: '1.5.0',
        webrtcCapable: true,
      },
      undefined,
      true,
    );
    expect(noHbbs.allReady).toBe(true);
    expect(noHbbs.passed).toBe(3);
    expect(noHbbs.checks.find((c) => c.key === 'hbbs')?.detailKey).toBe(
      'deviceCheck.hbbsMismatched',
    );

    // Without a matching device probe, access remains unverified rather than assuming scope.
    const unprobed = evaluateTargetDevice(
      undefined,
      {
        guid: 'u4',
        id: '444555666',
        status: 1,
        is_online: true,
      } as API.DeviceItem,
      true,
    );
    expect(unprobed.allReady).toBe(false);
    expect(unprobed.passed).toBe(2);
    expect(unprobed.firstBlockerKey).toBe('deviceCheck.unverified');

    // Missing viewer connect permission must fail access even if device reports authorized.
    const noViewerPerm = evaluateTargetDevice(
      {
        found: true,
        uuid: 'u5',
        id: '555666777',
        authorized: true,
        deviceStatus: 'ACTIVE',
        consoleOnline: true,
        lastOnline: new Date().toISOString(),
        hbbsStatus: 'online',
        version: '1.5.2',
        webrtcCapable: true,
      },
      undefined,
      false,
    );
    expect(noViewerPerm.allReady).toBe(false);
    expect(noViewerPerm.passed).toBe(3);
    expect(noViewerPerm.checks[0]).toMatchObject({
      key: 'access',
      ok: false,
      tone: 'error',
      detailKey: 'deviceCheck.noConnectPerm',
    });
  });

  test('keeps peer links idle on disabled routes or pending device probes and marks broken only on confirmed failure', () => {
    const boxes: Record<
      string,
      { l: number; r: number; t: number; b: number; cx: number; cy: number }
    > = {
      'u-browser': { l: 0, r: 140, t: 80, b: 140, cx: 70, cy: 110 },
      'u-console': { l: 240, r: 400, t: 80, b: 140, cx: 320, cy: 110 },
      'u-hbbs': { l: 520, r: 680, t: 10, b: 70, cx: 600, cy: 40 },
      'u-hbbr': { l: 520, r: 680, t: 90, b: 150, cx: 600, cy: 120 },
      'u-ice': { l: 520, r: 680, t: 170, b: 230, cx: 600, cy: 200 },
      'u-peer': { l: 780, r: 920, t: 80, b: 140, cx: 850, cy: 110 },
    };
    const intl = {
      formatMessage: (d: { defaultMessage?: string; id: string }) =>
        d.defaultMessage ?? d.id,
    } as unknown as Parameters<typeof computeUnifiedTopologyGeom>[3];
    const statuses = {
      browser: 'ok' as const,
      browserSub: 'https://console.example.com',
      console: 'ok' as const,
      consoleSub: 'Enabled',
      gateway: 'ok' as const,
      gatewayChip: 'WS · 10ms',
      hbbsEdge: 'ok' as const,
      hbbsNode: 'ok' as const,
      hbbsSub: 'OK',
      hbbsUrlLabel: 'ws://hbbs:21118',
      hbbsUrlFull: 'ws://hbbs:21118',
      hbbr: 'ok' as const,
      hbbrNode: 'ok' as const,
      hbbrSub: 'OK',
      hbbrUrlLabel: 'ws://hbbr:21119',
      hbbrUrlFull: 'ws://hbbr:21119',
      peer: 'idle' as const,
      peerTitle: 'Peer',
      peerSub: 'Pending',
    };
    const pendingDevice = evaluateTargetDevice(
      undefined,
      {
        guid: 'p1',
        id: '100200300',
        status: 1,
        is_online: true,
      } as API.DeviceItem,
      true,
    );
    const pendingGeom = computeUnifiedTopologyGeom(
      (k) => boxes[k] ?? null,
      statuses,
      pendingDevice,
      intl,
      true,
      { enabled: false, iceValid: true, planned: true },
    );
    expect(pendingGeom?.paths.find((p) => p.id === 'sp')?.broken).toBe(false);
    expect(pendingGeom?.paths.find((p) => p.id === 'sp')?.styleKind).toBe(
      'dashed',
    );
    expect(pendingGeom?.paths.find((p) => p.id === 'rp')?.broken).toBe(false);
    expect(pendingGeom?.paths.find((p) => p.id === 'rp')?.styleKind).toBe(
      'dashed',
    );

    const failedDevice = evaluateTargetDevice(
      {
        found: true,
        uuid: 'p2',
        id: '100200301',
        authorized: false,
        deviceStatus: 'ACTIVE',
        consoleOnline: true,
        lastOnline: new Date().toISOString(),
        hbbsStatus: 'online',
        version: '1.5.2',
        webrtcCapable: true,
      },
      undefined,
      true,
    );
    // Disabled route stays idle (not broken) even when selected device has a failed check.
    const disabledGeom = computeUnifiedTopologyGeom(
      (k) => boxes[k] ?? null,
      statuses,
      failedDevice,
      intl,
      false,
      { enabled: false, iceValid: true, planned: true },
    );
    expect(disabledGeom?.paths.find((p) => p.id === 'sp')?.broken).toBe(false);
    expect(disabledGeom?.paths.find((p) => p.id === 'rp')?.broken).toBe(false);

    // Enabled route marks peer links broken on confirmed device failure.
    const enabledBrokenGeom = computeUnifiedTopologyGeom(
      (k) => boxes[k] ?? null,
      statuses,
      failedDevice,
      intl,
      true,
      { enabled: false, iceValid: true, planned: true },
    );
    expect(enabledBrokenGeom?.paths.find((p) => p.id === 'sp')?.broken).toBe(
      true,
    );
    expect(enabledBrokenGeom?.paths.find((p) => p.id === 'rp')?.broken).toBe(
      true,
    );
  });
});
