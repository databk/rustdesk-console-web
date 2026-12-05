import {
  ArrowLeftOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Typography } from 'antd';
import React, { useEffect, useRef } from 'react';
import { isWebAuthnSupported } from '@/utils/webauthn';
import { useStyles } from '../styles';
import LoginMessage from './LoginMessage';

interface PasskeyVerifyStepProps {
  error: string;
  submitting: boolean;
  canFallback: boolean;
  onVerify: () => void;
  onFallback: () => void;
  onBack: () => void;
}

const PasskeyVerifyStep: React.FC<PasskeyVerifyStepProps> = ({
  error,
  submitting,
  canFallback,
  onVerify,
  onFallback,
  onBack,
}) => {
  const { styles } = useStyles();
  const intl = useIntl();
  const verifyRef = useRef(onVerify);
  verifyRef.current = onVerify;
  const supported = isWebAuthnSupported();

  useEffect(() => {
    if (supported) {
      verifyRef.current();
    }
  }, [supported]);

  return (
    <div className={styles.verifySection}>
      {error && <LoginMessage content={error} />}
      {!supported && (
        <LoginMessage
          content={intl.formatMessage({
            id: 'pages.login.passkey.unsupported',
            defaultMessage:
              'This browser does not support Passkey. Please use a supported browser or choose another verification method.',
          })}
        />
      )}

      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <KeyOutlined className={styles.verifyIcon} />
        <Typography.Title level={5}>
          {intl.formatMessage({
            id: 'pages.login.passkeyCheck.title',
            defaultMessage: 'Passkey Verification',
          })}
        </Typography.Title>
        <Typography.Text className={styles.verifyHint}>
          {intl.formatMessage({
            id: 'pages.login.passkeyCheck.description',
            defaultMessage: 'Use your Passkey to complete sign-in',
          })}
        </Typography.Text>
      </div>

      <Button
        type="primary"
        size="large"
        block
        disabled={!supported}
        loading={submitting}
        icon={<KeyOutlined />}
        onClick={onVerify}
      >
        {intl.formatMessage({
          id: 'pages.login.passkey.verify',
          defaultMessage: 'Verify with Passkey',
        })}
      </Button>

      {canFallback && (
        <Button
          size="large"
          block
          style={{ marginTop: 12 }}
          icon={<SafetyCertificateOutlined />}
          onClick={onFallback}
        >
          {intl.formatMessage({
            id: 'pages.login.passkey.fallback',
            defaultMessage: 'Use authenticator app code instead',
          })}
        </Button>
      )}

      <Button
        size="large"
        block
        style={{ marginTop: 12 }}
        icon={<ArrowLeftOutlined />}
        onClick={onBack}
      >
        {intl.formatMessage({
          id: 'pages.login.back',
          defaultMessage: 'Back',
        })}
      </Button>
    </div>
  );
};

export default PasskeyVerifyStep;
