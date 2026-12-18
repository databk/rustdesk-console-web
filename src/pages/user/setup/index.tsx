import {
  LockOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Helmet, history, useIntl, useModel } from '@umijs/max';
import { Alert, App, Button, Form, Input, Typography } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { createStyles } from 'antd-style';
import { Footer } from '@/components';
import {
  currentUser as queryCurrentUser,
  login,
} from '@/services/rustdesk-console/auth';
import { getMyPermissions } from '@/services/rustdesk-console/permission';
import { getFrontendSettings } from '@/services/rustdesk-console/settings';
import { createInitialAdmin } from '@/services/rustdesk-console/setup';
import { removeToken, setToken } from '@/utils/auth';
import { DEFAULT_FRONTEND_SETTINGS } from '@/utils/generalSettings';
import { getRequestErrorMessage } from '@/utils/requestError';
import Settings from '../../../../config/defaultSettings';
import Lang from '../login/components/Lang';
import { getDeviceInfo } from '../login/utils';

const useStyles = createStyles(({ token }) => ({
  container: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100vh',
    overflow: 'auto',
    backgroundImage:
      "url('https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/V-_oS6r-i7wAAAAAAAAAAAAAFl94AQBr')",
    backgroundSize: '100% 100%',
  },
  card: {
    maxWidth: 460,
    width: '92vw',
    margin: 'auto',
    padding: '32px 28px',
    borderRadius: token.borderRadiusLG,
    backgroundColor: token.colorBgContainer,
    boxShadow: token.boxShadowTertiary,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 20,
  },
  icon: {
    fontSize: 40,
    color: token.colorPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  notice: {
    marginBottom: 20,
  },
  submit: {
    width: '100%',
    marginTop: 8,
  },
}));

type SetupForm = {
  username: string;
  display_name?: string;
  email?: string;
  password: string;
  confirm_password: string;
};

