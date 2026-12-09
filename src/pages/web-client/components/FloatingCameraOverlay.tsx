import { ReloadOutlined, SwapOutlined } from '@ant-design/icons';
import { Button, Checkbox, Input, Spin } from 'antd';
import React, { useId } from 'react';
import type { WindowsSessionsInfo } from '@/features/web-client/core/session';
import type { useSessionLifecycle } from '../hooks/useSessionLifecycle';
import styles from '../styles/floating-camera.less';
import type { TextFn } from '../types';

function CameraWindowsSessionPicker({
  windowsSessions,
  mismatch,
  onSelect,
  onCancel,
  text,
}: {
  windowsSessions: WindowsSessionsInfo;
  mismatch?: { expected: number; current: number };
  onSelect: (sid: number) => void;
  onCancel: () => void;
  text: TextFn;
}) {
  return (
    <div className={styles.authForm}>
      <p className={styles.titleText}>
        {text('windowsSessionTitle', 'Select Windows session')}
      </p>
      {mismatch && (
        <p className={styles.errorText} role="alert">
          {text(
            'windowsSessionMismatch',
            'Could not confirm Windows session SID {expected} (currently connected to SID {current}). Choose a session to continue.',
            mismatch,
          )}
        </p>
      )}
      <div className={styles.sessionList}>
        {windowsSessions.sessions.map((item, index) => {
          const isCurrent = item.sid === windowsSessions.currentSid;
          return (
            <button
              key={item.sid}
              type="button"
              className={styles.sessionBtn}
              data-camera-autofocus={index === 0 ? '' : undefined}
              onClick={() => onSelect(item.sid)}
            >
              <span>{item.name}</span>
              <small>
                SID {item.sid}
                {isCurrent
                  ? ` · ${text('windowsSessionCurrent', 'Current')}`
                  : ''}
              </small>
            </button>
          );
        })}
      </div>
      <div className={styles.actions}>
        <Button size="small" onClick={onCancel}>
          {text('cancelConnection', 'Cancel connection')}
        </Button>
      </div>
    </div>
  );
}

function CameraPasswordForm({
  lifecycle,
  account,
  onStop,
  text,
}: {
  lifecycle: ReturnType<typeof useSessionLifecycle>;
  account?: string;
  onStop: () => void;
  text: TextFn;
}) {
  const passwordErrorId = `${useId()}-cam-pwd-error`;
  const passwordInvalid = lifecycle.error === 'password';
  return (
    <div className={styles.authForm}>
      <p className={styles.hintText}>
        {text(
          'approval',
          'You can also approve the connection on the remote device.',
        )}
      </p>
      <Input.Password
        size="small"
        aria-label={text('password', 'Remote device password')}
        placeholder={text('password', 'Remote device password')}
        autoComplete="off"
        aria-invalid={passwordInvalid}
        aria-describedby={passwordInvalid ? passwordErrorId : undefined}
        value={lifecycle.password}
        onChange={(event) => {
          lifecycle.setPassword(event.target.value);
          if (passwordInvalid) lifecycle.setError('');
        }}
        onPressEnter={lifecycle.submitPassword}
        maxLength={4096}
      />
      {passwordInvalid && (
        <p id={passwordErrorId} className={styles.errorText} role="alert">
          {text(
            'error.password',
            'The remote device rejected this password. Please try again.',
          )}
        </p>
      )}
      <Checkbox
        className={styles.rememberCheck}
        checked={lifecycle.rememberPassword}
        disabled={!account}
        onChange={(event) =>
          lifecycle.setRememberPassword(event.target.checked)
        }
      >
        {text('rememberPassword', 'Remember password')}
      </Checkbox>
      {lifecycle.credentialStatus === 'unavailable' && (
        <p className={styles.hintText} role="status">
          {text(
            'credentialUnavailable',
            'Saved passwords are unavailable in this browser.',
          )}
        </p>
      )}
      <div className={styles.actions}>
        <Button size="small" onClick={onStop}>
          {text('cancelConnection', 'Cancel connection')}
        </Button>
        <Button
          size="small"
          type="primary"
          disabled={!lifecycle.password}
          onClick={lifecycle.submitPassword}
        >
          {text('authenticate', 'Connect')}
        </Button>
      </div>
    </div>
  );
}

function CameraTwoFactorForm({
  lifecycle,
  onStop,
  text,
}: {
  lifecycle: ReturnType<typeof useSessionLifecycle>;
  onStop: () => void;
  text: TextFn;
}) {
  const twoFactorErrorId = `${useId()}-cam-2fa-error`;
  const { error } = lifecycle;
  return (
    <div className={styles.authForm}>
      <p className={styles.hintText}>
        {text(
          'twoFactorHint',
          'This device asks for a 2FA code after the password. Enter the current code from your authenticator app.',
        )}
      </p>
      <Input
        size="small"
        aria-label={text('twoFactorCode', 'Verification code')}
        placeholder={text('twoFactorCode', 'Verification code')}
        autoComplete="one-time-code"
        inputMode="numeric"
        aria-invalid={error === 'twoFactor'}
        aria-describedby={error === 'twoFactor' ? twoFactorErrorId : undefined}
        value={lifecycle.twoFactorCode}
        onChange={(event) => {
          lifecycle.setTwoFactorCode(event.target.value);
          if (error === 'twoFactor') lifecycle.setError('');
        }}
        onPressEnter={lifecycle.submitTwoFactor}
        maxLength={64}
      />
      {error === 'twoFactor' && (
        <p id={twoFactorErrorId} className={styles.errorText} role="alert">
          {text(
            'error.twoFactor',
            'The remote device rejected this verification code. Try again.',
          )}
        </p>
      )}
      <div className={styles.actions}>
        <Button size="small" onClick={onStop}>
          {text('cancelConnection', 'Cancel connection')}
        </Button>
        <Button
          size="small"
          type="primary"
          disabled={!lifecycle.twoFactorCode.trim()}
          onClick={lifecycle.submitTwoFactor}
        >
          {text('twoFactorSubmit', 'Verify')}
        </Button>
      </div>
    </div>
  );
}

