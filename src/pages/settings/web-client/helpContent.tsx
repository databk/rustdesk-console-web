import { useIntl } from '@umijs/max';
import { Popover, theme } from 'antd';
import classNames from 'classnames';
import React from 'react';
import styles from './index.less';
import type { HelpContent } from './types';

type IntlShape = ReturnType<typeof useIntl>;

export function getHelpContent(intl: IntlShape, helpKey: string): HelpContent {
  switch (helpKey) {
    case 'entry':
      return {
        title: intl.formatMessage({
          id: 'pages.webClientSettings.help.entry.title',
          defaultMessage: 'Why configure Allowed Origins?',
        }),
        lines: [
          intl.formatMessage({
            id: 'pages.webClientSettings.help.entry.line1',
            defaultMessage:
              'Restricts which browser origins may connect to the Web Client gateway, preventing cross-site WebSocket hijacking.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.entry.line2',
            defaultMessage:
              'Port rule: browsers match scheme + host + port strictly. Omit default ports (443 / 80), and include non-default ports (e.g. :21114 or :8443).',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.entry.line3',
            defaultMessage:
              'Defaults to "General Settings → Site → Frontend URL". Allows https:// and loopback http://localhost / 127.0.0.1.',
          }),
        ],
      };
    case 'proxy':
      return {
        title: intl.formatMessage({
          id: 'pages.webClientSettings.help.proxy.title',
          defaultMessage: 'What is the Reverse Proxy Path?',
        }),
        lines: [
          intl.formatMessage({
            id: 'pages.webClientSettings.help.proxy.line1',
            defaultMessage:
              'Public HTTPS deployments usually put Nginx / Caddy / Traefik / 1Panel in front of Console.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.proxy.line2',
            defaultMessage:
              'Normal admin pages use HTTP, while remote desktop uses WebSocket (/api/web-client/socket). Missing Upgrade / Connection headers break connections.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.proxy.line3',
            defaultMessage:
              'No inputs required here—click "Test Connectivity" to run a real browser WebSocket probe.',
          }),
        ],
      };
    case 'console':
      return {
        title: intl.formatMessage({
          id: 'pages.webClientSettings.help.console.title',
          defaultMessage: 'Console Authorization Gateway',
        }),
        lines: [
          intl.formatMessage({
            id: 'pages.webClientSettings.help.console.line1',
            defaultMessage:
              'Verifies login, RBAC permissions, and device ownership before proxying end-to-end encrypted traffic to hbbs/hbbr.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.console.line2',
            defaultMessage:
              'Never decrypts screen frames or passwords, and never exposes internal hbbs/hbbr addresses to browsers.',
          }),
        ],
      };
    case 'servers':
      return {
        title: intl.formatMessage({
          id: 'pages.webClientSettings.help.servers.title',
          defaultMessage: 'Local Auto-Detect vs External Server & Public Key',
        }),
        lines: [
          intl.formatMessage({
            id: 'pages.webClientSettings.help.servers.line1',
            defaultMessage:
              'When hbbs/hbbr run on the same host or Docker network, Console auto-detects them and reads id_ed25519.pub automatically.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.servers.line2',
            defaultMessage:
              'If hbbs/hbbr run on a separate VPS, select "External Server"—traffic is still authorized by Console before forwarding.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.servers.line3',
            defaultMessage:
              'The Ed25519 public key (id_ed25519.pub) is required by the RustDesk protocol for handshake verification and encryption.',
          }),
        ],
      };
    case 'hbbr':
      return {
        title: intl.formatMessage({
          id: 'pages.webClientSettings.help.hbbr.title',
          defaultMessage: 'Relay Server (hbbr)',
        }),
        lines: [
          intl.formatMessage({
            id: 'pages.webClientSettings.help.hbbr.line1',
            defaultMessage:
              'Relays end-to-end encrypted video, input, and file streams (default WS port 21119). Connected exclusively by the Console backend.',
          }),
        ],
      };
    case 'peer':
      return {
        title: intl.formatMessage({
          id: 'pages.webClientSettings.help.peer.title',
          defaultMessage: 'How Target Device Readiness is Checked',
        }),
        lines: [
          intl.formatMessage({
            id: 'pages.webClientSettings.help.peer.line1',
            defaultMessage:
              'Evaluates 4 independent factors: account permission for this device, Console ACTIVE status without duplicate IDs, Console heartbeat online, and hbbs registry status.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.peer.line2',
            defaultMessage:
              'Switch the observed device anytime to pinpoint which factor blocks a connection.',
          }),
        ],
      };
    case 'rtc_policy':
      return {
        title: intl.formatMessage({
          id: 'pages.webClientSettings.help.rtcPolicy.title',
          defaultMessage: 'How WebRTC P2P Works',
        }),
        lines: [
          intl.formatMessage({
            id: 'pages.webClientSettings.help.rtcPolicy.line1',
            defaultMessage:
              'Still authorizes via Console and exchanges signaling via hbbs; once hole-punching succeeds, video flows directly P2P for lower latency and zero relay bandwidth.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.rtcPolicy.line2',
            defaultMessage:
              'If strict NAT/firewalls block P2P, it automatically falls back to the hbbr relay after 2.5 seconds.',
          }),
        ],
      };
    case 'rtc_ice':
      return {
        title: intl.formatMessage({
          id: 'pages.webClientSettings.help.rtcIce.title',
          defaultMessage: 'STUN & TURN Roles',
        }),
        lines: [
          intl.formatMessage({
            id: 'pages.webClientSettings.help.rtcIce.line1',
            defaultMessage:
              'STUN discovers public NAT addresses so peers can attempt direct P2P. TURN provides a fallback relay for symmetric NATs.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.rtcIce.line2',
            defaultMessage:
              'When empty, built-in public STUN servers are used and failed attempts fall back to hbbr seamlessly.',
          }),
        ],
      };
    default:
      return {
        title: intl.formatMessage({
          id: 'pages.webClientSettings.help.rtcReq.title',
          defaultMessage: 'WebRTC Requirements & Control Boundary',
        }),
        lines: [
          intl.formatMessage({
            id: 'pages.webClientSettings.help.rtcReq.line1',
            defaultMessage:
              'Requires RustDesk 1.5.0+ peers and a WebRTC-capable hbbs; older peers automatically remain on Controlled Relay.',
          }),
          intl.formatMessage({
            id: 'pages.webClientSettings.help.rtcReq.line2',
            defaultMessage:
              'Once P2P opens, media flows directly while the browser polls Console every 15s for revocation; disable WebRTC for strict network-layer full relay.',
          }),
        ],
      };
  }
}

