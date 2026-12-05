import type { useIntl } from '@umijs/max';
import type { IceProbeResult } from '@/features/web-client/core/ice-probe';
import type { P2pHandshakeProbeResult } from '@/features/web-client/core/p2p-probe';
import type { EvaluatedDeviceReadiness, NodeTone, RouteTab } from './helpers';
import type { TopologyNodeStatuses } from './types';

type IntlShape = ReturnType<typeof useIntl>;

export interface NodeBox {
  l: number;
  r: number;
  t: number;
  b: number;
  cx: number;
  cy: number;
}

export interface WirePathDef {
  id: string;
  d: string;
  firstHalfD?: string;
  secondHalfD?: string;
  midX?: number;
  midY?: number;
  broken?: boolean;
  color: string;
  strokeWidth?: number;
  styleKind: 'flowing' | 'flowingFast' | 'probing' | 'dashed';
  marker: string;
  packet: boolean;
  dur: string;
  pathLabel?: string;
  pathLabelTitle?: string;
  pathLabelDy?: number;
  flatLabel?: boolean;
  jump?: string;
  focus?: string;
}

interface SplitCurve {
  d: string;
  firstHalfD: string;
  secondHalfD: string;
  midX: number;
  midY: number;
  approxLen: number;
}

function splitLine(x0: number, y0: number, x1: number, y1: number): SplitCurve {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  return {
    d: `M ${x0} ${y0} L ${x1} ${y1}`,
    firstHalfD: `M ${x0} ${y0} L ${mx} ${my}`,
    secondHalfD: `M ${mx} ${my} L ${x1} ${y1}`,
    midX: mx,
    midY: my,
    approxLen: Math.hypot(x1 - x0, y1 - y0),
  };
}

/**
 * Exact de Casteljau split of a cubic Bezier curve at t = 0.5 so failed-wire
 * pulse animations travel smoothly along the exact curve and terminate at the
 * midpoint cross badge.
 */
function splitCubic(
  x0: number,
  y0: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  x1: number,
  y1: number,
): SplitCurve {
  const m01x = (x0 + cx1) / 2;
  const m01y = (y0 + cy1) / 2;
  const m12x = (cx1 + cx2) / 2;
  const m12y = (cy1 + cy2) / 2;
  const m23x = (cx2 + x1) / 2;
  const m23y = (cy2 + y1) / 2;
  const m012x = (m01x + m12x) / 2;
  const m012y = (m01y + m12y) / 2;
  const m123x = (m12x + m23x) / 2;
  const m123y = (m12y + m23y) / 2;
  const mx = (m012x + m123x) / 2;
  const my = (m012y + m123y) / 2;
  const chord = Math.hypot(mx - x0, my - y0) + Math.hypot(x1 - mx, y1 - my);
  return {
    d: `M ${x0} ${y0} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x1} ${y1}`,
    firstHalfD: `M ${x0} ${y0} C ${m01x} ${m01y}, ${m012x} ${m012y}, ${mx} ${my}`,
    secondHalfD: `M ${mx} ${my} C ${m123x} ${m123y}, ${m23x} ${m23y}, ${x1} ${y1}`,
    midX: mx,
    midY: my,
    approxLen: chord * 1.03,
  };
}

function fitWireLabel(
  fullUrl: string,
  fallback: string,
  arcLenPx: number,
): string {
  const source = fullUrl || fallback;
  const maxChars = Math.max(16, Math.floor((arcLenPx - 14) / 5.75));
  if (source.length <= maxChars) return source;
  const keepStart = Math.ceil((maxChars - 1) * 0.6);
  const keepEnd = maxChars - 1 - keepStart;
  return `${source.slice(0, keepStart)}…${source.slice(-keepEnd)}`;
}

export interface WireChipDef {
  id: string;
  x: number;
  y: number;
  label: string;
  tone: 'ok' | 'error' | 'warn' | 'primary' | 'idle';
  jump: string;
  focus?: string;
}