const RECONNECT_HINTS = {
  windowsSessionSwitch: [
    'reconnectingWindowsSessionHint',
    'Switching to the selected Windows session. Reconnecting in {seconds}s…',
  ],
  rdpOrDisplaySwitch: [
    'reconnectingRdpHint',
    'The remote desktop disconnected during a session or RDP switch. Reconnecting automatically in {seconds}s…',
  ],
  networkDrop: [
    'reconnectingNetworkHint',
    'Connection was interrupted unexpectedly. Reconnecting automatically in {seconds}s…',
  ],
} as const;

export function CameraViewportOverlay({
  lifecycle,
  account,
  onStop,
  onCloseDialog,
  onRetry,
  text,
}: {
  lifecycle: ReturnType<typeof useSessionLifecycle>;
  account?: string;
  onStop: () => void;
  onCloseDialog: () => void;
  onRetry: () => void;
  text: TextFn;
}) {
  const { state, connected, error, reconnectState, windowsSessions } =
    lifecycle;
  const authenticating =
    state === 'authenticating' || state === 'awaitingApproval';
  const choosingWindowsSession =
    connected && !!windowsSessions && windowsSessions.sessions.length > 1;
  const failedOrClosed = state === 'failed' || state === 'closed';

  let content: React.ReactNode;
  if (reconnectState.active) {
    const [hintKey, hintFallback] =
      RECONNECT_HINTS[reconnectState.reason] ?? RECONNECT_HINTS.networkDrop;
    content = (
      <>
        <Spin size="small" />
        <p className={styles.titleText}>
          {text('reconnectingTitle', 'Reconnecting ({attempt}/{max})', {
            attempt: reconnectState.attempt,
            max: reconnectState.maxAttempts,
          })}
        </p>
        <p className={styles.hintText}>
          {text(hintKey, hintFallback, {
            seconds: reconnectState.remainingSeconds,
          })}
        </p>
        <div className={styles.actions}>
          <Button size="small" onClick={lifecycle.cancelAutoReconnect}>
            {text('cancelReconnect', 'Cancel reconnect')}
          </Button>
          <Button
            size="small"
            type="primary"
            data-camera-autofocus=""
            icon={<ReloadOutlined aria-hidden="true" />}
            onClick={lifecycle.reconnectNow}
          >
            {text('reconnectNow', 'Reconnect now')}
          </Button>
        </div>
      </>
    );
  } else if (choosingWindowsSession) {
    content = (
      <CameraWindowsSessionPicker
        windowsSessions={windowsSessions}
        mismatch={lifecycle.windowsSessionMismatch}
        onSelect={lifecycle.selectWindowsSession}
        onCancel={onStop}
        text={text}
      />
    );
  } else if (state === 'twoFactor') {
    content = (
      <CameraTwoFactorForm lifecycle={lifecycle} onStop={onStop} text={text} />
    );
  } else if (authenticating) {
    content = (
      <CameraPasswordForm
        lifecycle={lifecycle}
        account={account}
        onStop={onStop}
        text={text}
      />
    );
  } else if (failedOrClosed || (error && !connected)) {
    const fallbackKey = state === 'closed' ? 'state.closed' : 'state.failed';
    const fallbackMsg =
      state === 'closed' ? 'Disconnected' : 'Connection failed';
    content = (
      <>
        <p className={styles.errorText} role="alert">
          {text(
            error ? `error.${error}` : fallbackKey,
            error
              ? 'The operation failed. Disconnect and try again.'
              : fallbackMsg,
          )}
        </p>
        <div className={styles.actions}>
          <Button size="small" onClick={onCloseDialog}>
            {text('floatingCameraClose', 'Close camera window')}
          </Button>
          <Button
            size="small"
            type="primary"
            data-camera-autofocus=""
            icon={<ReloadOutlined aria-hidden="true" />}
            onClick={onRetry}
          >
            {text('retry', 'Retry')}
          </Button>
        </div>
      </>
    );
  } else {
    content = (
      <>
        <Spin size="small" />
        <p className={styles.titleText}>
          {state === 'idle' || connected
            ? text('floatingCameraStarting', 'Starting camera session…')
            : text(`state.${state}`, state)}
        </p>
        <p className={styles.relayBadge}>
          <SwapOutlined aria-hidden="true" />
          <span>
            {text('connectingViaRelay', 'Connecting via encrypted relay…')}
          </span>
        </p>
        <div className={styles.actions}>
          <Button size="small" data-camera-autofocus="" onClick={onStop}>
            {text('cancelConnection', 'Cancel connection')}
          </Button>
        </div>
      </>
    );
  }

  return (
    <div className={styles.overlay} data-camera-overlay>
      <div className={styles.overlayInner}>{content}</div>
    </div>
  );
}
