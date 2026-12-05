import { ArrowLeftOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Button, Input, Typography } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import LoginMessage from './LoginMessage';
import TfaAlternatives from './TfaAlternatives';
import { useStyles } from '../styles';
import type { TfaAlternative } from '../types';

interface VerifyStepProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  resetKey: string;
  error: string;
  submitting: boolean;
  alternatives?: TfaAlternative[];
  onSubmit: (code: string) => void;
  onBack: () => void;
}

const VerifyStep: React.FC<VerifyStepProps> = ({
  icon,
  title,
  description,
  resetKey,
  error,
  submitting,
  alternatives,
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
  }, [resetKey]);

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

  return (
    <div className={styles.verifySection}>
      {error && <LoginMessage content={error} />}

      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        {icon}
        <Typography.Title level={5}>{title}</Typography.Title>
        <Typography.Text className={styles.verifyHint}>
          {description}
        </Typography.Text>
      </div>

      <Input.OTP
        key={resetKey}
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

      <TfaAlternatives
        alternatives={alternatives ?? []}
        disabled={submitting}
      />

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

export default VerifyStep;
