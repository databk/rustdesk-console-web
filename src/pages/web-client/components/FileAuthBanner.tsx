import { Button, Input } from 'antd';
import React from 'react';
import type { SessionState } from '@/features/web-client/core/session';
import styles from '../styles/file-explorer.less';

export function FileAuthBanner({
  state,
  error,
  twoFactorCode,
  onTwoFactorCodeChange,
  onSubmitTwoFactor,
  passwordEntry,
  onShowPasswordEntry,
  password,
  onPasswordChange,
  onSubmitPassword,
  onCancel,
  text,
}: {
  state: SessionState;
  error: string;
  twoFactorCode: string;
  onTwoFactorCodeChange: (value: string) => void;
  onSubmitTwoFactor: () => void;
  passwordEntry: boolean;
  onShowPasswordEntry: () => void;
  password: string;
  onPasswordChange: (value: string) => void;
  onSubmitPassword: () => void;
  onCancel: () => void;
  text: (key: string, fallback: string) => string;
}) {
  if (
    state !== 'twoFactor' &&
    state !== 'authenticating' &&
    state !== 'awaitingApproval'
  ) {
    return null;
  }

  return (
    <div className={styles.fileAuthentication}>
      {state === 'twoFactor' ? (
        <>
          <span>
            {text(
              'fileTwoFactorHint',
              'Enter the 2FA verification code to continue the file session.',
            )}
          </span>
          <div className={styles.fileAuth}>
            <Input
              autoComplete="one-time-code"
              inputMode="numeric"
              aria-label={text('twoFactorCode', 'Verification code')}
              aria-invalid={error === 'twoFactor'}
              aria-describedby={
                error === 'twoFactor' ? 'web-client-file-2fa-error' : undefined
              }
              value={twoFactorCode}
              maxLength={64}
              onChange={(event) => onTwoFactorCodeChange(event.target.value)}
              onPressEnter={() => {
                if (twoFactorCode.trim()) onSubmitTwoFactor();
              }}
            />
            {error === 'twoFactor' && (
              <p
                id="web-client-file-2fa-error"
                className={styles.fileError}
                role="alert"
              >
                {text(
                  'error.twoFactor',
                  'The remote device rejected this verification code. Try again.',
                )}
              </p>
            )}
            <div className={styles.fileAuthActions}>
              <Button onClick={onCancel}>
                {text('cancelConnection', 'Cancel connection')}
              </Button>
              <Button
                type="primary"
                disabled={!twoFactorCode.trim()}
                onClick={onSubmitTwoFactor}
              >
                {text('twoFactorSubmit', 'Verify')}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <>
          <span>
            {text(
              'fileApprovalHint',
              'Waiting for the remote device. You can enter its password if needed.',
            )}
          </span>
          {!passwordEntry && (
            <Button size="small" onClick={onShowPasswordEntry}>
              {text('fileUsePassword', 'Use password')}
            </Button>
          )}
          {passwordEntry && (
            <div className={styles.fileAuth}>
              <Input.Password
                autoComplete="off"
                aria-label={text('filePassword', 'File session password')}
                value={password}
                maxLength={4096}
                onChange={(event) => onPasswordChange(event.target.value)}
                onPressEnter={() => {
                  if (password) onSubmitPassword();
                }}
              />
              <div className={styles.fileAuthActions}>
                <Button onClick={onCancel}>
                  {text('cancelConnection', 'Cancel connection')}
                </Button>
                <Button
                  type="primary"
                  disabled={!password}
                  onClick={onSubmitPassword}
                >
                  {text('authenticate', 'Connect')}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
