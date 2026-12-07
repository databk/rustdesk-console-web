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
  validateIceServersText,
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
      'relay',
    );
    expect(pendingGeom?.paths.map((p) => p.id)).toEqual([
      'bc',
      'cs',
      'cr',
      'sp',
      'rp',
    ]);
    expect(pendingGeom?.chips.map((c) => c.id)).toEqual(['chip-bc']);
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
      'relay',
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
      'relay',
    );
    expect(enabledBrokenGeom?.paths.find((p) => p.id === 'sp')?.broken).toBe(
      true,
    );
    expect(enabledBrokenGeom?.paths.find((p) => p.id === 'rp')?.broken).toBe(
      true,
    );
  });

  test('validateIceServersText enforces Chrome RTCPeerConnection URL & TURN credential rules', () => {
    expect(
      validateIceServersText(
        [
          'stun:stun.example.com',
          'stun:stun.example.com.:3478',
          'stun:192.0.2.1:3478',
          'stun:[2001:db8::1]:3478',
          'turn:turn.example.com:3478?transport=udp alice secret',
          'turns:[2001:db8::1]:5349?transport=tcp bob pass123',
        ].join('\n'),
      ),
    ).toEqual({ valid: true, count: 6 });

    for (const bad of [
      'stuns:example.com:5349',
      'turn:example.com:3478',
      'turn:example.com:3478 alice',
      'turns:example.com:5349',
      'stun:example.com:99999',
      'stun:example.com:0',
      'stun:example.com:abc',
      'stun:example.com/path',
      'stun://example.com:3478',
      'stun:999.0.0.1:3478',
      'stun:1.2:3478',
      'stun:[bad:::1]:3478',
      'stun:example.com:3478 alice secret',
    ]) {
      expect({ bad, res: validateIceServersText(bad) }).toEqual({
        bad,
        res: { valid: false, count: 1, reason: 'invalid_syntax' },
      });
    }
  });

  test('validateIceServersText enforces backend 8192-char total length and 16-entry boundaries', () => {
    const fullTurnLine = `turn:turn.example.com:3478 ${'u'.repeat(256)} ${'p'.repeat(256)}`;
    // 16 individually valid TURN entries exceeding the 8192-char DTO cap.
    const sixteenOversized = Array.from(
      { length: 16 },
      () => fullTurnLine,
    ).join('\n');
    expect(sixteenOversized.length).toBeGreaterThan(8192);
    expect(validateIceServersText(sixteenOversized)).toEqual({
      valid: false,
      count: 16,
      reason: 'too_long',
    });

    // Exact 8192-char boundary (15 full lines + 1 exact-fit 77-char line) is valid.
    const prefix15 = Array.from({ length: 15 }, () => fullTurnLine).join('\n');
    const tailExact = `turn:turn.example.com:3478 ${'u'.repeat(25)} ${'p'.repeat(24)}`;
    const exact8192 = `${prefix15}\n${tailExact}`;
    expect(exact8192.length).toBe(8192);
    expect(validateIceServersText(exact8192)).toEqual({
      valid: true,
      count: 16,
    });
    // Leading/trailing whitespace is trimmed before DTO submission.
    expect(validateIceServersText(`\n  ${exact8192}  \n`)).toEqual({
      valid: true,
      count: 16,
    });

    // Exact 8193-char boundary is rejected with reason 'too_long'.
    const over8193 = `${prefix15}\n${tailExact}p`;
    expect(over8193.length).toBe(8193);
    expect(validateIceServersText(over8193)).toEqual({
      valid: false,
      count: 16,
      reason: 'too_long',
    });

    // 17 valid short entries under 8192 chars are rejected with reason 'too_many'.
    const seventeenShort = Array.from(
      { length: 17 },
      (_, idx) => `stun:stun${idx}.example.com:3478`,
    ).join('\n');
    expect(seventeenShort.length).toBeLessThan(8192);
    expect(validateIceServersText(seventeenShort)).toEqual({
      valid: false,
      count: 17,
      reason: 'too_many',
    });
  });

  test('reports concrete WebRTC P2P topology status, permission block, and ICE probe diagnostics', () => {
    const boxes: Record<
      string,
      { l: number; r: number; t: number; b: number; cx: number; cy: number }
    > = {
      'u-browser': { l: 0, r: 140, t: 80, b: 140, cx: 70, cy: 110 },
      'u-console': { l: 240, r: 400, t: 80, b: 140, cx: 320, cy: 110 },
      'u-hbbs': { l: 520, r: 680, t: 10, b: 70, cx: 600, cy: 40 },
      'u-hbbr': { l: 520, r: 680, t: 90, b: 150, cx: 600, cy: 120 },
      'u-ice': { l: 520, r: 680, t: 170, b: 230, cx: 600, cy: 200 },
      'u-peer': { l: 780, r: 950, t: 80, b: 140, cx: 865, cy: 110 },
    };
    const intl = {
      formatMessage: (
        d: { defaultMessage?: string; id: string },
        vals?: Record<string, unknown>,
      ) =>
        (d.defaultMessage ?? d.id).replace(/\{(\w+)\}/g, (_, k) =>
          String(vals?.[k] ?? ''),
        ),
    } as unknown as Parameters<typeof computeUnifiedTopologyGeom>[3];
    const statuses = {
      browser: 'ok' as const,
      browserSub: 'console.example.com',
      console: 'ok' as const,
      consoleSub: 'Enabled',
      gateway: 'ok' as const,
      gatewayChip: 'WS · 5ms',
      hbbsEdge: 'ok' as const,
      hbbsNode: 'ok' as const,
      hbbsSub: 'OK 1ms · Key ✓',
      hbbsUrlLabel: 'ws://hbbs:21118',
      hbbsUrlFull: 'ws://hbbs:21118',
      hbbr: 'ok' as const,
      hbbrNode: 'ok' as const,
      hbbrSub: 'OK 2ms',
      hbbrUrlLabel: 'ws://hbbr:21119',
      hbbrUrlFull: 'ws://hbbr:21119',
      peer: 'ok' as const,
      peerTitle: 'Peer',
      peerSub: '4/4 Ready',
    };
    const readyPeer = evaluateTargetDevice(
      {
        found: true,
        uuid: 'p1',
        id: '283818172',
        authorized: true,
        deviceStatus: 'ACTIVE',
        consoleOnline: true,
        lastOnline: new Date().toISOString(),
        hbbsStatus: 'online',
        version: '1.5.3',
        webrtcCapable: true,
      },
      undefined,
      true,
    );

    // Verified NAT probe shows ready latency instead of misleading failure copy
    const verified = computeUnifiedTopologyGeom(
      (k) => boxes[k] ?? null,
      statuses,
      readyPeer,
      intl,
      true,
      {
        enabled: true,
        iceValid: true,
        planned: false,
        viewerCanConnect: true,
        iceProbe: {
          status: 'ok',
          code: 'ok',
          latencyMs: 38,
          candidates: { host: true, srflx: true, relay: false },
          serverCount: 4,
          hasTurn: false,
        },
      },
    );
    const readyChip = verified?.chips.find((c) => c.id === 'w-rail-chip');
    // WebRTC tab renders P2P as the center horizontal mainline plus direct Browser/Peer -> STUN/TURN curves,
    // without Console Gateway / hbbs / hbbr relay nodes.
    expect(verified?.paths.map((p) => p.id)).toEqual(['p2p', 'bi', 'pi']);
    expect(verified?.chips.map((c) => c.id)).toEqual(['w-rail-chip']);
    expect(verified?.paths.find((p) => p.id === 'p2p')?.d).toBe(
      'M 144 110 L 774 110',
    );
    expect(verified?.paths.find((p) => p.id === 'bi')?.d).toMatch(/^M 70 144 /);
    expect(verified?.paths.find((p) => p.id === 'pi')?.d).toMatch(
      /^M 865 144 /,
    );
    expect(readyChip?.tone).toBe('primary');
    expect(readyChip?.label).toBe('LAN / Overlay Direct');

    // Dual-path live probe: Direct OK + NAT Failed -> top line green ok with EasyTier IP,
    // lower STUN/TURN lines show warning (not red broken since direct succeeded)
    const directOkNatFail = computeUnifiedTopologyGeom(
      (k) => boxes[k] ?? null,
      statuses,
      readyPeer,
      intl,
      true,
      {
        enabled: true,
        iceValid: true,
        planned: false,
        viewerCanConnect: true,
        p2pProbe: {
          status: 'ok',
          code: 'ok',
          totalLatencyMs: 3500,
          answerLatencyMs: 85,
          localIceCount: 3,
          remoteIceCount: 6,
          direct: {
            mode: 'direct',
            status: 'ok',
            code: 'ok',
            latencyMs: 142,
            candidateType: 'host',
            protocol: 'udp',
            remoteAddress: '10.144.144.10',
            iceServerUsage: 'none',
          },
          nat: {
            mode: 'nat',
            status: 'error',
            code: 'timeout',
            latencyMs: 3500,
          },
        },
      },
    );
    const directLiveChip = directOkNatFail?.chips.find(
      (c) => c.id === 'w-rail-chip',
    );
    expect(directLiveChip?.tone).toBe('ok');
    expect(directLiveChip?.label).toContain('10.144.144.10');
    expect(directOkNatFail?.paths.find((p) => p.id === 'bi')?.broken).toBe(
      false,
    );
    expect(directOkNatFail?.paths.find((p) => p.id === 'bi')?.packet).toBe(
      false,
    );

    // Dual-path live probe: Direct Failed + NAT OK -> top line warns and points to STUN/TURN below,
    // lower STUN/TURN curves actively flow.
    const directFailNatOk = computeUnifiedTopologyGeom(
      (k) => boxes[k] ?? null,
      statuses,
      readyPeer,
      intl,
      true,
      {
        enabled: true,
        iceValid: true,
        planned: false,
        viewerCanConnect: true,
        p2pProbe: {
          status: 'ok',
          code: 'ok',
          totalLatencyMs: 3500,
          answerLatencyMs: 90,
          localIceCount: 3,
          remoteIceCount: 6,
          direct: {
            mode: 'direct',
            status: 'error',
            code: 'timeout',
            latencyMs: 3500,
          },
          nat: {
            mode: 'nat',
            status: 'ok',
            code: 'ok',
            latencyMs: 210,
            candidateType: 'srflx',
            protocol: 'udp',
            remoteAddress: '221.7.215.123',
            iceServerUsage: 'stun',
          },
        },
      },
    );
    const natOnlyChip = directFailNatOk?.chips.find(
      (c) => c.id === 'w-rail-chip',
    );
    expect(natOnlyChip?.tone).toBe('warn');
    expect(directFailNatOk?.paths.find((p) => p.id === 'p2p')?.broken).toBe(
      false,
    );
    expect(directFailNatOk?.paths.find((p) => p.id === 'bi')?.packet).toBe(
      true,
    );
    expect(directFailNatOk?.paths.find((p) => p.id === 'pi')?.packet).toBe(
      true,
    );

    // Missing web_client.connect blocks WebRTC P2P explicitly and jumps to grp-rtc-access
    const noPerm = computeUnifiedTopologyGeom(
      (k) => boxes[k] ?? null,
      statuses,
      readyPeer,
      intl,
      true,
      {
        enabled: true,
        iceValid: true,
        planned: false,
        viewerCanConnect: false,
      },
    );
    const permChip = noPerm?.chips.find((c) => c.id === 'w-rail-chip');
    expect(permChip?.tone).toBe('error');
    expect(permChip?.jump).toBe('grp-rtc-access');
    expect(permChip?.label).toContain('Web Control permission');

    // TURN auth error surfaces concrete 401 code on the topology chip
    const turnErr = computeUnifiedTopologyGeom(
      (k) => boxes[k] ?? null,
      statuses,
      readyPeer,
      intl,
      true,
      {
        enabled: true,
        iceValid: true,
        planned: false,
        viewerCanConnect: true,
        iceProbe: {
          status: 'error',
          code: 'turn_auth_failed',
          latencyMs: null,
          candidates: { host: true, srflx: false, relay: false },
          serverCount: 1,
          hasTurn: true,
          errorCode: 401,
        },
      },
    );
    const turnChip = turnErr?.chips.find((c) => c.id === 'w-rail-chip');
    expect(turnChip?.tone).toBe('error');
    expect(turnChip?.jump).toBe('grp-rtc-ice');
    expect(turnChip?.label).toContain('401');
  });
});