export interface TopologyGeom {
  width: number;
  height: number;
  paths: WirePathDef[];
  chips: WireChipDef[];
}

export const ARROW_MARKERS: ReadonlyArray<{ id: string; fill: string }> = [
  { id: 'r-arr-ok', fill: 'var(--wcs-success)' },
  { id: 'r-arr-error', fill: 'var(--wcs-error)' },
  { id: 'r-arr-warn', fill: 'var(--wcs-warning)' },
  { id: 'r-arr-idle', fill: 'var(--wcs-muted)' },
  { id: 'w-arr-primary', fill: 'var(--wcs-primary)' },
  { id: 'w-arr-purple', fill: 'var(--wcs-purple)' },
  { id: 'w-arr-warn', fill: 'var(--wcs-warning)' },
  { id: 'w-arr-idle', fill: 'var(--wcs-muted)' },
];

function strokeForTone(tone: NodeTone | 'primary'): string {
  if (tone === 'ok') return 'var(--wcs-success)';
  if (tone === 'error') return 'var(--wcs-error)';
  if (tone === 'warn' || tone === 'probing') return 'var(--wcs-warning)';
  if (tone === 'primary') return 'var(--wcs-primary)';
  return 'var(--wcs-muted)';
}

function markerForTone(prefix: 'r' | 'w', tone: NodeTone | 'primary'): string {
  if (tone === 'ok') return `${prefix}-arr-ok`;
  if (tone === 'error') return `${prefix}-arr-error`;
  if (tone === 'warn' || tone === 'probing') return `${prefix}-arr-warn`;
  if (tone === 'primary') return `${prefix}-arr-primary`;
  return `${prefix}-arr-idle`;
}

function styleKindForTone(tone: NodeTone): WirePathDef['styleKind'] {
  if (tone === 'ok') return 'flowing';
  if (tone === 'probing') return 'probing';
  return 'dashed';
}

export interface WebRtcTopologyInput {
  enabled: boolean;
  iceValid: boolean;
  planned?: boolean;
  viewerCanConnect?: boolean;
  iceProbing?: boolean;
  iceProbe?: IceProbeResult;
  p2pProbing?: boolean;
  p2pProbe?: P2pHandshakeProbeResult;
}

