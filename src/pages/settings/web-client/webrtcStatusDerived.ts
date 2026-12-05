import type { useIntl } from '@umijs/max';
import type { IceProbeResult } from '@/features/web-client/core/ice-probe';
import type { P2pHandshakeProbeResult } from '@/features/web-client/core/p2p-probe';
import { ICE_LIMITS } from '@/features/web-client/core/profile';
import type { IceValidationErrorReason, NodeTone } from './helpers';

type IntlShape = ReturnType<typeof useIntl>;

export function buildIceNodeMeta(params: {
  intl: IntlShape;
  webrtcEnabled: boolean;
  draftEnabled: boolean;
  iceValid: boolean;
  planned?: boolean;
  iceProbing?: boolean;
  iceProbe?: IceProbeResult;
  p2pProbing?: boolean;
  p2pProbe?: P2pHandshakeProbeResult;
}): { tone: NodeTone | 'planned'; sub: string } {
  const {
    intl,
    webrtcEnabled,
    draftEnabled,
    iceValid,
    planned = false,
    iceProbing = false,
    iceProbe,
    p2pProbing = false,
    p2pProbe,
  } = params;
  if (planned) {
    return {
      tone: 'planned',
      sub: intl.formatMessage({
        id: 'pages.webClientSettings.topo.rtcIcePlanned',
        defaultMessage: 'Stage 3 Plan',
      }),
    };
  }
  if (!iceValid) {
    return {
      tone: 'error',
      sub: intl.formatMessage({
        id: 'pages.webClientSettings.topo.rtcIceInvalid',
        defaultMessage: 'Invalid URI',
      }),
    };
  }
  if (!webrtcEnabled || !draftEnabled) {
    return {
      tone: 'idle',
      sub: intl.formatMessage({
        id: 'pages.webClientSettings.topo.rtcIceOff',
        defaultMessage: 'Off',
      }),
    };
  }
  if (iceProbing || p2pProbing) {
    return {
      tone: 'probing',
      sub: intl.formatMessage({
        id: 'pages.webClientSettings.status.probingShort',
        defaultMessage: 'Probing',
      }),
    };
  }
  if (p2pProbe?.nat) {
    const nat = p2pProbe.nat;
    if (nat.status === 'ok') {
      const ms = nat.latencyMs ?? 0;
      if (nat.iceServerUsage === 'turn' || nat.candidateType === 'relay') {
        return {
          tone: 'ok',
          sub: intl.formatMessage(
            {
              id: 'pages.webClientSettings.topo.rtcIceLiveTurnOk',
              defaultMessage: 'TURN Connected · {ms}ms',
            },
            { ms },
          ),
        };
      }
      return {
        tone: 'ok',
        sub: nat.remoteAddress
          ? intl.formatMessage(
              {
                id: 'pages.webClientSettings.topo.rtcIceLiveNatOkAddr',
                defaultMessage: 'Connected · {addr} ({ms}ms)',
              },
              { addr: nat.remoteAddress, ms },
            )
          : intl.formatMessage(
              {
                id: 'pages.webClientSettings.topo.rtcIceLiveNatOk',
                defaultMessage: 'Connected ({ms}ms)',
              },
              { ms },
            ),
      };
    }
    const directOk = p2pProbe.direct?.status === 'ok';
    return {
      tone: directOk ? 'warn' : 'error',
      sub:
        nat.code === 'same_nat_no_hairpin'
          ? intl.formatMessage({
              id: 'pages.webClientSettings.topo.rtcIceLiveNatSameNat',
              defaultMessage: 'Same NAT · Unreachable',
            })
          : intl.formatMessage({
              id: 'pages.webClientSettings.topo.rtcIceLiveNatFail',
              defaultMessage: 'NAT Failed',
            }),
    };
  }
  if (iceProbe?.status === 'ok') {
    const ms = iceProbe.latencyMs ?? 0;
    return {
      tone: 'ok',
      sub: iceProbe.candidates.relay
        ? intl.formatMessage(
            {
              id: 'pages.webClientSettings.topo.rtcIceOkTurn',
              defaultMessage: 'OK {ms}ms · TURN',
            },
            { ms },
          )
        : intl.formatMessage(
            {
              id: 'pages.webClientSettings.topo.rtcIceOkStun',
              defaultMessage: 'OK {ms}ms · NAT',
            },
            { ms },
          ),
    };
  }
  if (iceProbe?.code === 'turn_partial') {
    return {
      tone: 'warn',
      sub: intl.formatMessage({
        id: 'pages.webClientSettings.topo.rtcIceTurnPartial',
        defaultMessage: 'STUN OK · TURN Fail',
      }),
    };
  }
  if (iceProbe?.code === 'host_only') {
    return {
      tone: 'warn',
      sub: intl.formatMessage({
        id: 'pages.webClientSettings.topo.rtcIceHostOnly',
        defaultMessage: 'LAN Only · No STUN',
      }),
    };
  }
  if (iceProbe?.code === 'turn_auth_failed') {
    return {
      tone: 'error',
      sub: intl.formatMessage({
        id: 'pages.webClientSettings.topo.rtcIceTurnAuthFail',
        defaultMessage: 'TURN Auth Failed',
      }),
    };
  }
  if (iceProbe?.code === 'webrtc_unavailable') {
    return {
      tone: 'error',
      sub: intl.formatMessage({
        id: 'pages.webClientSettings.topo.rtcIceUnavailable',
        defaultMessage: 'WebRTC Unavailable',
      }),
    };
  }
  if (iceProbe?.status === 'error') {
    return {
      tone: 'error',
      sub: intl.formatMessage({
        id: 'pages.webClientSettings.topo.rtcIceUnreachable',
        defaultMessage: 'ICE Unreachable',
      }),
    };
  }
  return {
    tone: 'idle',
    sub: intl.formatMessage({
      id: 'pages.webClientSettings.status.pendingShort',
      defaultMessage: 'Pending',
    }),
  };
}

