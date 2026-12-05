import type { useIntl } from '@umijs/max';
import type { GatewayProbeResult } from '@/features/web-client/core/gateway';
import {
  type EvaluatedDeviceReadiness,
  getLoopbackPresetOrigins,
  isValidServerPublicKey,
  isValidWsUrl,
  type NodeTone,
  normalizeOriginEntry,
  resolveEffectiveOrigins,
} from './helpers';
import styles from './index.less';
import type {
  DeviceOption,
  EffectiveServers,
  FormDraft,
  TopologyNodeStatuses,
} from './types';

export { buildIceNodeMeta, buildIceProbeDiagText } from './webrtcStatusDerived';

type IntlShape = ReturnType<typeof useIntl>;

export function formatDeviceOptions(devices: API.DeviceItem[]): DeviceOption[] {
  return devices.map((d) => ({
    value: d.guid,
    label: d.info?.device_name
      ? `${d.info.device_name} (${d.id})`
      : d.note
        ? `${d.note} (${d.id})`
        : d.id,
  }));
}

export function formatProbeError(
  intl: IntlShape,
  probe: API.WebClientEndpointProbeResult | undefined,
): string {
  if (!probe || probe.status === 'ok' || probe.status === 'unconfigured') {
    return '';
  }
  switch (probe.code) {
    case 'invalid_url':
      return intl.formatMessage({
        id: 'pages.webClientSettings.probeError.invalidUrl',
        defaultMessage: 'Must start with ws:// or wss://',
      });
    case 'dns_not_found':
      return intl.formatMessage({
        id: 'pages.webClientSettings.probeError.dns',
        defaultMessage:
          'DNS lookup failed. Verify the hostname or Docker network.',
      });
    case 'connection_refused':
      return intl.formatMessage({
        id: 'pages.webClientSettings.probeError.refused',
        defaultMessage:
          'Connection refused. Confirm the service is running on this port.',
      });
    case 'timeout':
      return intl.formatMessage({
        id: 'pages.webClientSettings.probeError.timeout',
        defaultMessage: 'Connection timed out. Check firewall or routing.',
      });
    case 'tls_error':
      return intl.formatMessage({
        id: 'pages.webClientSettings.probeError.tls',
        defaultMessage: 'TLS certificate verification failed.',
      });
    case 'http_rejected':
      return intl.formatMessage(
        {
          id: 'pages.webClientSettings.probeError.httpRejected',
          defaultMessage:
            'Endpoint returned HTTP {status} instead of WebSocket 101.',
        },
        { status: String(probe.httpStatus ?? 400) },
      );
    default:
      return intl.formatMessage({
        id: 'pages.webClientSettings.probeError.upstream',
        defaultMessage:
          'Unable to establish WebSocket connection from Console.',
      });
  }
}

export interface DerivedRouteState {
  originRes: ReturnType<typeof resolveEffectiveOrigins>;
  currentOriginAllowed: boolean;
  browserTone: NodeTone;
  keyTrimmed: string;
  keyTone: 'ok' | 'error' | 'idle';
  idTrimmed: string;
  idSyntaxOk: boolean;
  matchedIdProbe: API.WebClientEndpointProbeResult | undefined;
  hbbsEdgeTone: NodeTone;
  hbbsNodeTone: NodeTone;
  relayTrimmed: string;
  relaySyntaxOk: boolean;
  matchedRelayProbe: API.WebClientEndpointProbeResult | undefined;
  hbbrTone: NodeTone;
  hbbrNodeTone: NodeTone;
  gwTone: NodeTone;
  coreReady: boolean;
  peerTone: NodeTone;
  consoleTone: NodeTone;
  overallTone: NodeTone;
}