export function computeUnifiedTopologyGeom(
  getBox: (key: string) => NodeBox | null,
  statuses: TopologyNodeStatuses,
  deviceEval: EvaluatedDeviceReadiness,
  intl: IntlShape,
  draftEnabled: boolean,
  webrtc: WebRtcTopologyInput,
  activeTab: RouteTab = 'webrtc',
): { paths: WirePathDef[]; chips: WireChipDef[] } | null {
  const nB = getBox('u-browser');
  const nP = getBox('u-peer');
  if (!nB || !nP) return null;

  const peerFailed =
    deviceEval.hasDevice && deviceEval.checks.some((c) => c.tone === 'error');
  const peerPending =
    deviceEval.hasDevice && !deviceEval.allReady && !peerFailed;

  if (activeTab === 'relay') {
    const nC = getBox('u-console');
    const nS = getBox('u-hbbs');
    const nR = getBox('u-hbbr');
    if (!nC || !nS || !nR) return null;

    const hbbsPeerLink: NodeTone = !draftEnabled
      ? 'idle'
      : peerFailed
        ? 'error'
        : peerPending
          ? 'idle'
          : statuses.hbbsNode === 'ok'
            ? 'ok'
            : 'idle';

    const cMidX = (nC.r + nS.l) / 2;
    const pMidX = (nS.r + nP.l) / 2;
    const hbbrPeerLink: NodeTone = !draftEnabled
      ? 'idle'
      : peerFailed
        ? 'error'
        : peerPending
          ? 'idle'
          : statuses.hbbsNode === 'ok' && statuses.hbbr === 'ok'
            ? 'ok'
            : 'idle';

    const bcGeo = splitLine(nB.r + 3, nB.cy, nC.l - 5, nC.cy);
    const csGeo = splitCubic(
      nC.r + 3,
      nC.cy - 8,
      cMidX,
      nC.cy - 8,
      cMidX,
      nS.cy,
      nS.l - 5,
      nS.cy,
    );
    const crGeo = splitCubic(
      nC.r + 3,
      nC.cy + 8,
      cMidX,
      nC.cy + 8,
      cMidX,
      nR.cy,
      nR.l - 5,
      nR.cy,
    );
    const spGeo = splitCubic(
      nS.r + 3,
      nS.cy,
      pMidX,
      nS.cy,
      pMidX,
      nP.cy - 8,
      nP.l - 5,
      nP.cy - 8,
    );
    const rpGeo = splitCubic(
      nR.r + 3,
      nR.cy,
      pMidX,
      nR.cy,
      pMidX,
      nP.cy + 8,
      nP.l - 5,
      nP.cy + 8,
    );

    const paths: WirePathDef[] = [
      {
        id: 'bc',
        ...bcGeo,
        broken: statuses.gateway === 'error',
        color: strokeForTone(statuses.gateway),
        styleKind: styleKindForTone(statuses.gateway),
        marker: markerForTone('r', statuses.gateway),
        packet: statuses.gateway === 'ok',
        dur: '1.4s',
        pathLabel: '/api/web-client/socket',
        pathLabelTitle: '/api/web-client/socket',
        pathLabelDy: statuses.gateway === 'error' ? 20 : 14,
        flatLabel: true,
        jump: 'grp-proxy',
      },
      {
        id: 'cs',
        ...csGeo,
        broken: statuses.hbbsEdge === 'error',
        color: strokeForTone(statuses.hbbsEdge),
        styleKind: styleKindForTone(statuses.hbbsEdge),
        marker: markerForTone('r', statuses.hbbsEdge),
        packet: statuses.hbbsEdge === 'ok',
        dur: '1.6s',
        pathLabel: fitWireLabel(
          statuses.hbbsUrlFull,
          statuses.hbbsUrlLabel,
          csGeo.approxLen,
        ),
        pathLabelTitle: statuses.hbbsUrlFull || statuses.hbbsUrlLabel,
        pathLabelDy: statuses.hbbsEdge === 'error' ? -13 : -7,
        jump: 'grp-servers',
        focus: 'fIdServerUrl',
      },
      {
        id: 'cr',
        ...crGeo,
        broken: statuses.hbbr === 'error',
        color: strokeForTone(statuses.hbbr),
        styleKind: styleKindForTone(statuses.hbbr),
        marker: markerForTone('r', statuses.hbbr),
        packet: statuses.hbbr === 'ok',
        dur: '1.6s',
        pathLabel: fitWireLabel(
          statuses.hbbrUrlFull,
          statuses.hbbrUrlLabel,
          crGeo.approxLen,
        ),
        pathLabelTitle: statuses.hbbrUrlFull || statuses.hbbrUrlLabel,
        pathLabelDy: statuses.hbbr === 'error' ? 18 : 13,
        jump: 'grp-servers',
        focus: 'fRelayServerUrl',
      },
      {
        id: 'sp',
        ...spGeo,
        broken: hbbsPeerLink === 'error',
        color: strokeForTone(hbbsPeerLink),
        styleKind: styleKindForTone(hbbsPeerLink),
        marker: markerForTone('r', hbbsPeerLink),
        packet: hbbsPeerLink === 'ok',
        dur: '1.7s',
        jump: 'grp-access',
      },
      {
        id: 'rp',
        ...rpGeo,
        broken: hbbrPeerLink === 'error',
        color: strokeForTone(hbbrPeerLink),
        styleKind: styleKindForTone(hbbrPeerLink),
        marker: markerForTone('r', hbbrPeerLink),
        packet: hbbrPeerLink === 'ok',
        dur: '1.7s',
        jump: 'grp-access',
      },
    ];

    const chips: WireChipDef[] = [
      {
        id: 'chip-bc',
        x: (nB.r + nC.l) / 2,
        y: nB.cy - 20,
        label: statuses.gatewayChip,
        tone: statuses.gateway === 'probing' ? 'warn' : statuses.gateway,
        jump: 'grp-proxy',
      },
    ];

    return { paths, chips };
  }

  const nI = getBox('u-ice');
  if (!nI) return null;

  const rtcActive = !webrtc.planned && draftEnabled && webrtc.enabled;
  const iceProbeError = rtcActive && webrtc.iceProbe?.status === 'error';
  const iceProbeWarn = rtcActive && webrtc.iceProbe?.status === 'warn';
  const liveDirect = rtcActive ? webrtc.p2pProbe?.direct : undefined;
  const liveNat = rtcActive ? webrtc.p2pProbe?.nat : undefined;
  const liveDirectOk = liveDirect?.status === 'ok';
  const liveNatOk = liveNat?.status === 'ok';
  const liveNatFailed = liveNat?.status === 'error';
  const liveBothFailed =
    Boolean(liveDirect && liveNat) && !liveDirectOk && !liveNatOk;
  const iceBroken =
    (!webrtc.planned && !webrtc.iceValid) || (iceProbeError && !liveNat);
  const permBlocked = rtcActive && webrtc.viewerCanConnect === false;
  const signalBlocked =
    statuses.gateway === 'error' ||
    statuses.hbbsEdge === 'error' ||
    statuses.hbbsNode === 'error';
  const signalReady =
    rtcActive &&
    webrtc.iceValid &&
    !iceProbeError &&
    !permBlocked &&
    statuses.gateway === 'ok' &&
    statuses.hbbsNode === 'ok';

  const browserIceBroken = iceBroken || (liveNatFailed && !liveDirectOk);
  const browserIceWarn =
    !browserIceBroken &&
    ((liveNatFailed && liveDirectOk) || (iceProbeWarn && !liveNatOk));
  const browserIceFlowing = liveNat
    ? liveNatOk
    : rtcActive &&
      webrtc.iceValid &&
      !iceProbeError &&
      !permBlocked &&
      !iceProbeWarn;
  const peerIceBroken =
    iceBroken ||
    permBlocked ||
    (rtcActive && peerFailed) ||
    (liveNatFailed && !liveDirectOk);
  const peerIceWarn =
    !peerIceBroken &&
    ((liveNatFailed && liveDirectOk) || (iceProbeWarn && !liveNatOk));
  const peerIceFlowing = liveNat
    ? liveNatOk
    : signalReady &&
      !iceProbeWarn &&
      (!deviceEval.hasDevice ||
        (deviceEval.allReady && deviceEval.webrtcCapable));

  // Center horizontal mainline: Browser Entry ===(WebRTC P2P)===> Target Peer
  const p2pGeo = splitLine(nB.r + 4, nB.cy, nP.l - 6, nP.cy);
  // Symmetric lower NAT-discovery curves: both endpoints directly query STUN / TURN
  const biGeo = splitCubic(
    nB.cx,
    nB.b + 4,
    nB.cx,
    nI.cy,
    (nB.cx + nI.l) / 2,
    nI.cy,
    nI.l - 5,
    nI.cy,
  );
  const piGeo = splitCubic(
    nP.cx,
    nP.b + 4,
    nP.cx,
    nI.cy,
    (nP.cx + nI.r) / 2,
    nI.cy,
    nI.r + 5,
    nI.cy,
  );

  type P2pRailMode =
    | 'planned'
    | 'disabled'
    | 'blocked_perm'
    | 'blocked_ice'
    | 'blocked_ice_probe'
    | 'blocked_signal'
    | 'blocked_peer'
    | 'fallback'
    | 'live_direct_ok'
    | 'live_direct_fail_nat_ok'
    | 'live_direct_fail'
    | 'live_shared_error'
    | 'warn_ice'
    | 'probing'
    | 'ready'
    | 'pending';

  let p2pMode: P2pRailMode = 'disabled';
  if (webrtc.planned) {
    p2pMode = 'planned';
  } else if (!draftEnabled || !webrtc.enabled) {
    p2pMode = 'disabled';
  } else if (permBlocked) {
    p2pMode = 'blocked_perm';
  } else if (!webrtc.iceValid) {
    p2pMode = 'blocked_ice';
  } else if (webrtc.p2pProbing) {
    p2pMode = 'probing';
  } else if (liveDirectOk) {
    p2pMode = 'live_direct_ok';
  } else if (liveDirect && liveNatOk) {
    p2pMode = 'live_direct_fail_nat_ok';
  } else if (signalBlocked) {
    p2pMode = 'blocked_signal';
  } else if (peerFailed) {
    p2pMode = 'blocked_peer';
  } else if (peerPending) {
    p2pMode = 'pending';
  } else if (deviceEval.hasDevice && !deviceEval.webrtcCapable) {
    p2pMode = 'fallback';
  } else if (liveDirect) {
    p2pMode = 'live_direct_fail';
  } else if (webrtc.p2pProbe?.status === 'error') {
    p2pMode = 'live_shared_error';
  } else if (iceProbeError) {
    p2pMode = 'blocked_ice_probe';
  } else if (webrtc.iceProbing) {
    p2pMode = 'probing';
  } else if (iceProbeWarn) {
    p2pMode = 'warn_ice';
  } else if (statuses.gateway === 'ok' && statuses.hbbsNode === 'ok') {
    p2pMode = 'ready';
  } else {
    p2pMode = 'pending';
  }

  const p2pBroken =
    p2pMode === 'blocked_perm' ||
    p2pMode === 'blocked_ice' ||
    p2pMode === 'blocked_ice_probe' ||
    p2pMode === 'blocked_signal' ||
    p2pMode === 'blocked_peer' ||
    p2pMode === 'live_direct_fail' ||
    p2pMode === 'live_shared_error';

  const p2pJump =
    p2pMode === 'blocked_ice' ||
    p2pMode === 'blocked_ice_probe' ||
    p2pMode === 'warn_ice'
      ? 'grp-rtc-ice'
      : p2pMode === 'blocked_signal'
        ? statuses.gateway === 'error'
          ? 'grp-proxy'
          : 'grp-servers'
        : p2pMode === 'blocked_perm' ||
            p2pMode === 'blocked_peer' ||
            p2pMode === 'fallback' ||
            p2pMode === 'live_direct_ok' ||
            p2pMode === 'live_direct_fail_nat_ok' ||
            p2pMode === 'live_direct_fail' ||
            p2pMode === 'live_shared_error' ||
            p2pMode === 'ready'
          ? 'grp-rtc-access'
          : 'grp-rtc-policy';

  const peerBlockerReason = deviceEval.firstBlockerKey
    ? intl.formatMessage({
        id: `pages.webClientSettings.${deviceEval.firstBlockerKey}`,
        defaultMessage: 'Device not ready',
      })
    : '';

  const p2pLabel = (() => {
    switch (p2pMode) {
      case 'planned':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailPlanned',
          defaultMessage: 'WebRTC P2P Direct (Stage 3 Plan)',
        });
      case 'disabled':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailDisabled',
          defaultMessage:
            'WebRTC P2P Disabled · All sessions use Controlled Relay',
        });
      case 'blocked_perm':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailBlockedPerm',
          defaultMessage:
            'WebRTC P2P Blocked · Account lacks Web Control permission',
        });
      case 'blocked_ice':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailBlockedIce',
          defaultMessage: 'WebRTC P2P Blocked · Invalid STUN / TURN URI',
        });
      case 'blocked_ice_probe':
        if (webrtc.iceProbe?.code === 'turn_auth_failed') {
          return intl.formatMessage(
            {
              id: 'pages.webClientSettings.topo.p2pRailTurnAuthFail',
              defaultMessage:
                'WebRTC P2P Blocked · TURN authentication failed ({code})',
            },
            { code: webrtc.iceProbe.errorCode ?? 401 },
          );
        }
        if (webrtc.iceProbe?.code === 'webrtc_unavailable') {
          return intl.formatMessage({
            id: 'pages.webClientSettings.topo.p2pRailUnavailable',
            defaultMessage:
              'WebRTC P2P Unavailable · Browser does not expose RTCPeerConnection',
          });
        }
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailIceUnreachable',
          defaultMessage:
            'WebRTC P2P Blocked · No ICE candidates gathered (check UDP / ICE servers)',
        });
      case 'blocked_signal':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailBlockedSignal',
          defaultMessage:
            'WebRTC P2P Blocked · Gateway or hbbs signaling unreachable',
        });
      case 'blocked_peer':
        return peerBlockerReason
          ? intl.formatMessage(
              {
                id: 'pages.webClientSettings.topo.p2pRailBlockedPeerDetail',
                defaultMessage: 'WebRTC P2P Blocked · {reason}',
              },
              { reason: peerBlockerReason },
            )
          : intl.formatMessage({
              id: 'pages.webClientSettings.topo.p2pRailBlockedPeer',
              defaultMessage:
                'WebRTC P2P Blocked · Device or permission not ready',
            });
      case 'fallback':
        return intl.formatMessage(
          {
            id: 'pages.webClientSettings.topo.p2pRailFallbackVersion',
            defaultMessage:
              'Target device {version} does not support WebRTC · Uses hbbr relay',
          },
          {
            version: deviceEval.version ? `v${deviceEval.version}` : '< 1.5.0',
          },
        );
      case 'live_direct_ok': {
        const ms = liveDirect?.latencyMs ?? 0;
        return liveDirect?.remoteAddress
          ? intl.formatMessage(
              {
                id: 'pages.webClientSettings.topo.p2pDirectLiveOkAddr',
                defaultMessage:
                  'LAN / Overlay Direct · Connected {addr} ({ms}ms)',
              },
              { addr: liveDirect.remoteAddress, ms },
            )
          : intl.formatMessage(
              {
                id: 'pages.webClientSettings.topo.p2pDirectLiveOk',
                defaultMessage: 'LAN / Overlay Direct · Connected ({ms}ms)',
              },
              { ms },
            );
      }
      case 'live_direct_fail_nat_ok':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pDirectLiveFailNatOk',
          defaultMessage: 'LAN / Overlay Direct · Unavailable',
        });
      case 'live_direct_fail':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pDirectLiveFail',
          defaultMessage: 'LAN / Overlay Direct · Unreachable',
        });
      case 'live_shared_error':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pLiveSharedFail',
          defaultMessage: 'Live P2P Handshake Failed',
        });
      case 'warn_ice':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pDirectUntested',
          defaultMessage: 'LAN / Overlay Direct',
        });
      case 'probing':
        return webrtc.p2pProbing
          ? intl.formatMessage({
              id: 'pages.webClientSettings.topo.p2pDualProbing',
              defaultMessage: 'Testing Direct & Public NAT…',
            })
          : intl.formatMessage({
              id: 'pages.webClientSettings.topo.p2pRailProbing',
              defaultMessage: 'WebRTC P2P · Probing STUN / TURN NAT discovery…',
            });
      case 'ready':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pDirectUntested',
          defaultMessage: 'LAN / Overlay Direct',
        });
      default:
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailPending',
          defaultMessage: 'WebRTC P2P Enabled · Signaling probe pending',
        });
    }
  })();

  const p2pChipTone: WireChipDef['tone'] = p2pBroken
    ? 'error'
    : p2pMode === 'live_direct_ok'
      ? 'ok'
      : p2pMode === 'ready'
        ? 'primary'
        : p2pMode === 'fallback' ||
            p2pMode === 'live_direct_fail_nat_ok' ||
            p2pMode === 'warn_ice' ||
            p2pMode === 'probing'
          ? 'warn'
          : 'idle';

  const p2pFlowing = p2pMode === 'ready' || p2pMode === 'live_direct_ok';
  const paths: WirePathDef[] = [
    {
      id: 'p2p',
      ...p2pGeo,
      broken: p2pBroken,
      color: p2pBroken
        ? 'var(--wcs-error)'
        : p2pMode === 'live_direct_ok'
          ? 'var(--wcs-success)'
          : p2pMode === 'ready' || p2pMode === 'pending'
            ? 'var(--wcs-primary)'
            : p2pMode === 'fallback' ||
                p2pMode === 'live_direct_fail_nat_ok' ||
                p2pMode === 'warn_ice' ||
                p2pMode === 'probing'
              ? 'var(--wcs-warning)'
              : 'var(--wcs-muted)',
      strokeWidth: 2.6,
      styleKind: p2pFlowing
        ? 'flowingFast'
        : p2pMode === 'probing'
          ? 'probing'
          : 'dashed',
      marker: p2pBroken
        ? 'r-arr-error'
        : p2pMode === 'live_direct_ok'
          ? 'r-arr-ok'
          : p2pMode === 'ready' || p2pMode === 'pending'
            ? 'w-arr-primary'
            : p2pMode === 'fallback' ||
                p2pMode === 'live_direct_fail_nat_ok' ||
                p2pMode === 'warn_ice' ||
                p2pMode === 'probing'
              ? 'w-arr-warn'
              : 'w-arr-idle',
      packet: p2pFlowing,
      dur: '1.8s',
      jump: p2pJump,
    },
    {
      id: 'bi',
      ...biGeo,
      broken: browserIceBroken || liveBothFailed,
      color:
        browserIceBroken || liveBothFailed
          ? 'var(--wcs-error)'
          : browserIceWarn
            ? 'var(--wcs-warning)'
            : rtcActive
              ? 'var(--wcs-purple)'
              : 'var(--wcs-muted)',
      strokeWidth: 1.8,
      styleKind: webrtc.p2pProbing
        ? 'probing'
        : browserIceFlowing
          ? 'flowing'
          : 'dashed',
      marker:
        browserIceBroken || liveBothFailed
          ? 'r-arr-error'
          : browserIceWarn
            ? 'w-arr-warn'
            : rtcActive
              ? 'w-arr-purple'
              : 'w-arr-idle',
      packet: browserIceFlowing && !webrtc.p2pProbing,
      dur: '1.8s',
      jump: 'grp-rtc-ice',
    },
    {
      id: 'pi',
      ...piGeo,
      broken: peerIceBroken || liveBothFailed,
      color:
        peerIceBroken || liveBothFailed
          ? 'var(--wcs-error)'
          : peerIceWarn
            ? 'var(--wcs-warning)'
            : rtcActive
              ? 'var(--wcs-purple)'
              : 'var(--wcs-muted)',
      strokeWidth: 1.8,
      styleKind: webrtc.p2pProbing
        ? 'probing'
        : peerIceFlowing
          ? 'flowing'
          : 'dashed',
      marker:
        peerIceBroken || liveBothFailed
          ? 'r-arr-error'
          : peerIceWarn
            ? 'w-arr-warn'
            : rtcActive
              ? 'w-arr-purple'
              : 'w-arr-idle',
      packet: peerIceFlowing && !webrtc.p2pProbing,
      dur: '1.8s',
      jump: 'grp-rtc-ice',
    },
  ];

  const chips: WireChipDef[] = [
    {
      id: 'w-rail-chip',
      x: p2pGeo.midX,
      y: p2pBroken ? p2pGeo.midY - 24 : p2pGeo.midY,
      label: p2pLabel,
      tone: p2pChipTone,
      jump: p2pJump,
    },
  ];

  return { paths, chips };
}