const Setup: React.FC = () => {
  const [form] = Form.useForm<SetupForm>();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string>('');
  const { message } = App.useApp();
  const intl = useIntl();
  const { styles } = useStyles();
  const { initialState, setInitialState } = useModel('@@initialState');
  const setupRequired = initialState?.frontendSettings?.setupRequired;
  const settingsLoadFailed = initialState?.frontendSettingsLoadFailed === true;
  const setupStatusConfirmed =
    !settingsLoadFailed && typeof setupRequired === 'boolean';

  useEffect(() => {
    let cancelled = false;
    const leaveSetup = () => {
      history.replace(
        initialState?.currentUser ? '/address-book/personal' : '/user/login',
      );
    };
    if (setupStatusConfirmed) {
      if (setupRequired === false) leaveSetup();
      return;
    }
    // An explicit /setup visit must not trust fallback defaults after a failed
    // settings request. Recheck before deciding that setup is unnecessary.
    void getFrontendSettings({ skipErrorHandler: true })
      .then((settings) => {
        if (cancelled) return;
        flushSync(() => {
          setInitialState((previous) => ({
            ...previous,
            frontendSettings: settings,
            frontendSettingsLoadFailed: false,
          }));
        });
      })
      .catch(() => {
        // Keep the form available and do not redirect on unconfirmed settings.
      });
    return () => {
      cancelled = true;
    };
  }, [
    setupStatusConfirmed,
    setupRequired,
    initialState?.currentUser,
    setInitialState,
  ]);

  const markSetupCompleteWithoutSession = useCallback(() => {
    removeToken();
    flushSync(() => {
      setInitialState((previous) => ({
        ...previous,
        currentUser: undefined,
        permissions: undefined,
        permissionsLoadFailed: false,
        frontendSettings: {
          ...(previous?.frontendSettings ?? DEFAULT_FRONTEND_SETTINGS),
          setupRequired: false,
        },
        frontendSettingsLoadFailed: false,
      }));
    });
  }, [setInitialState]);

  const handleSubmit = useCallback(
    async (values: SetupForm) => {
      setSubmitting(true);
      setSubmitError('');
      try {
        try {
          await createInitialAdmin({
            username: values.username.trim(),
            display_name: values.display_name?.trim() || undefined,
            email: values.email?.trim() || undefined,
            password: values.password,
          });
        } catch (error: unknown) {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          if (status === 409) {
            const settings = await getFrontendSettings({
              skipErrorHandler: true,
            }).catch(() => null);
            if (settings && !settings.setupRequired) {
              flushSync(() => {
                setInitialState((previous) => ({
                  ...previous,
                  frontendSettings: settings,
                  frontendSettingsLoadFailed: false,
                }));
              });
              message.warning(
                intl.formatMessage({
                  id: 'pages.setup.alreadyInitialized',
                  defaultMessage:
                    'This console is already initialized. Please sign in.',
                }),
              );
              history.replace('/user/login');
              return;
            }
          }
          throw error;
        }

        let response: API.LoginResponse | undefined;
        try {
          response = await login({
            username: values.username.trim(),
            password: values.password,
            deviceInfo: getDeviceInfo(),
          });
        } catch {
          response = undefined;
        }
        if (response?.type !== 'access_token' || !response.access_token) {
          // The account exists now; never leave the stale "setup required"
          // state behind or the layout gate would bounce back to /setup.
          markSetupCompleteWithoutSession();
          message.warning(
            intl.formatMessage({
              id: 'pages.setup.loginFailed',
              defaultMessage:
                'The account was created, but automatic sign-in failed. Please sign in manually.',
            }),
          );
          history.replace('/user/login');
          return;
        }

        setToken(response.access_token);
        let user = response.user;
        if (!user) {
          try {
            user = await queryCurrentUser();
          } catch {
            user = undefined;
          }
        }
        if (!user) {
          // Administrator creation succeeded and a login token was issued, but
          // the profile request failed. Setup is complete; recover by signing in.
          markSetupCompleteWithoutSession();
          message.warning(
            intl.formatMessage({
              id: 'pages.setup.loginFailed',
              defaultMessage:
                'The account was created, but automatic sign-in failed. Please sign in manually.',
            }),
          );
          history.replace('/user/login');
          return;
        }
        let permissions: API.EffectivePermissions | undefined;
        let permissionsLoadFailed = false;
        try {
          permissions = await getMyPermissions({ skipErrorHandler: true });
        } catch (error: unknown) {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          if (status === 401 || status === 403) {
            // The account exists and the token was issued, but permissions
            // loading rejected the session. Clear it and require manual login.
            markSetupCompleteWithoutSession();
            message.warning(
              intl.formatMessage({
                id: 'pages.setup.loginFailed',
                defaultMessage:
                  'The account was created, but automatic sign-in failed. Please sign in manually.',
              }),
            );
            history.replace('/user/login');
            return;
          }
          permissions = undefined;
          permissionsLoadFailed = true;
        }

        flushSync(() => {
          setInitialState((previous) => ({
            ...previous,
            currentUser: user,
            permissions,
            permissionsLoadFailed,
            frontendSettings: {
              ...(previous?.frontendSettings ?? DEFAULT_FRONTEND_SETTINGS),
              setupRequired: false,
            },
            frontendSettingsLoadFailed: false,
          }));
        });

        message.success(
          intl.formatMessage({
            id: 'pages.setup.success',
            defaultMessage: 'Administrator created. Welcome!',
          }),
        );
        history.replace('/address-book/personal');
      } catch (error: unknown) {
        setSubmitError(
          getRequestErrorMessage(
            error,
            intl.formatMessage({
              id: 'pages.setup.failed',
              defaultMessage: 'Failed to initialize the console',
            }),
          ),
        );
      } finally {
        setSubmitting(false);
      }
    },
    [intl, markSetupCompleteWithoutSession, message, setInitialState],
  );

  return (
    <div className={styles.container}>
      <Helmet>
        <title>
          {intl.formatMessage({
            id: 'pages.setup.title',
            defaultMessage: 'Set up RustDesk Console',
          })}
          {` - ${Settings.title}`}
        </title>
      </Helmet>
      <Lang />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
        <div className={styles.card}>
          <div className={styles.icon}>
            <SafetyCertificateOutlined />
          </div>
          <Typography.Title level={3} className={styles.title}>
            {intl.formatMessage({
              id: 'pages.setup.title',
              defaultMessage: 'Set up RustDesk Console',
            })}
          </Typography.Title>
          <Typography.Paragraph type="secondary" className={styles.subtitle}>
            {intl.formatMessage({
              id: 'pages.setup.subtitle',
              defaultMessage:
                'Create the first administrator account to finish initializing the console.',
            })}
          </Typography.Paragraph>

          <Alert
            className={styles.notice}
            type="warning"
            showIcon
            message={intl.formatMessage({
              id: 'pages.setup.notice',
              defaultMessage:
                'This page works only before an administrator exists. Complete setup promptly and do not expose the console to the internet until it is finished.',
            })}
          />

          {submitError && (
            <Alert
              className={styles.notice}
              type="error"
              showIcon
              message={submitError}
            />
          )}

          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            requiredMark={false}
          >
            <Form.Item
              name="username"
              label={intl.formatMessage({
                id: 'pages.setup.username',
                defaultMessage: 'Username',
              })}
              rules={[
                {
                  required: true,
                  message: intl.formatMessage({
                    id: 'pages.setup.username.required',
                    defaultMessage: 'Please enter a username',
                  }),
                },
                {
                  min: 3,
                  message: intl.formatMessage(
                    {
                      id: 'pages.setup.username.tooShort',
                      defaultMessage:
                        'Username must be at least {count} characters',
                    },
                    { count: 3 },
                  ),
                },
                {
                  max: 64,
                  message: intl.formatMessage({
                    id: 'pages.setup.username.tooLong',
                    defaultMessage: 'Username must be 64 characters or fewer',
                  }),
                },
              ]}
            >
              <Input
                size="large"
                prefix={<UserOutlined />}
                autoComplete="username"
              />
            </Form.Item>

            <Form.Item
              name="display_name"
              label={intl.formatMessage({
                id: 'pages.setup.displayName',
                defaultMessage: 'Display name (optional)',
              })}
            >
              <Input size="large" autoComplete="name" />
            </Form.Item>

            <Form.Item
              name="email"
              label={intl.formatMessage({
                id: 'pages.setup.email',
                defaultMessage: 'Email (optional)',
              })}
              rules={[
                {
                  type: 'email',
                  message: intl.formatMessage({
                    id: 'pages.setup.email.invalid',
                    defaultMessage: 'Please enter a valid email address',
                  }),
                },
              ]}
            >
              <Input
                size="large"
                prefix={<MailOutlined />}
                autoComplete="email"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label={intl.formatMessage({
                id: 'pages.setup.password',
                defaultMessage: 'Password',
              })}
              rules={[
                {
                  required: true,
                  message: intl.formatMessage({
                    id: 'pages.setup.password.required',
                    defaultMessage: 'Please enter a password',
                  }),
                },
                {
                  min: 6,
                  message: intl.formatMessage(
                    {
                      id: 'pages.setup.password.tooShort',
                      defaultMessage:
                        'Password must be at least {count} characters',
                    },
                    { count: 6 },
                  ),
                },
              ]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined />}
                autoComplete="new-password"
              />
            </Form.Item>

            <Form.Item
              name="confirm_password"
              label={intl.formatMessage({
                id: 'pages.setup.confirmPassword',
                defaultMessage: 'Confirm password',
              })}
              dependencies={['password']}
              rules={[
                {
                  required: true,
                  message: intl.formatMessage({
                    id: 'pages.setup.confirmPassword.required',
                    defaultMessage: 'Please confirm the password',
                  }),
                },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error(
                        intl.formatMessage({
                          id: 'pages.setup.passwordMismatch',
                          defaultMessage: 'The two passwords do not match',
                        }),
                      ),
                    );
                  },
                }),
              ]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined />}
                autoComplete="new-password"
              />
            </Form.Item>

            <Button
              type="primary"
              size="large"
              htmlType="submit"
              loading={submitting}
              className={styles.submit}
            >
              {intl.formatMessage({
                id: 'pages.setup.submit',
                defaultMessage: 'Create administrator',
              })}
            </Button>
          </Form>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Setup;
