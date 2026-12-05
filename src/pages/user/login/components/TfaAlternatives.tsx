import { useIntl } from '@umijs/max';
import { Button, Divider, Typography } from 'antd';
import React from 'react';
import type { TfaAlternative } from '../types';

interface TfaAlternativesProps {
  alternatives: TfaAlternative[];
  disabled?: boolean;
}

/**
 * "Use another method" list shown below the active verification step.
 * Mirrors the method chooser on GitHub's two-factor login page.
 */
const TfaAlternatives: React.FC<TfaAlternativesProps> = ({
  alternatives,
  disabled,
}) => {
  const intl = useIntl();

  if (alternatives.length === 0) {
    return null;
  }

  return (
    <div style={{ marginTop: 16 }}>
      <Divider plain style={{ margin: '12px 0' }}>
        <Typography.Text type="secondary">
          {intl.formatMessage({
            id: 'pages.login.tfa.useAnother',
            defaultMessage: 'Use another method',
          })}
        </Typography.Text>
      </Divider>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {alternatives.map((alternative) => (
          <Button
            key={alternative.method}
            size="large"
            block
            disabled={disabled}
            onClick={alternative.onClick}
          >
            {alternative.label}
          </Button>
        ))}
      </div>
    </div>
  );
};

export default TfaAlternatives;
