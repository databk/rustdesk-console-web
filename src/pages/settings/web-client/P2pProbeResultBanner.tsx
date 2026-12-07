import { useIntl } from '@umijs/max';
import classNames from 'classnames';
import React from 'react';
import type {
  P2pHandshakeProbeResult,
  P2pPathProbeResult,
} from '@/features/web-client/core/p2p-probe';
import styles from './index.less';

export type StatusTone = 'ok' | 'warn' | 'error' | 'primary' | 'idle';

export function toneTextClass(tone: StatusTone): string {
  if (tone === 'ok') return styles.toneOk;
  if (tone === 'warn') return styles.toneWarn;
  if (tone === 'error') return styles.toneError;
  if (tone === 'primary') return styles.tonePrimary;
  return styles.toneIdle;
}

export function toneDotClass(tone: StatusTone): string {
  if (tone === 'ok') return styles.dotOk;
  if (tone === 'warn') return styles.dotWarn;
  if (tone === 'error') return styles.dotError;
  if (tone === 'primary') return styles.dotPrimary;
  return styles.dotIdle;
}

export interface P2pProbeResultBannerProps {
  probing?: boolean;
  probe?: P2pHandshakeProbeResult;
}

export const P2pProbeResultBanner: React.FC<P2pProbeResultBannerProps> = ({
  probing = false,
  probe,
}) => {
  const intl = useIntl();
  if (!probing && !probe) return null;

  const formatPathMeta = (path: P2pPathProbeResult) => {
    const parts: string[] = [];
    if (
      path.remoteAddress &&
      path.iceServerUsage !== 'turn' &&
      path.candidateType !== 'relay'
    ) {
      parts.push(
        intl.formatMessage(
          {
            id: 'pages.webClientSettings.rtc.p2pProbePeerAddr',
            defaultMessage: 'Peer {addr}',
          },
          { addr: path.remoteAddress },
        ),
      );
    }
    if (path.protocol) {
      parts.push(path.protocol.toUpperCase());
    }
    if (path.latencyMs !== null) {
      parts.push(`${path.latencyMs}ms`);
    }
    return parts.join(' · ');
  };

  const renderBody = () => {
    if (probing) {
      return intl.formatMessage({
        id: 'pages.webClientSettings.rtc.p2pProbing',
        defaultMessage:
          'Running live WebRTC P2P handshake with target device (non-intrusive, disconnects immediately)…',
      });
    }
    const res = probe!;
    if (res.direct && res.nat) {
      const directOk = res.direct.status === 'ok';
      const natOk = res.nat.status === 'ok';
      const directDetail = directOk
        ? intl.formatMessage(
            {
              id: 'pages.webClientSettings.rtc.p2pPathOkDetail',
              defaultMessage: 'Connected · {meta}',
            },
            { meta: formatPathMeta(res.direct) },
          )
        : intl.formatMessage({
            id: 'pages.webClientSettings.rtc.p2pDirectFailReason',
            defaultMessage:
              'Unavailable · Check LAN/overlay reachability or firewall',
          });
      const natOkLabel =
        res.nat.iceServerUsage === 'turn' || res.nat.candidateType === 'relay'
          ? intl.formatMessage(
              {
                id: 'pages.webClientSettings.rtc.p2pNatTurnOkDetail',
                defaultMessage: 'Connected · TURN · {meta}',
              },
              { meta: formatPathMeta(res.nat) },
            )
          : intl.formatMessage(
              {
                id: 'pages.webClientSettings.rtc.p2pNatStunOkDetail',
                defaultMessage: 'Connected · {meta}',
              },
              { meta: formatPathMeta(res.nat) },
            );
      const natDetail = natOk
        ? natOkLabel
        : res.nat.code === 'same_nat_no_hairpin'
          ? intl.formatMessage({
              id: 'pages.webClientSettings.rtc.p2pNatSameNatReason',
              defaultMessage:
                'Unavailable · Same public IP (NAT hairpinning may be off)',
            })
          : intl.formatMessage({
              id: 'pages.webClientSettings.rtc.p2pNatFailReason',
              defaultMessage:
                'Unavailable · Check UDP firewall or configure TURN',
            });
      const directTone: StatusTone = directOk ? 'ok' : natOk ? 'warn' : 'error';
      const natTone: StatusTone = natOk ? 'ok' : directOk ? 'warn' : 'error';
      return (
        <div className={styles.p2pProbeList}>
          <div
            className={classNames(
              styles.p2pProbeRow,
              toneTextClass(directTone),
            )}
          >
            <span
              className={classNames(styles.pingCore, toneDotClass(directTone))}
              style={{ width: 6, height: 6, flexShrink: 0 }}
            />
            <span className={styles.p2pProbeRowLabel}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.rtc.p2pRowDirectLabel',
                defaultMessage: 'LAN / Overlay Direct:',
              })}
            </span>
            <span>{directDetail}</span>
          </div>
          <div
            className={classNames(styles.p2pProbeRow, toneTextClass(natTone))}
          >
            <span
              className={classNames(styles.pingCore, toneDotClass(natTone))}
              style={{ width: 6, height: 6, flexShrink: 0 }}
            />
            <span className={styles.p2pProbeRowLabel}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.rtc.p2pRowNatLabel',
                defaultMessage: 'Public NAT / TURN:',
              })}
            </span>
            <span>{natDetail}</span>
          </div>
        </div>
      );
    }
    if (res.status === 'ok') {
      const routeDesc =
        res.iceServerUsage === 'turn' || res.candidateType === 'relay'
          ? intl.formatMessage({
              id: 'pages.webClientSettings.rtc.p2pRouteTurnRelay',
              defaultMessage: 'Relayed via TURN',
            })
          : res.iceServerUsage === 'none' ||
              (res.candidateType === 'host' && res.iceServerUsage !== 'stun')
            ? intl.formatMessage({
                id: 'pages.webClientSettings.rtc.p2pRouteDirectNoIce',
                defaultMessage: 'LAN / overlay direct',
              })
            : res.iceServerUsage === 'stun' ||
                res.candidateType === 'srflx' ||
                res.candidateType === 'prflx'
              ? intl.formatMessage({
                  id: 'pages.webClientSettings.rtc.p2pRouteNatStun',
                  defaultMessage: 'Public NAT traversal',
                })
              : intl.formatMessage({
                  id: 'pages.webClientSettings.rtc.p2pRouteGeneric',
                  defaultMessage: 'WebRTC P2P direct',
                });
      const parts = [routeDesc];
      if (
        res.remoteAddress &&
        res.iceServerUsage !== 'turn' &&
        res.candidateType !== 'relay'
      ) {
        parts.push(
          intl.formatMessage(
            {
              id: 'pages.webClientSettings.rtc.p2pProbePeerAddr',
              defaultMessage: 'Peer {addr}',
            },
            { addr: res.remoteAddress },
          ),
        );
      }
      if (res.protocol) {
        parts.push(res.protocol.toUpperCase());
      }
      if (res.totalLatencyMs !== null) {
        parts.push(`${res.totalLatencyMs}ms`);
      }
      return intl.formatMessage(
        {
          id: 'pages.webClientSettings.rtc.p2pProbeOk',
          defaultMessage: 'Live P2P succeeded: {detail}',
        },
        { detail: parts.join(' · ') },
      );
    }
    if (res.code === 'no_remote_ice') {
      return intl.formatMessage(
        {
          id: 'pages.webClientSettings.rtc.p2pProbeNoRemoteIce',
          defaultMessage:
            'Live P2P failed: peer {ver} answered, but no remote network addresses arrived (ensure hbbs forwards Trickle ICE)',
        },
        { ver: res.peerVersion ? `v${res.peerVersion}` : '' },
      );
    }
    if (res.code === 'peer_no_answer') {
      return intl.formatMessage(
        {
          id: 'pages.webClientSettings.rtc.p2pProbeNoAnswer',
          defaultMessage:
            'Live P2P failed: peer {ver} returned no WebRTC answer (requires client 1.5.0+)',
        },
        { ver: res.peerVersion ? `v${res.peerVersion}` : '' },
      );
    }
    if (res.code === 'peer_offline' || res.code === 'peer_refused') {
      return intl.formatMessage({
        id: 'pages.webClientSettings.rtc.p2pProbeOffline',
        defaultMessage:
          'Live P2P failed: target device is offline or refused rendezvous.',
      });
    }
    if (res.code === 'auth_denied') {
      return intl.formatMessage({
        id: 'pages.webClientSettings.rtc.p2pProbeAuthDenied',
        defaultMessage:
          'Live P2P failed: authorization denied (check Web Client permission and device scope).',
      });
    }
    if (res.code === 'gateway_error') {
      return intl.formatMessage({
        id: 'pages.webClientSettings.rtc.p2pProbeGatewayError',
        defaultMessage:
          'Live P2P failed: could not complete Console WebSocket gateway handshake.',
      });
    }
    return intl.formatMessage(
      {
        id: 'pages.webClientSettings.rtc.p2pProbeTimeout',
        defaultMessage:
          'Live P2P failed: neither LAN/overlay nor NAT traversal connected ({ms}ms; check UDP firewall or configure TURN)',
      },
      { ms: res.totalLatencyMs ?? 0 },
    );
  };

  return (
    <div
      className={classNames(
        styles.p2pProbeResult,
        probing
          ? styles.pillPrimary
          : probe?.status === 'ok'
            ? styles.pillOk
            : styles.pillError,
      )}
      role="status"
    >
      {renderBody()}
    </div>
  );
};
