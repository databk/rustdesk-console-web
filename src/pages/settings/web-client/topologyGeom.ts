import type { useIntl } from '@umijs/max';
import type { EvaluatedDeviceReadiness, NodeTone } from './helpers';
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
}

export function computeUnifiedTopologyGeom(
  getBox: (key: string) => NodeBox | null,
  statuses: TopologyNodeStatuses,
  deviceEval: EvaluatedDeviceReadiness,
  intl: IntlShape,
  draftEnabled: boolean,
  webrtc: WebRtcTopologyInput,
): { paths: WirePathDef[]; chips: WireChipDef[] } | null {
  const nB = getBox('u-browser');
  const nC = getBox('u-console');
  const nS = getBox('u-hbbs');
  const nR = getBox('u-hbbr');
  const nI = getBox('u-ice');
  const nP = getBox('u-peer');
  if (!nB || !nC || !nS || !nR || !nI || !nP) return null;

  const cMidX = (nC.r + nS.l) / 2;
  const pMidX = (nS.r + nP.l) / 2;
  const peerFailed =
    deviceEval.hasDevice && deviceEval.checks.some((c) => c.tone === 'error');
  const peerPending =
    deviceEval.hasDevice && !deviceEval.allReady && !peerFailed;
  const hbbsPeerLink: NodeTone = !draftEnabled
    ? 'idle'
    : peerFailed
      ? 'error'
      : peerPending
        ? 'idle'
        : statuses.hbbsNode === 'ok'
          ? 'ok'
          : 'idle';
  const hbbrPeerLink: NodeTone = !draftEnabled
    ? 'idle'
    : peerFailed
      ? 'error'
      : peerPending
        ? 'idle'
        : statuses.hbbsNode === 'ok' && statuses.hbbr === 'ok'
          ? 'ok'
          : 'idle';

  const rtcActive = !webrtc.planned && draftEnabled && webrtc.enabled;
  const iceBroken = !webrtc.planned && !webrtc.iceValid;
  const signalBlocked =
    statuses.gateway === 'error' ||
    statuses.hbbsEdge === 'error' ||
    statuses.hbbsNode === 'error';
  const signalReady =
    rtcActive &&
    webrtc.iceValid &&
    statuses.gateway === 'ok' &&
    statuses.hbbsNode === 'ok';
  const ipBroken = iceBroken || (rtcActive && peerFailed);
  const ipFlowing =
    signalReady &&
    (!deviceEval.hasDevice ||
      (deviceEval.allReady && deviceEval.webrtcCapable));

  const bcGeo = splitLine(nB.r + 3, nB.cy, nC.l - 5, nC.cy);
  const csGeo = splitCubic(
    nC.r + 3,
    nC.cy - 10,
    cMidX,
    nC.cy - 10,
    cMidX,
    nS.cy,
    nS.l - 5,
    nS.cy,
  );
  const crGeo = splitLine(nC.r + 3, nC.cy, nR.l - 5, nR.cy);
  const ciGeo = splitCubic(
    nC.r + 3,
    nC.cy + 16,
    nC.r + 18,
    nC.cy + 24,
    nC.r + 36,
    nI.cy,
    nI.l - 5,
    nI.cy,
  );
  const spGeo = splitCubic(
    nS.r + 3,
    nS.cy,
    pMidX,
    nS.cy,
    pMidX,
    nP.cy - 10,
    nP.l - 5,
    nP.cy - 10,
  );
  const rpGeo = splitLine(nR.r + 3, nR.cy, nP.l - 5, nP.cy);
  const ipGeo = splitCubic(
    nI.r + 3,
    nI.cy,
    pMidX,
    nI.cy,
    pMidX,
    nP.cy + 10,
    nP.l - 5,
    nP.cy + 10,
  );

  const railY = Math.max(nI.b, nB.b, nP.b) + 16;
  const rad = 12;
  const railMidX = (nB.cx + nP.cx) / 2;
  const p2pD = `M ${nB.cx} ${nB.b + 4} L ${nB.cx} ${railY - rad} Q ${nB.cx} ${railY} ${nB.cx + rad} ${railY} L ${nP.cx - rad} ${railY} Q ${nP.cx} ${railY} ${nP.cx} ${railY - rad} L ${nP.cx} ${nP.b + 6}`;
  const p2pFirstHalfD = `M ${nB.cx} ${nB.b + 4} L ${nB.cx} ${railY - rad} Q ${nB.cx} ${railY} ${nB.cx + rad} ${railY} L ${railMidX} ${railY}`;
  const p2pSecondHalfD = `M ${railMidX} ${railY} L ${nP.cx - rad} ${railY} Q ${nP.cx} ${railY} ${nP.cx} ${railY - rad} L ${nP.cx} ${nP.b + 6}`;

  type P2pRailMode =
    | 'planned'
    | 'disabled'
    | 'blocked_ice'
    | 'blocked_signal'
    | 'blocked_peer'
    | 'fallback'
    | 'ready'
    | 'pending';

  let p2pMode: P2pRailMode = 'disabled';
  if (webrtc.planned) {
    p2pMode = 'planned';
  } else if (!draftEnabled || !webrtc.enabled) {
    p2pMode = 'disabled';
  } else if (!webrtc.iceValid) {
    p2pMode = 'blocked_ice';
  } else if (signalBlocked) {
    p2pMode = 'blocked_signal';
  } else if (peerFailed) {
    p2pMode = 'blocked_peer';
  } else if (peerPending) {
    p2pMode = 'pending';
  } else if (deviceEval.hasDevice && !deviceEval.webrtcCapable) {
    p2pMode = 'fallback';
  } else if (statuses.gateway === 'ok' && statuses.hbbsNode === 'ok') {
    p2pMode = 'ready';
  } else {
    p2pMode = 'pending';
  }

  const p2pBroken =
    p2pMode === 'blocked_ice' ||
    p2pMode === 'blocked_signal' ||
    p2pMode === 'blocked_peer';

  const p2pJump =
    p2pMode === 'blocked_ice'
      ? 'grp-rtc-ice'
      : p2pMode === 'blocked_signal'
        ? statuses.gateway === 'error'
          ? 'grp-proxy'
          : 'grp-servers'
        : p2pMode === 'blocked_peer'
          ? 'grp-access'
          : p2pMode === 'fallback'
            ? 'grp-rtc-req'
            : 'grp-rtc-policy';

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
      case 'blocked_ice':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailBlockedIce',
          defaultMessage: 'WebRTC P2P Blocked · Invalid STUN / TURN URI',
        });
      case 'blocked_signal':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailBlockedSignal',
          defaultMessage:
            'WebRTC P2P Blocked · Gateway or hbbs signaling unreachable',
        });
      case 'blocked_peer':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailBlockedPeer',
          defaultMessage: 'WebRTC P2P Blocked · Device or permission not ready',
        });
      case 'fallback':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRailFallback',
          defaultMessage:
            'Selected device unavailable or < 1.5.0 · Falls back to hbbr relay',
        });
      case 'ready':
        return intl.formatMessage({
          id: 'pages.webClientSettings.topo.p2pRail',
          defaultMessage:
            'WebRTC P2P DataChannel · Auto-fallback to hbbr after 2.5s',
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
    : p2pMode === 'ready'
      ? 'primary'
      : p2pMode === 'fallback'
        ? 'warn'
        : 'idle';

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
      flatLabel: true,
      jump: 'grp-servers',
      focus: 'fRelayServerUrl',
    },
    {
      id: 'ci',
      ...ciGeo,
      broken: iceBroken,
      color: iceBroken
        ? 'var(--wcs-error)'
        : rtcActive
          ? 'var(--wcs-purple)'
          : 'var(--wcs-muted)',
      styleKind: signalReady ? 'flowing' : 'dashed',
      marker: iceBroken
        ? 'r-arr-error'
        : rtcActive
          ? 'w-arr-purple'
          : 'w-arr-idle',
      packet: signalReady,
      dur: '1.7s',
      jump: 'grp-rtc-ice',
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
    {
      id: 'ip',
      ...ipGeo,
      broken: ipBroken,
      color: ipBroken
        ? 'var(--wcs-error)'
        : rtcActive
          ? 'var(--wcs-purple)'
          : 'var(--wcs-muted)',
      styleKind: ipFlowing ? 'flowing' : 'dashed',
      marker: ipBroken
        ? 'r-arr-error'
        : rtcActive
          ? 'w-arr-purple'
          : 'w-arr-idle',
      packet: ipFlowing,
      dur: '1.7s',
      jump: 'grp-rtc-ice',
    },
    {
      id: 'p2p',
      d: p2pD,
      firstHalfD: p2pFirstHalfD,
      secondHalfD: p2pSecondHalfD,
      midX: railMidX,
      midY: railY,
      broken: p2pBroken,
      color: p2pBroken
        ? 'var(--wcs-error)'
        : p2pMode === 'ready' || p2pMode === 'pending'
          ? 'var(--wcs-primary)'
          : p2pMode === 'fallback'
            ? 'var(--wcs-warning)'
            : 'var(--wcs-muted)',
      styleKind: p2pMode === 'ready' ? 'flowingFast' : 'dashed',
      marker: p2pBroken
        ? 'r-arr-error'
        : p2pMode === 'ready' || p2pMode === 'pending'
          ? 'w-arr-primary'
          : p2pMode === 'fallback'
            ? 'w-arr-warn'
            : 'w-arr-idle',
      packet: p2pMode === 'ready',
      dur: '2.2s',
      jump: p2pJump,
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
    {
      id: 'w-rail-chip',
      x: railMidX,
      y: railY + 21,
      label: p2pLabel,
      tone: p2pChipTone,
      jump: p2pJump,
    },
  ];

  return { paths, chips };
}
