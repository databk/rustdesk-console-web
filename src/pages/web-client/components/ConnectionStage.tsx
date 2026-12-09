import {
  ArrowLeftOutlined,
  CameraOutlined,
  DesktopOutlined,
  ReloadOutlined,
  SwapOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { Button, Checkbox, Input } from 'antd';
import React, { useId } from 'react';
import type { CredentialStatus } from '@/features/web-client/core/remembered-credentials';
import type {
  SessionState,
  WindowsSessionsInfo,
} from '@/features/web-client/core/session';
import type { WebRtcRouteInfo } from '@/features/web-client/worker/webrtc-bridge';
import type { AutoReconnectState } from '../hooks/auto-reconnect';
import styles from '../styles/workspace.less';
import {
  formatTransportDetail,
  resolveTransportTone,
} from '../transport-display';
import type { SessionMode, TextFn } from '../types';

function resolveStepStates(
  state: SessionState,
  displayReady: boolean,
): ('pending' | 'active' | 'done' | 'error')[] {
  if (state === 'failed') return ['done', 'error', 'pending', 'pending'];
  if (state === 'connecting')
    return ['active', 'pending', 'pending', 'pending'];
  if (state === 'securing') return ['done', 'active', 'pending', 'pending'];
  if (
    state === 'checkingCredentials' ||
    state === 'automaticAuthenticating' ||
    state === 'authenticating' ||
    state === 'awaitingApproval' ||
    state === 'twoFactor'
  ) {
    return ['done', 'done', 'active', 'pending'];
  }
  if (state === 'connected') {
    return ['done', 'done', 'done', displayReady ? 'done' : 'active'];
  }
  return ['pending', 'pending', 'pending', 'pending'];
}

export function ConnectionStage({
  id,
  deviceName,
  mode = 'desktop',
  state,
  activeSession,
  displayReady,
  displayTransitioning = false,
  windowsSessions,
  windowsSessionMismatch,
  reconnectState,
  onSelectWindowsSession,
  onReconnectNow,
  onCancelAutoReconnect,
  activeTransport,
  webrtcRoute,
  attemptingWebRtc,
  password,
  onPasswordChange,
  twoFactorCode,
  onTwoFactorChange,
  rememberPassword,
  onRememberChange,
  credentialStatus,
  account,
  error,
  onSubmitPassword,
  onSubmitTwoFactor,
  onClearTwoFactorError,
  onDisconnect,
  onRetry,
  onRetryRelay,
  onBackToLobby,
  text,
}: {
  id: string;
  deviceName?: string;
  mode?: SessionMode;
  state: SessionState;
  activeSession: boolean;
  displayReady: boolean;
  displayTransitioning?: boolean;
  windowsSessions?: WindowsSessionsInfo;
  windowsSessionMismatch?: { expected: number; current: number };
  reconnectState?: AutoReconnectState;
  onSelectWindowsSession?: (sid: number) => void;
  onReconnectNow?: () => void;
  onCancelAutoReconnect?: () => void;
  activeTransport?: 'webrtc' | 'relay';
  webrtcRoute?: WebRtcRouteInfo;
  attemptingWebRtc: boolean;
  password: string;
  onPasswordChange: (value: string) => void;
  twoFactorCode: string;
  onTwoFactorChange: (value: string) => void;
  rememberPassword: boolean;
  onRememberChange: (checked: boolean) => void;
  credentialStatus: CredentialStatus;
  account?: string;
  error: string;
  onSubmitPassword: () => void;
  onSubmitTwoFactor: () => void;
  onClearTwoFactorError: () => void;
  onDisconnect: () => void;
  onRetry?: () => void;
  onRetryRelay?: () => void;
  onBackToLobby?: () => void;
  text: TextFn;
}) {
  const twoFactorErrorId = `${useId()}-2fa-error`;
  const connected = state === 'connected';
  const authenticating = ['authenticating', 'awaitingApproval'].includes(state);
  const twoFactor = state === 'twoFactor';
  const choosingWindowsSession =
    connected && !!windowsSessions && windowsSessions.sessions.length > 1;
  const reconnecting = !!reconnectState?.active;
  const failedOrClosed = state === 'failed' || state === 'closed';
  const stepStates = resolveStepStates(
    reconnecting ? 'connecting' : state,
    displayReady,
  );
  const stepLabels = [
    text('stageStepConnect', 'Connect'),
    text('stageStepSecure', 'Encrypt'),
    text('stageStepAuth', 'Verify'),
    text('stageStepFrame', 'Display'),
  ];

  return (
    <div className={styles.stageOverlay}>
      <div className={styles.stageCard}>
        {(activeSession || state === 'failed' || reconnecting) && (
          <div className={styles.stageHeader}>
            <span className={styles.stageIcon}>
              {mode === 'camera' ? <CameraOutlined /> : <DesktopOutlined />}
            </span>
            <div className={styles.stageHeading}>
              <h2>
                {reconnecting
                  ? text(
                      'reconnectingTitle',
                      'Reconnecting ({attempt}/{max})',
                      {
                        attempt: reconnectState.attempt,
                        max: reconnectState.maxAttempts,
                      },
                    )
                  : choosingWindowsSession
                    ? text('windowsSessionTitle', 'Select Windows session')
                    : connected && displayTransitioning
                      ? text(
                          'displayTransitionTitle',
                          'Remote desktop is switching',
                        )
                      : text(
                          twoFactor
                            ? 'twoFactorTitle'
                            : authenticating
                              ? 'authTitle'
                              : connected
                                ? 'waitingFrame'
                                : activeSession
                                  ? `state.${state}`
                                  : 'state.failed',
                          twoFactor
                            ? 'Enter the verification code'
                            : authenticating
                              ? 'Approve your connection'
                              : connected
                                ? 'Waiting for the desktop'
                                : activeSession
                                  ? state === 'checkingCredentials'
                                    ? 'Checking saved password'
                                    : state === 'automaticAuthenticating'
                                      ? 'Signing in'
                                      : state
                                  : 'Connection failed',
                        )}
              </h2>
              <div className={styles.stageTargetLine}>
                <span>{deviceName ? `${deviceName} · ${id}` : id}</span>
              </div>
            </div>
          </div>
        )}

        {(activeSession || state === 'failed' || reconnecting) && (
          <ol className={styles.stageSteps} aria-hidden="true">
            {stepLabels.map((label, idx) => (
              <li
                key={label}
                className={styles.stageStep}
                data-step-state={stepStates[idx]}
              >
                <i />
                <span>{label}</span>
              </li>
            ))}
          </ol>
        )}

        <p className={styles.stageDescription}>
          {reconnecting
            ? text(
                reconnectState.reason === 'windowsSessionSwitch'
                  ? 'reconnectingWindowsSessionHint'
                  : reconnectState.reason === 'rdpOrDisplaySwitch'
                    ? 'reconnectingRdpHint'
                    : 'reconnectingNetworkHint',
                reconnectState.reason === 'windowsSessionSwitch'
                  ? 'Switching to the selected Windows session. Reconnecting in {seconds}s…'
                  : reconnectState.reason === 'rdpOrDisplaySwitch'
                    ? 'The remote desktop disconnected during a session or RDP switch. Reconnecting automatically in {seconds}s…'
                    : 'Connection was interrupted unexpectedly. Reconnecting automatically in {seconds}s…',
                { seconds: reconnectState.remainingSeconds },
              )
            : choosingWindowsSession
              ? text(
                  'windowsSessionHint',
                  'Multiple Windows sessions are active on this device. Choose one to continue.',
                )
              : connected && displayTransitioning
                ? text(
                    'displayTransitionHint',
                    'The remote display is switching (for example, during RDP takeover or desktop change). Waiting for the screen to return…',
                  )
                : text(
                    twoFactor
                      ? 'twoFactorHint'
                      : authenticating
                        ? 'approval'
                        : state === 'checkingCredentials'
                          ? 'checkingCredentialsHint'
                          : state === 'automaticAuthenticating'
                            ? 'automaticAuthenticationHint'
                            : activeSession
                              ? 'connectingHint'
                              : 'idleHint',
                    twoFactor
                      ? 'This device asks for a 2FA code after the password. Enter the current code from your authenticator app.'
                      : authenticating
                        ? 'You can also approve the connection on the remote device.'
                        : state === 'checkingCredentials'
                          ? 'Checking the saved password for this device.'
                          : state === 'automaticAuthenticating'
                            ? 'Connecting with your saved password.'
                            : activeSession
                              ? 'The session is being prepared. You can disconnect at any time.'
                              : 'Choose a device below, or enter its ID to connect.',
                  )}
        </p>

        {choosingWindowsSession && windowsSessions && (
          <>
            {windowsSessionMismatch && (
              <p className={styles.credentialHint} role="alert">
                {text(
                  'windowsSessionMismatch',
                  'Could not confirm Windows session SID {expected} (currently connected to SID {current}). Choose a session to continue.',
                  windowsSessionMismatch,
                )}
              </p>
            )}
            <fieldset className={styles.windowsSessionList}>
              {windowsSessions.sessions.map((item) => {
                const isCurrent = item.sid === windowsSessions.currentSid;
                return (
                  <button
                    key={item.sid}
                    type="button"
                    className={styles.windowsSessionBtn}
                    data-current={isCurrent}
                    onClick={() => onSelectWindowsSession?.(item.sid)}
                  >
                    <span className={styles.windowsSessionName}>
                      {item.name}
                    </span>
                    <span className={styles.windowsSessionMeta}>
                      SID {item.sid}
                      {isCurrent
                        ? ` · ${text('windowsSessionCurrent', 'Current')}`
                        : ''}
                    </span>
                  </button>
                );
              })}
            </fieldset>
          </>
        )}

        {activeSession && (
          <div
            className={styles.stageTransport}
            data-transport={
              resolveTransportTone(activeTransport) ??
              (attemptingWebRtc ? 'webrtc' : 'relay')
            }
            role="status"
          >
            {(
              activeTransport
                ? activeTransport === 'webrtc'
                : attemptingWebRtc
            ) ? (
              <ThunderboltOutlined />
            ) : (
              <SwapOutlined />
            )}
            <span>
              {activeTransport
                ? formatTransportDetail(activeTransport, webrtcRoute, text)
                : attemptingWebRtc
                  ? text(
                      'connectingTryWebRtc',
                      'Trying WebRTC P2P direct (auto relay fallback)…',
                    )
                  : text(
                      'connectingViaRelay',
                      'Connecting via encrypted relay…',
                    )}
            </span>
          </div>
        )}

        {twoFactor && (
          <div className={styles.authForm}>
            <Input
              aria-label={text('twoFactorCode', 'Verification code')}
              placeholder={text('twoFactorCode', 'Verification code')}
              autoComplete="one-time-code"
              inputMode="numeric"
              aria-invalid={error === 'twoFactor'}
              aria-describedby={
                error === 'twoFactor' ? twoFactorErrorId : undefined
              }
              value={twoFactorCode}
              onChange={(event) => {
                onTwoFactorChange(event.target.value);
                if (error === 'twoFactor') onClearTwoFactorError();
              }}
              onPressEnter={onSubmitTwoFactor}
              maxLength={64}
              autoFocus
            />
            {error === 'twoFactor' && (
              <p
                id={twoFactorErrorId}
                className={styles.credentialHint}
                role="alert"
              >
                {text(
                  'error.twoFactor',
                  'The remote device rejected this verification code. Try again.',
                )}
              </p>
            )}
            <div className={styles.authActions}>
              <div className={styles.stageActions} data-stage-actions>
                <Button onClick={onDisconnect}>
                  {text('cancelConnection', 'Cancel connection')}
                </Button>
                <Button
                  type="primary"
                  onClick={onSubmitTwoFactor}
                  disabled={!twoFactorCode.trim()}
                >
                  {text('twoFactorSubmit', 'Verify')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {authenticating && (
          <div className={styles.authForm}>
            <Input.Password
              aria-label={text('password', 'Remote device password')}
              placeholder={text('password', 'Remote device password')}
              autoComplete="off"
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
              onPressEnter={onSubmitPassword}
              maxLength={4096}
            />
            <div className={styles.authActions}>
              <Checkbox
                className={styles.rememberPassword}
                checked={rememberPassword}
                disabled={!account}
                onChange={(event) => onRememberChange(event.target.checked)}
              >
                {text('rememberPassword', 'Remember password')}
              </Checkbox>
              <div className={styles.stageActions} data-stage-actions>
                <Button onClick={onDisconnect}>
                  {text('cancelConnection', 'Cancel connection')}
                </Button>
                <Button
                  type="primary"
                  onClick={onSubmitPassword}
                  disabled={!password}
                >
                  {text('authenticate', 'Connect')}
                </Button>
              </div>
            </div>
            {credentialStatus === 'unavailable' && (
              <p className={styles.credentialHint} role="status">
                {text(
                  'credentialUnavailable',
                  'Saved passwords are unavailable in this browser.',
                )}
              </p>
            )}
          </div>
        )}

        {!authenticating && !twoFactor && (
          <>
            {failedOrClosed && !reconnecting && error && (
              <p className={styles.credentialHint} role="alert">
                {text(
                  `error.${error}`,
                  'The operation failed. Disconnect and try again.',
                )}
              </p>
            )}
            <div className={styles.stageActions} data-stage-actions>
              {reconnecting ? (
                <>
                  {onCancelAutoReconnect && (
                    <Button onClick={onCancelAutoReconnect}>
                      {text('cancelReconnect', 'Cancel reconnect')}
                    </Button>
                  )}
                  {onReconnectNow && (
                    <Button
                      type="primary"
                      icon={<ReloadOutlined />}
                      onClick={onReconnectNow}
                    >
                      {text('reconnectNow', 'Reconnect now')}
                    </Button>
                  )}
                </>
              ) : failedOrClosed ? (
                <>
                  {onBackToLobby && (
                    <Button
                      icon={<ArrowLeftOutlined />}
                      onClick={onBackToLobby}
                    >
                      {text('backToDevices', 'Back to devices')}
                    </Button>
                  )}
                  {onRetryRelay && (
                    <Button icon={<SwapOutlined />} onClick={onRetryRelay}>
                      {text('retryRelayOnly', 'Retry via relay')}
                    </Button>
                  )}
                  {onRetry && (
                    <Button
                      type="primary"
                      icon={<ReloadOutlined />}
                      onClick={onRetry}
                    >
                      {text('retry', 'Retry')}
                    </Button>
                  )}
                </>
              ) : (
                <Button onClick={onDisconnect}>
                  {text('cancelConnection', 'Cancel connection')}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
