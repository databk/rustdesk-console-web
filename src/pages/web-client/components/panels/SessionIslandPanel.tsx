import {
  EyeInvisibleOutlined,
  LockOutlined,
  PoweroffOutlined,
  SafetyCertificateOutlined,
  StopOutlined,
} from '@ant-design/icons';
import { Button, Switch } from 'antd';
import React from 'react';
import type { KxVersion } from '@/features/web-client/core/crypto';
import type { CredentialStatus } from '@/features/web-client/core/remembered-credentials';
import type { RemoteDisplay } from '@/features/web-client/input/input';
import type { SessionCommand } from '@/features/web-client/worker/contract';
import type { WebRtcRouteInfo } from '@/features/web-client/worker/webrtc-bridge';
import { LegacyEncryptionNotice } from '../../legacy-notice';
import { executeRemoteMacro } from '../../remote-macros';
import styles from '../../styles/workspace.less';
import { formatTransportDetail } from '../../transport-display';
import type { IslandDockEdge, TextFn } from '../../types';
import { PanelHeader } from './PanelHeader';

export interface SessionPanelProps {
  open: boolean;
  onClose?: () => void;
  text: TextFn;
  id: string;
  peerVersion?: string;
  peerHostname?: string;
  peerPlatform?: string;
  connected: boolean;
  displayReady: boolean;
  display?: RemoteDisplay;
  selectedDisplay: number;
  readOnly: boolean;
  inputAllowed: boolean;
  inputReason: string;
  onToggleReadOnly: (enabled: boolean) => void;
  permissions: {
    keyboard: boolean;
    restart: boolean;
    blockInput: boolean;
    privacyMode: boolean;
  };
  privacySupported: boolean;
  privacyMode: boolean;
  privacyPending?: boolean;
  privacyFeedback?: string;
  onTogglePrivacyMode: (enabled: boolean) => void;
  blockInput: boolean;
  blockInputFeedback?: string;
  onToggleBlockInput: (enabled: boolean) => void;
  lockAfterEnd: boolean;
  onToggleLockAfterEnd: (enabled: boolean) => void;
  onRestartRemote: () => void;
  sasEnabled: boolean;
  credentialStatus: CredentialStatus;
  onForgetPassword: () => void;
  activeTransport?: 'webrtc' | 'relay';
  webrtcRoute?: WebRtcRouteInfo;
  fallbackDetail?: string;
  kxVersion?: KxVersion;
  dockEdge: IslandDockEdge;
  onDockEdgeChange: (edge: IslandDockEdge) => void;
  post: (command: SessionCommand) => void;
}

