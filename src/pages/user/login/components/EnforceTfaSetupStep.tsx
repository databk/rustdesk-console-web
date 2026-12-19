import {
  ArrowLeftOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Input, Typography } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import LoginMessage from './LoginMessage';
import { useStyles } from '../styles';

interface EnforceTfaSetupStepProps {
  secret: string;
  otpauthUrl: string;
  error: string;
  submitting: boolean;
  onSubmit: (code: string) => void;
  onBack: () => void;
}

const EnforceTfaSetupStep: React.FC<EnforceTfaSetupStepProps> = ({
  secret,
  otpauthUrl,
  error,
  submitting,
  onSubmit,
  onBack,
}) => {
  const { styles } = useStyles();
  const intl = useIntl();
  const [otpValue, setOtpValue] = useState('');
  const submittingRef = useRef(false);

  useEffect(() => {
    setOtpValue('');
    submittingRef.current = false;
  }, []);

  useEffect(() => {
    if (!submitting) {
      submittingRef.current = false;
    }
  }, [submitting]);

  const handleSubmit = useCallback(
    (code: string) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      onSubmit(code);
    },
    [onSubmit],
  );

  const handleChange = useCallback(
    (value: string) => {
      setOtpValue(value);
      if (value.length === 6) {
        handleSubmit(value);
      }
    },
    [handleSubmit],
  );

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpauthUrl)}`;

  return (
    <div className={styles.verifySection}>
      {error && <LoginMessage content={error} />}

      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <SafetyCertificateOutlined className={styles.verifyIcon} />
        <Typography.Title level={5}>
          {intl.formatMessage({
            id: 'pages.login.enforceTfaSetup.title',
            defaultMessage: 'Set Up Two-Factor Authentication',
          })}
        </Typography.Title>
        <Typography.Text className={styles.verifyHint}>
          {intl.formatMessage({
            id: 'pages.login.enforceTfaSetup.description',
            defaultMessage:
              'Your administrator requires 2FA. Scan the QR code with your authenticator app and enter the 6-digit code.',
          })}
        </Typography.Text>
      </div>

      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <img
          src={qrUrl}
          alt="2FA QR Code"
          style={{ width: 200, height: 200 }}
        />
      </div>

      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <Typography.Text className={styles.verifyHint}>
          {intl.formatMessage({
            id: 'pages.login.enforceTfaSetup.manualEntry',
            defaultMessage: 'Or enter this code manually:',
          })}
        </Typography.Text>
        <Typography.Text
          copyable
          code
          style={{ display: 'block', marginTop: 4 }}
        >
          {secret}
        </Typography.Text>
      </div>

      <Input.OTP
        length={6}
        value={otpValue}
        onChange={handleChange}
        variant="outlined"
        size="large"
        autoFocus
        disabled={submitting}
        className={styles.otpInput}
      />

      <Button
        type="primary"
        size="large"
        block
        loading={submitting}
        disabled={otpValue.length < 6}
        onClick={() => handleSubmit(otpValue)}
      >
        {intl.formatMessage({
          id: 'pages.login.verifyCode.submit',
          defaultMessage: 'Verify',
        })}
      </Button>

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

export default EnforceTfaSetupStep;