export function buildIceProbeDiagText(params: {
  intl: IntlShape;
  webrtcEnabled: boolean;
  iceValid: boolean;
  iceReason?: IceValidationErrorReason;
  iceProbing: boolean;
  iceProbe: IceProbeResult | undefined;
}): { tone: 'ok' | 'warn' | 'error' | 'idle'; text: string } {
  const { intl, webrtcEnabled, iceValid, iceReason, iceProbing, iceProbe } =
    params;
  if (!iceValid) {
    if (iceReason === 'too_long') {
      return {
        tone: 'error',
        text: intl.formatMessage(
          {
            id: 'pages.webClientSettings.validation.iceServersTooLong',
            defaultMessage: 'ICE server list must not exceed {max} characters',
          },
          { max: ICE_LIMITS.maxTextLength },
        ),
      };
    }
    if (iceReason === 'too_many') {
      return {
        tone: 'error',
        text: intl.formatMessage(
          {
            id: 'pages.webClientSettings.validation.iceServersTooMany',
            defaultMessage: 'ICE server list allows at most {max} entries',
          },
          { max: ICE_LIMITS.count },
        ),
      };
    }
    return {
      tone: 'error',
      text: intl.formatMessage({
        id: 'pages.webClientSettings.validation.iceServers',
        defaultMessage:
          'ICE server entries must use stun:, turn:, or turns: URLs (TURN requires username and credential)',
      }),
    };
  }
  if (!webrtcEnabled) {
    return {
      tone: 'idle',
      text: intl.formatMessage({
        id: 'pages.webClientSettings.rtc.iceDiagDisabled',
        defaultMessage:
          'Enable WebRTC P2P above to probe browser STUN / TURN reachability.',
      }),
    };
  }
  if (iceProbing) {
    return {
      tone: 'warn',
      text: intl.formatMessage({
        id: 'pages.webClientSettings.rtc.iceDiagProbing',
        defaultMessage:
          'Probing STUN / TURN ICE candidate gathering from this browser…',
      }),
    };
  }
  if (!iceProbe) {
    return {
      tone: 'idle',
      text: intl.formatMessage({
        id: 'pages.webClientSettings.rtc.iceDiagIdle',
        defaultMessage:
          'Click "Test Connectivity" above to probe STUN / TURN NAT discovery from this browser.',
      }),
    };
  }
  switch (iceProbe.code) {
    case 'ok':
      return {
        tone: 'ok',
        text: iceProbe.candidates.relay
          ? intl.formatMessage(
              {
                id: 'pages.webClientSettings.rtc.iceDiagOkTurn',
                defaultMessage:
                  'Gathered TURN relay candidate ({ms}ms); symmetric NAT traversal is available.',
              },
              { ms: iceProbe.latencyMs ?? 0 },
            )
          : intl.formatMessage(
              {
                id: 'pages.webClientSettings.rtc.iceDiagOkStun',
                defaultMessage:
                  'Gathered public NAT (srflx) candidate via STUN ({ms}ms).',
              },
              { ms: iceProbe.latencyMs ?? 0 },
            ),
      };
    case 'turn_partial':
      return {
        tone: 'warn',
        text: intl.formatMessage(
          {
            id: 'pages.webClientSettings.rtc.iceDiagTurnPartial',
            defaultMessage:
              'STUN succeeded ({ms}ms) but TURN did not return a relay candidate{detail}; symmetric NAT will fall back to hbbr.',
          },
          {
            ms: iceProbe.latencyMs ?? 0,
            detail: iceProbe.errorCode ? ` (ICE ${iceProbe.errorCode})` : '',
          },
        ),
      };
    case 'host_only':
      return {
        tone: 'warn',
        text: intl.formatMessage(
          {
            id: 'pages.webClientSettings.rtc.iceDiagHostOnly',
            defaultMessage:
              'Only LAN host candidates gathered; STUN/TURN did not respond{detail}. LAN P2P may work, while internet sessions will fall back to hbbr.',
          },
          {
            detail: iceProbe.errorCode ? ` (ICE ${iceProbe.errorCode})` : '',
          },
        ),
      };
    case 'turn_auth_failed':
      return {
        tone: 'error',
        text: intl.formatMessage(
          {
            id: 'pages.webClientSettings.rtc.iceDiagTurnAuth',
            defaultMessage:
              'TURN server rejected credentials (ICE {code}). Check username and credential.',
          },
          { code: iceProbe.errorCode ?? 401 },
        ),
      };
    case 'webrtc_unavailable':
      return {
        tone: 'error',
        text: intl.formatMessage({
          id: 'pages.webClientSettings.rtc.iceDiagUnavailable',
          defaultMessage:
            'RTCPeerConnection is unavailable in this browser context; sessions will stay on Controlled Relay.',
        }),
      };
    case 'invalid_config':
      return {
        tone: 'error',
        text: intl.formatMessage({
          id: 'pages.webClientSettings.rtc.iceDiagInvalidConfig',
          defaultMessage:
            'Browser rejected the ICE server configuration when constructing RTCPeerConnection.',
        }),
      };
    default:
      return {
        tone: 'error',
        text: intl.formatMessage(
          {
            id: 'pages.webClientSettings.rtc.iceDiagNoCandidates',
            defaultMessage:
              'No ICE candidates gathered{detail}. Check browser WebRTC settings, UDP firewall rules, or ICE server URLs.',
          },
          {
            detail: iceProbe.errorCode ? ` (ICE ${iceProbe.errorCode})` : '',
          },
        ),
      };
  }
}