export interface SectionHelpButtonProps {
  helpKey: string;
  stopPropagation?: boolean;
}

export const SectionHelpButton: React.FC<SectionHelpButtonProps> = ({
  helpKey,
  stopPropagation = false,
}) => {
  const intl = useIntl();
  const { token } = theme.useToken();
  const help = getHelpContent(intl, helpKey);
  return (
    <Popover
      trigger="click"
      title={help.title}
      content={
        <div
          className={styles.helpPopoverBody}
          style={{ color: token.colorTextSecondary }}
        >
          {help.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      }
    >
      <button
        type="button"
        className={styles.helpBtn}
        aria-label={help.title}
        onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
      >
        ?
      </button>
    </Popover>
  );
};

export interface SettingSectionProps {
  id: string;
  step: string;
  accent: string;
  title: string;
  description: string;
  helpKey: string;
  focused: boolean;
  children: React.ReactNode;
}

export const SettingSection: React.FC<SettingSectionProps> = ({
  id,
  step,
  accent,
  title,
  description,
  helpKey,
  focused,
  children,
}) => (
  <section
    id={id}
    className={classNames(
      styles.settingGroup,
      focused && styles.settingGroupFocused,
    )}
  >
    <div>
      <div className={styles.groupHeader}>
        <span
          className={styles.stepPill}
          style={{ '--step-accent': accent } as React.CSSProperties}
        >
          {step}
        </span>
        <h2 className={styles.groupTitle}>{title}</h2>
        <SectionHelpButton helpKey={helpKey} />
      </div>
      <p className={styles.groupDesc}>{description}</p>
    </div>
    {children}
  </section>
);