export function SessionIslandPanel({
  open,
  onClose,
  text,
  id,
  peerVersion,
  peerHostname,
  peerPlatform,
  connected,
  displayReady,
  display,
  selectedDisplay,
  readOnly,
  inputAllowed,
  inputReason,
  onToggleReadOnly,
  permissions,
  privacySupported,
  privacyMode,
  privacyPending = false,
  privacyFeedback,
  onTogglePrivacyMode,
  blockInput,
  blockInputFeedback,
  onToggleBlockInput,
  lockAfterEnd,
  onToggleLockAfterEnd,
  onRestartRemote,
  sasEnabled,
  credentialStatus,
  onForgetPassword,
  activeTransport,
  webrtcRoute,
  fallbackDetail,
  kxVersion,
  dockEdge,
  onDockEdgeChange,
  post,
}: SessionPanelProps) {
  return (
    <div className={styles.panelPane} hidden={!open} data-session-options>
      <PanelHeader
        title={text('sessionOptions', 'Session')}
        icon={<SafetyCertificateOutlined aria-hidden="true" />}
        tone={inputAllowed ? 'success' : 'warning'}
        meta={
          <span
            className={styles.panelHeaderMeta}
            data-tone={inputAllowed ? 'success' : 'warning'}
          >
            {text(
              inputAllowed ? 'controlMode' : 'viewOnlyMode',
              inputAllowed ? 'Control' : 'View only',
            )}
          </span>
        }
        onClose={onClose}
        text={text}
      />

      <section className={styles.panelSection}>
        <h4>{text('sessionMode', 'Session mode')}</h4>
        <fieldset
          className={styles.segmentGroup}
          aria-label={text('sessionMode', 'Session mode')}
        >
          <button
            type="button"
            aria-pressed={inputAllowed}
            disabled={!permissions.keyboard}
            onClick={() => onToggleReadOnly(false)}
          >
            {text('controlMode', 'Control')}
          </button>
          <button
            type="button"
            aria-pressed={!inputAllowed}
            onClick={() => onToggleReadOnly(true)}
          >
            {text('viewOnlyMode', 'View only')}
          </button>
        </fieldset>
        {(readOnly || !permissions.keyboard) && (
          <p className={styles.panelHint}>{inputReason}</p>
        )}
      </section>

      <section className={styles.panelSection}>
        <h4>{text('securityControls', 'Privacy & control')}</h4>
        <div className={styles.panelRowGroup}>
          <div className={styles.settingRow}>
            <span className={styles.settingLabelWithIcon}>
              <EyeInvisibleOutlined aria-hidden="true" />
              <span>{text('privacyMode', 'Privacy mode')}</span>
            </span>
            <Switch
              size="small"
              aria-label={text('privacyMode', 'Privacy mode')}
              checked={privacyMode}
              loading={privacyPending}
              disabled={
                !connected ||
                privacyPending ||
                (!privacyMode &&
                  (!inputAllowed ||
                    !privacySupported ||
                    !permissions.privacyMode))
              }
              onChange={onTogglePrivacyMode}
            />
          </div>
          <div className={styles.settingRow}>
            <span className={styles.settingLabelWithIcon}>
              <StopOutlined aria-hidden="true" />
              <span>{text('blockRemoteInput', 'Block remote input')}</span>
            </span>
            <Switch
              size="small"
              aria-label={text('blockRemoteInput', 'Block remote input')}
              checked={blockInput}
              disabled={
                !connected ||
                (!blockInput && (!inputAllowed || !permissions.blockInput))
              }
              onChange={onToggleBlockInput}
            />
          </div>
          <div className={styles.settingRow}>
            <span className={styles.settingLabelWithIcon}>
              <LockOutlined aria-hidden="true" />
              <span>{text('lockAfterSessionEnd', 'Lock on disconnect')}</span>
            </span>
            <Switch
              size="small"
              aria-label={text('lockAfterSessionEnd', 'Lock on disconnect')}
              checked={lockAfterEnd}
              disabled={!connected || (!lockAfterEnd && !inputAllowed)}
              onChange={onToggleLockAfterEnd}
            />
          </div>
        </div>
        {(!privacySupported || !permissions.privacyMode) && (
          <p className={styles.panelHint}>
            {text(
              'privacyModeUnavailable',
              'Privacy mode requires support and permission on the remote device.',
            )}
          </p>
        )}
        {privacyFeedback && (
          <p className={styles.panelHint} role="status">
            {privacyFeedback}
          </p>
        )}
        {blockInputFeedback && (
          <p className={styles.panelHint} role="status">
            {blockInputFeedback}
          </p>
        )}
      </section>

      <section className={styles.panelSection}>
        <h4>{text('remoteActions', 'Remote actions')}</h4>
        <div className={styles.actionRow} data-layout="grid-2">
          <button
            type="button"
            className={styles.actionPillBtn}
            disabled={!inputAllowed || !displayReady || !sasEnabled}
            title={
              !inputAllowed
                ? inputReason
                : !sasEnabled
                  ? text(
                      'sasUnavailable',
                      'The remote client does not support Ctrl+Alt+Del.',
                    )
                  : undefined
            }
            onClick={() => executeRemoteMacro('ctrlAltDel', post)}
          >
            Ctrl+Alt+Del
          </button>
          <button
            type="button"
            className={styles.actionPillBtn}
            disabled={!inputAllowed || !displayReady}
            title={!inputAllowed ? inputReason : undefined}
            onClick={() => executeRemoteMacro('lockScreen', post)}
          >
            <LockOutlined aria-hidden="true" />
            {text('lockScreen', 'Lock remote screen')}
          </button>
        </div>
        <button
          type="button"
          className={styles.actionPillBtn}
          data-tone="danger"
          data-full="true"
          disabled={!inputAllowed || !displayReady || !permissions.restart}
          onClick={onRestartRemote}
        >
          <PoweroffOutlined aria-hidden="true" />
          {text('restartRemote', 'Restart device')}
        </button>
      </section>

      <section className={styles.panelSection}>
        <h4>{text('dockPosition', 'Toolbar dock position')}</h4>
        <fieldset
          className={styles.dockVisualGroup}
          aria-label={text('dockPosition', 'Toolbar dock position')}
        >
          {(
            [
              ['top', 'dockTop', 'Top'],
              ['left', 'dockLeft', 'Left'],
              ['right', 'dockRight', 'Right'],
            ] as const
          ).map(([edge, key, fb]) => (
            <button
              key={edge}
              type="button"
              aria-pressed={dockEdge === edge}
              onClick={() => onDockEdgeChange(edge)}
            >
              <span
                className={styles.dockPreviewScreen}
                data-edge={edge}
                aria-hidden="true"
              />
              <span>{text(key, fb)}</span>
            </button>
          ))}
        </fieldset>
      </section>

      <section className={styles.panelSection}>
        <div className={styles.settingRow}>
          <span>
            {text(
              credentialStatus === 'saved'
                ? 'credentialSaved'
                : 'credentialNone',
              credentialStatus === 'saved'
                ? 'Device password saved in this browser'
                : 'No saved device password',
            )}
          </span>
          {credentialStatus === 'saved' && (
            <Button size="small" onClick={onForgetPassword}>
              {text('forgetPassword', 'Forget password')}
            </Button>
          )}
        </div>
        {credentialStatus === 'unavailable' && (
          <p className={styles.panelHint} role="status">
            {text(
              'credentialUnavailable',
              'Saved passwords are unavailable in this browser.',
            )}
          </p>
        )}
        {credentialStatus === 'forgotten' && (
          <p className={styles.panelHint} role="status">
            {text('credentialForgotten', 'Saved password cleared.')}
          </p>
        )}
        <details className={styles.detailsBox}>
          <summary>{text('connectionDetails', 'Connection details')}</summary>
          <dl className={styles.connectionInfo}>
            <dt>{text('id', 'Remote device ID')}</dt>
            <dd>{id}</dd>
            {peerHostname && (
              <>
                <dt>{text('deviceColumnName', 'Device')}</dt>
                <dd>
                  {peerHostname}
                  {peerPlatform ? ` (${peerPlatform})` : ''}
                </dd>
              </>
            )}
            <dt>{text('remoteVersion', 'Remote client')}</dt>
            <dd>{peerVersion || '—'}</dd>
            <dt>{text('display', 'Monitor')}</dt>
            <dd>
              {display
                ? `${selectedDisplay + 1} · ${display.width} × ${display.height}`
                : '—'}
            </dd>
            <dt>{text('encryption', 'Encryption')}</dt>
            <dd>
              {activeTransport === 'webrtc'
                ? text('dtlsEncryption', 'DTLS (WebRTC)')
                : kxVersion === undefined
                  ? '—'
                  : kxVersion === 0
                    ? text('legacyBadge', 'Legacy encryption')
                    : text('newEncryption', 'New key exchange')}
            </dd>
            <dt>{text('connectionRoute', 'Connection')}</dt>
            <dd>
              {formatTransportDetail(
                activeTransport ?? 'relay',
                webrtcRoute,
                text,
              )}
            </dd>
            {fallbackDetail && (
              <>
                <dt>{text('webrtcStatus', 'WebRTC')}</dt>
                <dd>{fallbackDetail}</dd>
              </>
            )}
          </dl>
          {kxVersion === 0 && activeTransport !== 'webrtc' && (
            <div style={{ marginTop: 8 }}>
              <LegacyEncryptionNotice text={text} version={peerVersion} />
            </div>
          )}
        </details>
      </section>
    </div>
  );
}