export function deriveRouteState(params: {
  draft: FormDraft;
  effServers: EffectiveServers;
  siteFrontendOrigin: string;
  browserOrigin: string;
  secureContext: boolean;
  probing: boolean;
  probeFailed?: boolean;
  probeResult: API.WebClientProbeResult | undefined;
  gatewayProbe: GatewayProbeResult | undefined;
  deviceEval: EvaluatedDeviceReadiness;
}): DerivedRouteState {
  const {
    draft,
    effServers,
    siteFrontendOrigin,
    browserOrigin,
    secureContext,
    probing,
    probeFailed = false,
    probeResult,
    gatewayProbe,
    deviceEval,
  } = params;
  const activeProbeResult = probeFailed ? undefined : probeResult;
  const activeGatewayProbe = probeFailed ? undefined : gatewayProbe;

  const originRes = resolveEffectiveOrigins(
    draft.customOrigins,
    siteFrontendOrigin,
  );
  const currentOriginAllowed =
    originRes.valid && originRes.origins.includes(browserOrigin);

  const browserTone: NodeTone = !secureContext
    ? 'error'
    : !originRes.valid
      ? draft.customOrigins.length > 0
        ? 'error'
        : 'idle'
      : !currentOriginAllowed
        ? 'warn'
        : 'ok';

  const keyTrimmed = effServers.serverPublicKey.trim();
  const keyTone: 'ok' | 'error' | 'idle' = !keyTrimmed
    ? 'idle'
    : isValidServerPublicKey(keyTrimmed)
      ? 'ok'
      : 'error';

  const idTrimmed = effServers.idServerUrl.trim();
  const idSyntaxOk = Boolean(idTrimmed) && isValidWsUrl(idTrimmed);
  const matchedIdProbe =
    activeProbeResult?.idServer && activeProbeResult.idServer.url === idTrimmed
      ? activeProbeResult.idServer
      : undefined;

  const hbbsEdgeTone: NodeTone = probing
    ? 'probing'
    : !idTrimmed
      ? 'idle'
      : !idSyntaxOk
        ? 'error'
        : matchedIdProbe?.status === 'ok'
          ? 'ok'
          : matchedIdProbe?.status === 'error' ||
              matchedIdProbe?.status === 'invalid'
            ? 'error'
            : 'idle';

  // Only mark the hbbs card itself as error when its own public key is invalid;
  // network unreachability is shown on the Console -> hbbs wire instead.
  const hbbsNodeTone: NodeTone = probing
    ? 'probing'
    : keyTone === 'error'
      ? 'error'
      : hbbsEdgeTone === 'ok' && keyTone === 'ok'
        ? 'ok'
        : keyTone === 'idle' && idTrimmed
          ? 'warn'
          : 'idle';

  const relayTrimmed = effServers.relayServerUrl.trim();
  const relaySyntaxOk = Boolean(relayTrimmed) && isValidWsUrl(relayTrimmed);
  const matchedRelayProbe =
    activeProbeResult?.relayServer &&
    activeProbeResult.relayServer.url === relayTrimmed
      ? activeProbeResult.relayServer
      : undefined;

  const hbbrTone: NodeTone = probing
    ? 'probing'
    : !relayTrimmed
      ? 'idle'
      : !relaySyntaxOk
        ? 'error'
        : matchedRelayProbe?.status === 'ok'
          ? 'ok'
          : matchedRelayProbe?.status === 'error' ||
              matchedRelayProbe?.status === 'invalid'
            ? 'error'
            : 'idle';

  // Reachability failures belong to the Console -> hbbr path, not the hbbr card.
  const hbbrNodeTone: NodeTone = hbbrTone === 'error' ? 'idle' : hbbrTone;

  const gwTone: NodeTone = probing
    ? 'probing'
    : !secureContext
      ? 'error'
      : probeFailed
        ? 'error'
        : activeGatewayProbe?.status === 'ok'
          ? 'ok'
          : activeGatewayProbe?.status === 'error'
            ? 'error'
            : 'idle';

  const coreReady =
    browserTone === 'ok' &&
    gwTone === 'ok' &&
    hbbsEdgeTone === 'ok' &&
    hbbsNodeTone === 'ok' &&
    hbbrTone === 'ok' &&
    keyTone === 'ok';

  const peerTone: NodeTone = probing
    ? 'probing'
    : deviceEval.hasDevice && !deviceEval.allReady
      ? deviceEval.checks.some((c) => c.tone === 'error')
        ? 'error'
        : 'idle'
      : draft.enabled && coreReady
        ? 'ok'
        : 'idle';

  // Console card only turns red when Console's own API probe fails; reverse-proxy
  // and browser-origin issues are surfaced on the incoming wire and Browser card.
  const consoleTone: NodeTone = probing
    ? 'probing'
    : !draft.enabled
      ? 'idle'
      : probeFailed
        ? 'error'
        : coreReady
          ? 'ok'
          : 'idle';

  const overallTone: NodeTone = probing
    ? 'probing'
    : !draft.enabled
      ? 'idle'
      : probeFailed ||
          browserTone === 'error' ||
          gwTone === 'error' ||
          hbbsEdgeTone === 'error' ||
          hbbsNodeTone === 'error' ||
          hbbrTone === 'error'
        ? 'error'
        : deviceEval.hasDevice && !deviceEval.allReady
          ? 'warn'
          : coreReady
            ? 'ok'
            : 'warn';

  return {
    originRes,
    currentOriginAllowed,
    browserTone,
    keyTrimmed,
    keyTone,
    idTrimmed,
    idSyntaxOk,
    matchedIdProbe,
    hbbsEdgeTone,
    hbbsNodeTone,
    relayTrimmed,
    relaySyntaxOk,
    matchedRelayProbe,
    hbbrTone,
    hbbrNodeTone,
    gwTone,
    coreReady,
    peerTone,
    consoleTone,
    overallTone,
  };
}

