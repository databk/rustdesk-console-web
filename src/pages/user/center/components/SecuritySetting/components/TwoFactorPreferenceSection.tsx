import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  KeyOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Button, Card, Flex, List, Space, Switch, Tag, Typography } from 'antd';
import React, { useEffect, useState } from 'react';

interface TwoFactorPreferenceSectionProps {
  /** Available methods, already in the saved order */
  methods: API.TfaMethod[];
  saving: boolean;
  emailAvailable: boolean;
  emailEnabled: boolean;
  emailLocked: boolean;
  onSave: (order: API.TfaMethod[]) => Promise<void>;
  onToggleEmail: (enabled: boolean, order: API.TfaMethod[]) => Promise<void>;
}

const METHOD_LABELS: Record<
  API.TfaMethod,
  { id: string; defaultMessage: string }
> = {
  passkey: {
    id: 'pages.user.center.security.tfaPreference.passkey',
    defaultMessage: 'Passkey',
  },
  totp: {
    id: 'pages.user.center.security.tfaPreference.totp',
    defaultMessage: 'Authenticator app',
  },
  email: {
    id: 'pages.user.center.security.tfaPreference.email',
    defaultMessage: 'Email code',
  },
};

const METHOD_ICONS: Record<API.TfaMethod, React.ReactNode> = {
  passkey: <KeyOutlined />,
  totp: <SafetyCertificateOutlined />,
  email: <MailOutlined />,
};

const TwoFactorPreferenceSection: React.FC<TwoFactorPreferenceSectionProps> = ({
  methods,
  saving,
  emailAvailable,
  emailEnabled,
  emailLocked,
  onSave,
  onToggleEmail,
}) => {
  const intl = useIntl();
  const [order, setOrder] = useState<API.TfaMethod[]>(methods);
  const methodsKey = methods.join('|');

  useEffect(() => {
    setOrder(methods);
  }, [methodsKey]);

  const move = (index: number, offset: number) => {
    const next = [...order];
    const target = index + offset;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
  };

  const changed =
    order.length !== methods.length ||
    order.some((method, index) => method !== methods[index]);

  return (
    <Card
      title={
        <Space>
          <SafetyCertificateOutlined />
          <FormattedMessage
            id="pages.user.center.security.tfaPreference.title"
            defaultMessage="Two-factor preference"
          />
        </Space>
      }
      styles={{ body: { padding: '16px 24px' } }}
    >
      <Flex vertical gap="middle">
        <Typography.Text type="secondary">
          <FormattedMessage
            id="pages.user.center.security.tfaPreference.description"
            defaultMessage="Choose the order in which verification methods are offered at login. The first available method is used by the RustDesk client, which cannot switch methods."
          />
        </Typography.Text>

        {methods.length === 0 ? (
          <Typography.Text type="secondary">
            <FormattedMessage
              id="pages.user.center.security.tfaPreference.noMethods"
              defaultMessage="Enable at least one two-factor method to set a preference."
            />
          </Typography.Text>
        ) : (
          <>
            <List
              size="small"
              bordered
              dataSource={order}
              renderItem={(method, index) => (
                <List.Item>
                  <Flex
                    align="center"
                    justify="space-between"
                    style={{ width: '100%' }}
                  >
                    <Space>
                      <Tag>{index + 1}</Tag>
                      {METHOD_ICONS[method]}
                      <span>{intl.formatMessage(METHOD_LABELS[method])}</span>
                    </Space>
                    <Space>
                      <Button
                        size="small"
                        icon={<ArrowUpOutlined />}
                        aria-label={intl.formatMessage({
                          id: 'pages.user.center.security.tfaPreference.moveUp',
                          defaultMessage: 'Move up',
                        })}
                        disabled={index === 0 || saving}
                        onClick={() => move(index, -1)}
                      />
                      <Button
                        size="small"
                        icon={<ArrowDownOutlined />}
                        aria-label={intl.formatMessage({
                          id: 'pages.user.center.security.tfaPreference.moveDown',
                          defaultMessage: 'Move down',
                        })}
                        disabled={index === order.length - 1 || saving}
                        onClick={() => move(index, 1)}
                      />
                    </Space>
                  </Flex>
                </List.Item>
              )}
            />
            <Button
              type="primary"
              block
              loading={saving}
              disabled={!changed}
              onClick={() => onSave(order)}
            >
              <FormattedMessage
                id="pages.user.center.security.tfaPreference.save"
                defaultMessage="Save preference"
              />
            </Button>
          </>
        )}

        {emailAvailable && (
          <Flex align="center" justify="space-between" gap="middle">
            <Space>
              <MailOutlined />
              <span>
                {intl.formatMessage({
                  id: 'pages.user.center.security.tfaPreference.emailMethod',
                  defaultMessage: 'Email verification code',
                })}
              </span>
              {emailLocked && (
                <Tag color="warning">
                  {intl.formatMessage({
                    id: 'pages.user.center.security.tfaPreference.emailRequired',
                    defaultMessage: 'Required by administrator',
                  })}
                </Tag>
              )}
            </Space>
            <Switch
              checked={emailEnabled}
              loading={saving}
              disabled={emailLocked || saving}
              onChange={(checked) => {
                const next: API.TfaMethod[] = checked
                  ? order.includes('email')
                    ? order
                    : [...order, 'email']
                  : order.filter((method) => method !== 'email');
                void onToggleEmail(checked, next);
              }}
            />
          </Flex>
        )}
      </Flex>
    </Card>
  );
};

export default TwoFactorPreferenceSection;