export function buildTopologyStatuses(params: {
  intl: IntlShape;
  derived: DerivedRouteState;
  draftEnabled: boolean;
  isLocalMode: boolean;
  browserOrigin: string;
  peerName: string;
  deviceEval: EvaluatedDeviceReadiness;
  localServer: API.WebClientLocalServerDiscovery | undefined;
  gatewayProbe: GatewayProbeResult | undefined;
}): TopologyNodeStatuses {
  const {
    intl,
    derived,
    draftEnabled,
    isLocalMode,
    browserOrigin,
    peerName,
    deviceEval,
    localServer,
    gatewayProbe,
  } = params;

  const formatEndpointState = (
    tone: NodeTone,
    latencyMs: number | null | undefined,
    hasUrl: boolean,
  ) => {
    if (tone === 'ok') {
      return intl.formatMessage(
        {
          id: 'pages.webClientSettings.status.connectedShort',
          defaultMessage: 'OK {ms}ms',
        },
        { ms: latencyMs ?? 0 },
      );
    }
    if (tone === 'probing') {
      return intl.formatMessage({
        id: 'pages.webClientSettings.status.probingShort',
        defaultMessage: 'Probing',
      });
    }
    if (tone === 'error') {
      return intl.formatMessage({
        id: 'pages.webClientSettings.status.unreachableShort',
        defaultMessage: 'Error',
      });
    }
    return hasUrl
      ? intl.formatMessage({
          id: 'pages.webClientSettings.status.pendingShort',
          defaultMessage: 'Pending',
        })
      : intl.formatMessage({
          id: 'pages.webClientSettings.status.unset',
          defaultMessage: 'Unset',
        });
  };

  const truncateWireUrl = (url: string, maxLen = 28): string => {
    if (!url) {
      return intl.formatMessage({
        id: 'pages.webClientSettings.status.unset',
        defaultMessage: 'Unset',
      });
    }
    if (url.length <= maxLen) return url;
    const keepStart = Math.ceil((maxLen - 1) * 0.6);
    const keepEnd = maxLen - 1 - keepStart;
    return `${url.slice(0, keepStart)}…${url.slice(-keepEnd)}`;
  };

  const idStateLabel = formatEndpointState(
    derived.hbbsEdgeTone,
    derived.matchedIdProbe?.latencyMs ??
      (isLocalMode ? localServer?.idLatencyMs : undefined),
    Boolean(derived.idTrimmed),
  );
  const relayStateLabel = formatEndpointState(
    derived.hbbrTone,
    derived.matchedRelayProbe?.latencyMs ??
      (isLocalMode ? localServer?.relayLatencyMs : undefined),
    Boolean(derived.relayTrimmed),
  );

  return {
    browser: derived.browserTone,
    browserSub: browserOrigin.replace(/^https?:\/\//, '') || '-',
    console: derived.consoleTone,
    consoleSub: draftEnabled
      ? isLocalMode
        ? intl.formatMessage({
            id: 'pages.webClientSettings.topo.consoleLocal',
            defaultMessage: 'Enabled · Local Auto',
          })
        : intl.formatMessage({
            id: 'pages.webClientSettings.topo.consoleOn',
            defaultMessage: 'Enabled · Guarded',
          })
      : intl.formatMessage({
          id: 'pages.webClientSettings.topo.consoleOff',
          defaultMessage: 'Disabled',
        }),
    gateway: derived.gwTone,
    gatewayChip:
      derived.gwTone === 'ok'
        ? `WS · ${gatewayProbe?.latencyMs ?? 0}ms`
        : derived.gwTone === 'probing'
          ? intl.formatMessage({
              id: 'pages.webClientSettings.status.probingShort',
              defaultMessage: 'Probing',
            })
          : derived.gwTone === 'error'
            ? intl.formatMessage({
                id: 'pages.webClientSettings.status.proxyErrorShort',
                defaultMessage: 'Proxy Error',
              })
            : 'WS Gateway',
    hbbsEdge: derived.hbbsEdgeTone,
    hbbsNode: derived.hbbsNodeTone,
    hbbsSub: `${idStateLabel} · ${
      derived.keyTone === 'ok'
        ? intl.formatMessage({
            id: 'pages.webClientSettings.topo.keyOk',
            defaultMessage: 'Key ✓',
          })
        : derived.keyTone === 'error'
          ? intl.formatMessage({
              id: 'pages.webClientSettings.topo.keyInvalid',
              defaultMessage: 'Bad Key',
            })
          : intl.formatMessage({
              id: 'pages.webClientSettings.topo.keyMissing',
              defaultMessage: 'No Key',
            })
    }`,
    hbbsUrlLabel: truncateWireUrl(derived.idTrimmed),
    hbbsUrlFull: derived.idTrimmed,
    hbbr: derived.hbbrTone,
    hbbrNode: derived.hbbrNodeTone,
    hbbrSub: relayStateLabel,
    hbbrUrlLabel: truncateWireUrl(derived.relayTrimmed),
    hbbrUrlFull: derived.relayTrimmed,
    peer: derived.peerTone,
    peerTitle: peerName,
    peerSub: !deviceEval.hasDevice
      ? draftEnabled && derived.coreReady
        ? intl.formatMessage({
            id: 'pages.webClientSettings.topo.peerGlobalReady',
            defaultMessage: 'Route Ready',
          })
        : intl.formatMessage({
            id: 'pages.webClientSettings.topo.peerWaiting',
            defaultMessage: 'Pending Setup',
          })
      : deviceEval.allReady
        ? intl.formatMessage(
            {
              id: 'pages.webClientSettings.topo.peerAllReady',
              defaultMessage: '{passed}/{total} Ready',
            },
            { passed: deviceEval.passed, total: deviceEval.total },
          )
        : intl.formatMessage({
            id: `pages.webClientSettings.${deviceEval.firstBlockerKey}`,
            defaultMessage: 'Not Ready',
          }),
  };
}

export function buildOverallBadge(
  intl: IntlShape,
  overallTone: NodeTone,
  deviceEval: EvaluatedDeviceReadiness,
) {
  switch (overallTone) {
    case 'ok':
      return {
        pillCls: styles.pillOk,
        dotCls: styles.dotOk,
        ping: true,
        label: intl.formatMessage({
          id: 'pages.webClientSettings.overall.ready',
          defaultMessage: 'All Links Ready',
        }),
      };
    case 'error':
      return {
        pillCls: styles.pillError,
        dotCls: styles.dotError,
        ping: false,
        label: intl.formatMessage({
          id: 'pages.webClientSettings.overall.error',
          defaultMessage: 'Route Blocked',
        }),
      };
    case 'probing':
      return {
        pillCls: styles.pillWarn,
        dotCls: styles.dotWarn,
        ping: true,
        label: intl.formatMessage({
          id: 'pages.webClientSettings.overall.probing',
          defaultMessage: 'Probing…',
        }),
      };
    case 'warn':
      return {
        pillCls: styles.pillWarn,
        dotCls: styles.dotWarn,
        ping: false,
        label:
          deviceEval.hasDevice && !deviceEval.allReady
            ? intl.formatMessage({
                id: 'pages.webClientSettings.overall.deviceNotReady',
                defaultMessage: 'Device Not Ready',
              })
            : intl.formatMessage({
                id: 'pages.webClientSettings.overall.incomplete',
                defaultMessage: 'Incomplete',
              }),
      };
    default:
      return {
        pillCls: styles.pillIdle,
        dotCls: styles.dotIdle,
        ping: false,
        label: intl.formatMessage({
          id: 'pages.webClientSettings.overall.disabled',
          defaultMessage: 'Disabled',
        }),
      };
  }
}

export function buildAvailablePresets(
  intl: IntlShape,
  siteFrontendOrigin: string,
  browserOrigin: string,
  existingOrigins: string[],
): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  const seen = new Set(existingOrigins);
  const pushUnique = (label: string, value: string) => {
    if (seen.has(value)) return;
    seen.add(value);
    out.push({ label, value });
  };
  const normalizedSite = normalizeOriginEntry(siteFrontendOrigin, true);
  if (normalizedSite) {
    pushUnique(
      `+ ${intl.formatMessage({ id: 'pages.webClientSettings.origin.siteDefaultShort', defaultMessage: 'Site Default' })} (${normalizedSite})`,
      normalizedSite,
    );
  }
  const normalizedBrowser = normalizeOriginEntry(browserOrigin, false);
  if (normalizedBrowser) {
    pushUnique(
      `+ ${intl.formatMessage({ id: 'pages.webClientSettings.origin.currentShort', defaultMessage: 'Current URL' })} (${normalizedBrowser})`,
      normalizedBrowser,
    );
  }
  for (const lp of getLoopbackPresetOrigins(browserOrigin)) {
    pushUnique(`+ ${lp}`, lp);
  }
  return out;
}

export function buildProxyDiagText(params: {
  intl: IntlShape;
  probing: boolean;
  secureContext: boolean;
  gatewayProbe: GatewayProbeResult | undefined;
}): string {
  const { intl, probing, secureContext, gatewayProbe } = params;
  if (probing) {
    return intl.formatMessage({
      id: 'pages.webClientSettings.proxy.probing',
      defaultMessage: 'Probing /api/web-client/socket WebSocket handshake…',
    });
  }
  if (!secureContext) {
    return intl.formatMessage({
      id: 'pages.webClientSettings.proxy.insecureHttp',
      defaultMessage:
        'Plain HTTP on a non-loopback host blocks browser WebCodecs. Use HTTPS or localhost.',
    });
  }
  if (gatewayProbe?.status === 'ok') {
    return intl.formatMessage(
      {
        id: 'pages.webClientSettings.proxy.ok',
        defaultMessage:
          'Reverse proxy forwarded WebSocket Upgrade cleanly ({ms}ms).',
      },
      { ms: gatewayProbe.latencyMs ?? 0 },
    );
  }
  if (gatewayProbe?.status === 'error') {
    if (gatewayProbe.code === 'rejected') {
      return intl.formatMessage({
        id: 'pages.webClientSettings.proxy.rejected',
        defaultMessage:
          'Gateway rejected the probe origin or ticket. Check Origin header forwarding.',
      });
    }
    if (gatewayProbe.code === 'timeout') {
      return intl.formatMessage({
        id: 'pages.webClientSettings.proxy.timeout',
        defaultMessage: 'WebSocket probe timed out on /api/web-client/socket.',
      });
    }
    return intl.formatMessage({
      id: 'pages.webClientSettings.proxy.upgradeFailed',
      defaultMessage:
        'WebSocket Upgrade failed on /api/web-client/socket. Check Upgrade / Connection headers below.',
    });
  }
  return intl.formatMessage({
    id: 'pages.webClientSettings.proxy.idle',
    defaultMessage:
      'Click "Test Connectivity" above to verify reverse-proxy WebSocket forwarding.',
  });
}
