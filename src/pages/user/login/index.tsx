import {
  KeyOutlined,
  LockOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { LoginForm, ProFormText } from '@ant-design/pro-components';
import {
  FormattedMessage,
  Helmet,
  history,
  Link,
  useIntl,
  useModel,
} from '@umijs/max';
import { App, Button, Checkbox, Divider, Form, Alert } from 'antd';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { Footer } from '@/components';
import {
  getLoginOptions,
  login,
  selectTfaMethod,
} from '@/services/rustdesk-console/auth';
import {
  passkeyAuthBegin,
  passkeyAuthVerify,
} from '@/services/rustdesk-console/passkey';
import { getMyPermissions } from '@/services/rustdesk-console/permission';
import { removeToken, setToken } from '@/utils/auth';
import {
  isWebAuthnSupported,
  prepareRequestOptions,
  serializeAuthenticationResponse,
} from '@/utils/webauthn';
import Settings from '../../../../config/defaultSettings';
import ForgotPasswordModal from './components/ForgotPasswordModal';
import Lang from './components/Lang';
import LoginMessage from './components/LoginMessage';
import OidcLogin from './components/OidcLogin';
import PasskeyVerifyStep from './components/PasskeyVerifyStep';
import VerifyStep from './components/VerifyStep';
import { useStyles } from './styles';
import type { AuthStep, TfaAlternative, VerifySession } from './types';
import {
  buildTfaState,
  getDeviceInfo,
  parseOidcOptions,
  resolvePostLoginPath,
  type TfaState,
} from './utils';

const Login: React.FC = () => {
  const [authStep, setAuthStep] = useState<AuthStep>('account');
  const [verifySession, setVerifySession] = useState<VerifySession | null>(
    null,
  );
  const [loginError, setLoginError] = useState<string>('');
  const [rememberMe, setRememberMe] = useState(
    () => localStorage.getItem('rememberMe') === '1',
  );
  const [submitting, setSubmitting] = useState(false);
  const [oidcOptions, setOidcOptions] = useState<API.OidcLoginInfo[]>([]);
  const [passkeySupported] = useState(() => isWebAuthnSupported());
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const { initialState, setInitialState } = useModel('@@initialState');
  const webauthnEnabled =
    initialState?.frontendSettings?.webauthnEnabled ?? false;
  let setupHint: { id: string; defaultMessage: string } | undefined;
  if (initialState?.frontendSettings?.setupRequired) {
    setupHint = {
      id: 'pages.login.setupRequired',
      defaultMessage: 'This console has not been initialized yet.',
    };
  } else if (initialState?.frontendSettingsLoadFailed) {
    setupHint = {
      id: 'pages.login.setupCheckFailed',
      defaultMessage:
        'Could not verify whether the console has been initialized.',
    };
  }
  const { styles } = useStyles();
  const { message } = App.useApp();
  const intl = useIntl();
  const [accountForm] = Form.useForm();
  const tfaRequestEpoch = useRef(0);
  const tfaBusyEpoch = useRef(0);

  const isVerifyStep =
    authStep === 'email_check' ||
    authStep === 'tfa_check' ||
    authStep === 'passkey_check' ||
    authStep === 'enforce_tfa_setup';

  useEffect(() => {
    (async () => {
      try {
        const res = await getLoginOptions();
        setOidcOptions(parseOidcOptions(res));
      } catch {
        // Silently ignore - OIDC is optional
      }
    })();
  }, []);

  const handleLoginSuccess = useCallback(
    async (token: string, user?: API.CurrentUser) => {
      setToken(token, rememberMe);
      let permissions: API.EffectivePermissions | undefined;
      try {
        permissions = await getMyPermissions({ skipErrorHandler: true });
      } catch (error) {
        const status = (error as { response?: { status?: number } })?.response
          ?.status;
        if (status === 401 || status === 403) {
          removeToken();
          flushSync(() => {
            setInitialState((state) => ({
              ...state,
              currentUser: undefined,
              permissions: undefined,
              permissionsLoadFailed: false,
            }));
          });
          setLoginError(
            intl.formatMessage({
              id: 'pages.login.failure',
              defaultMessage: 'Login failed, please try again!',
            }),
          );
          return;
        }
        flushSync(() => {
          setInitialState((state) => ({
            ...state,
            currentUser: user,
            permissions: undefined,
            permissionsLoadFailed: true,
          }));
        });
        message.error(
          intl.formatMessage({
            id: 'pages.login.permissionsLoadFailed',
            defaultMessage:
              'Permissions could not be loaded. Opened the personal address book; refresh to retry.',
          }),
        );
        history.push('/address-book/personal');
        window.dispatchEvent(new Event('auth:permissions-stale'));
        return;
      }
      if (user || permissions) {
        flushSync(() => {
          setInitialState((s) => ({
            ...s,
            currentUser: user,
            permissions,
            permissionsLoadFailed: false,
          }));
        });
      }
      message.success(
        intl.formatMessage({
          id: 'pages.login.success',
          defaultMessage: 'Login successful!',
        }),
      );
      const urlParams = new URL(window.location.href).searchParams;
      history.push(
        resolvePostLoginPath(urlParams.get('redirect'), {
          currentUser: user,
          permissions,
        }),
      );
    },
    [rememberMe, intl, message, setInitialState],
  );

  const handleLoginError = useCallback(
    (error: unknown, defaultMsgId: string, defaultMsg: string) => {
      const err = error as {
        response?: {
          status?: number;
          data?: { error?: string; message?: string };
        };
      };
      const status = err?.response?.status;
      if (status === 400 || status === 401) {
        const errorData = err?.response?.data;
        setLoginError(
          errorData?.error ||
            errorData?.message ||
            intl.formatMessage({
              id: defaultMsgId,
              defaultMessage: defaultMsg,
            }),
        );
      } else {
        setLoginError(
          intl.formatMessage({ id: defaultMsgId, defaultMessage: defaultMsg }),
        );
      }
    },
    [intl],
  );

  const enterTfaState = useCallback(
    (state: TfaState) => {
      setVerifySession(state.session);
      setAuthStep(state.step);
      if (state.step === 'email_check') {
        message.info(
          intl.formatMessage({
            id: 'pages.login.emailCheck.sent',
            defaultMessage: 'A verification code has been sent to your email',
          }),
        );
      }
    },
    [intl, message],
  );

  const completePasskeyAuth = useCallback(
    async (
      secret: string,
      options: API.PublicKeyCredentialRequestOptionsJSON,
    ): Promise<API.LoginResponse> => {
      const publicKey = prepareRequestOptions(options);
      const credential = await navigator.credentials.get({ publicKey });
      if (!credential || !(credential instanceof PublicKeyCredential)) {
        throw new Error('No credential returned');
      }
      const response = serializeAuthenticationResponse(credential);
      const deviceInfo = getDeviceInfo();
      return passkeyAuthVerify({ secret, response, deviceInfo });
    },
    [],
  );

  const handlePasskeyVerify = useCallback(async () => {
    if (!verifySession?.passkeyOptions || !verifySession?.secret) return;
    setLoginError('');
    setSubmitting(true);
    try {
      const msg = await completePasskeyAuth(
        verifySession.secret,
        verifySession.passkeyOptions,
      );
      if (msg.access_token) {
        await handleLoginSuccess(msg.access_token, msg.user);
      }
    } catch (error: unknown) {
      const err = error as { name?: string };
      if (err?.name === 'NotAllowedError') {
        setLoginError(
          intl.formatMessage({
            id: 'pages.login.passkey.cancelled',
            defaultMessage: 'Passkey verification was cancelled',
          }),
        );
      } else {
        handleLoginError(
          error,
          'pages.login.passkey.failed',
          'Passkey verification failed',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }, [
    verifySession,
    completePasskeyAuth,
    handleLoginSuccess,
    handleLoginError,
    intl,
  ]);

  const handleSelectTfaMethod = useCallback(
    async (
      method: API.TfaMethod,
      source?: VerifySession,
      internal = false,
    ): Promise<boolean> => {
      const session = source ?? verifySession;
      if (!session?.secret || (!internal && tfaBusyEpoch.current !== 0)) {
        return false;
      }
      const epoch = ++tfaRequestEpoch.current;
      tfaBusyEpoch.current = epoch;
      setLoginError('');
      setSubmitting(true);
      try {
        const msg = await selectTfaMethod({
          secret: session.secret,
          method,
          deviceInfo: getDeviceInfo(),
        });
        if (epoch !== tfaRequestEpoch.current) return false;
        if (msg.type === 'access_token' && msg.access_token) {
          await handleLoginSuccess(msg.access_token, msg.user);
          return true;
        }
        const state = buildTfaState(msg, session.username);
        if (state) {
          enterTfaState(state);
          return true;
        }
        setLoginError(
          intl.formatMessage({
            id: 'pages.login.tfa.switchFailed',
            defaultMessage: 'Failed to switch verification method',
          }),
        );
        return false;
      } catch (error: unknown) {
        if (epoch === tfaRequestEpoch.current) {
          handleLoginError(
            error,
            'pages.login.tfa.switchFailed',
            'Failed to switch verification method',
          );
        }
        return false;
      } finally {
        if (tfaBusyEpoch.current === epoch) {
          tfaBusyEpoch.current = 0;
          setSubmitting(false);
        }
      }
    },
    [verifySession, enterTfaState, handleLoginSuccess, handleLoginError, intl],
  );

  const enterTfaStateWithFallback = useCallback(
    async (state: TfaState): Promise<void> => {
      if (state.step === 'passkey_check' && !passkeySupported) {
        const fallback = state.session.tfaMethods?.find(
          (method) => method !== 'passkey',
        );
        if (
          fallback &&
          (await handleSelectTfaMethod(fallback, state.session, true))
        ) {
          return;
        }
      }
      enterTfaState(state);
    },
    [passkeySupported, handleSelectTfaMethod, enterTfaState],
  );

  const handlePasskeyLogin = useCallback(async () => {
    setLoginError('');
    setSubmitting(true);
    try {
      const beginRes = await passkeyAuthBegin();
      const msg = await completePasskeyAuth(beginRes.secret, beginRes.options);
      if (msg.access_token) {
        await handleLoginSuccess(msg.access_token, msg.user);
      }
    } catch (error: unknown) {
      const err = error as { name?: string };
      if (err?.name === 'NotAllowedError') {
        // User cancelled - silently reset, no error message
      } else {
        handleLoginError(
          error,
          'pages.login.passkey.failed',
          'Passkey login failed',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }, [completePasskeyAuth, handleLoginSuccess, handleLoginError, intl]);

  const handleAccountSubmit = useCallback(
    async (values: API.LoginParams) => {
      setLoginError('');
      setSubmitting(true);
      try {
        const deviceInfo = getDeviceInfo();
        const msg = await login({
          username: values.username?.trim(),
          password: values.password,
          autoLogin: rememberMe,
          deviceInfo,
        });

        if (msg.type === 'access_token' && msg.access_token) {
          await handleLoginSuccess(msg.access_token, msg.user);
          return;
        }

        if (msg.type === 'enforce_tfa_setup' && msg.secret) {
          setVerifySession({
            username: values.username?.trim() || '',
            secret: msg.secret,
            tfaSetupSecret: msg.tfa_setup_secret,
            tfaSetupOtpauthUrl: msg.tfa_setup_otpauth_url,
          });
          setAuthStep('enforce_tfa_setup');
          return;
        }

        const state = buildTfaState(msg, values.username?.trim() || '');
        if (state) {
          await enterTfaStateWithFallback(state);
          return;
        }

        setLoginError(
          intl.formatMessage({
            id: 'pages.login.failure',
            defaultMessage: 'Login failed, please try again!',
          }),
        );
      } catch (error: unknown) {
        handleLoginError(
          error,
          'pages.login.failure',
          'Login failed, please try again!',
        );
      } finally {
        setSubmitting(false);
      }
    },
    [
      rememberMe,
      intl,
      message,
      enterTfaStateWithFallback,
      handleSelectTfaMethod,
      enterTfaState,
      handleLoginSuccess,
      handleLoginError,
    ],
  );

  const handleVerifySubmit = useCallback(
    async (code: string) => {
      if (!verifySession || code.length < 6 || tfaBusyEpoch.current !== 0) {
        return;
      }
      const epoch = ++tfaRequestEpoch.current;
      tfaBusyEpoch.current = epoch;
      setLoginError('');
      setSubmitting(true);
      try {
        const deviceInfo = getDeviceInfo();
        const params: API.LoginParams = {
          username: verifySession.username,
          secret: verifySession.secret,
          autoLogin: rememberMe,
          deviceInfo,
        };

        if (authStep === 'email_check') {
          params.type = 'email_code';
          params.verificationCode = code;
        } else if (
          authStep === 'tfa_check' ||
          authStep === 'enforce_tfa_setup'
        ) {
          params.type = 'tfa_code';
          params.tfaCode = code;
        }

        const msg = await login(params);

        if (epoch !== tfaRequestEpoch.current) return;

        if (msg.type === 'access_token' && msg.access_token) {
          await handleLoginSuccess(msg.access_token, msg.user);
          return;
        }

        const state = buildTfaState(msg, verifySession.username);
        if (state) {
          await enterTfaStateWithFallback(state);
          return;
        }

        setLoginError(
          intl.formatMessage({
            id: 'pages.login.failure',
            defaultMessage: 'Login failed, please try again!',
          }),
        );
      } catch (error: unknown) {
        if (epoch === tfaRequestEpoch.current) {
          handleLoginError(
            error,
            'pages.login.verifyCode.invalid',
            'Invalid verification code',
          );
        }
      } finally {
        if (tfaBusyEpoch.current === epoch) {
          tfaBusyEpoch.current = 0;
          setSubmitting(false);
        }
      }
    },
    [
      authStep,
      verifySession,
      rememberMe,
      intl,
      message,
      enterTfaStateWithFallback,
      handleLoginSuccess,
      handleLoginError,
    ],
  );

  const handleBackToAccount = useCallback(() => {
    tfaRequestEpoch.current += 1;
    tfaBusyEpoch.current = 0;
    setAuthStep('account');
    setVerifySession(null);
    setLoginError('');
    setSubmitting(false);
  }, []);

  const handleForgotPassword = () => {
    setForgotPasswordOpen(true);
  };

  const verifyStepTitle = useMemo(() => {
    if (authStep === 'email_check') {
      return intl.formatMessage({
        id: 'pages.login.emailCheck.title',
        defaultMessage: 'Email Verification',
      });
    }
    if (authStep === 'tfa_check') {
      return intl.formatMessage({
        id: 'pages.login.tfaCheck.title',
        defaultMessage: 'Two-Factor Authentication',
      });
    }
    return '';
  }, [authStep, intl]);

  const verifyStepDescription = useMemo(() => {
    if (authStep === 'email_check' && verifySession?.emailHint) {
      return intl.formatMessage(
        {
          id: 'pages.login.emailCheck.description',
          defaultMessage: 'A 6-digit code has been sent to {email}',
        },
        { email: verifySession.emailHint },
      );
    }
    if (authStep === 'tfa_check') {
      return intl.formatMessage({
        id: 'pages.login.tfaCheck.description',
        defaultMessage: 'Enter the 6-digit code from your authenticator app',
      });
    }
    return '';
  }, [authStep, verifySession, intl]);

  const tfaAlternatives = useMemo<TfaAlternative[]>(() => {
    const methods = verifySession?.tfaMethods ?? [];
    const active: API.TfaMethod | null =
      authStep === 'passkey_check'
        ? 'passkey'
        : authStep === 'tfa_check'
          ? 'totp'
          : authStep === 'email_check'
            ? 'email'
            : null;
    const labels: Record<
      API.TfaMethod,
      { id: string; defaultMessage: string }
    > = {
      passkey: {
        id: 'pages.login.tfa.passkey',
        defaultMessage: 'Use a passkey instead',
      },
      totp: {
        id: 'pages.login.tfa.totp',
        defaultMessage: 'Use an authenticator app instead',
      },
      email: {
        id: 'pages.login.tfa.email',
        defaultMessage: 'Email me a code instead',
      },
    };
    return methods
      .filter(
        (method) =>
          method !== active && (method !== 'passkey' || passkeySupported),
      )
      .map((method) => ({
        method,
        label: intl.formatMessage(labels[method]),
        onClick: () => {
          void handleSelectTfaMethod(method);
        },
      }));
  }, [authStep, verifySession, passkeySupported, intl, handleSelectTfaMethod]);

  return (
    <div className={styles.container}>
      <Helmet>
        <title>
          {intl.formatMessage({ id: 'menu.login', defaultMessage: 'Login' })}
          {` - ${Settings.title}`}
        </title>
      </Helmet>
      <Lang />
      <div style={{ flex: 1, padding: '32px 0' }}>
        <LoginForm
          form={accountForm}
          contentStyle={{ minWidth: 280, maxWidth: '75vw' }}
          logo={<img alt="logo" src="/logo.svg" />}
          title="RustDesk Console"
          subTitle="RustDesk Remote Desktop Management Console"
          initialValues={{ rememberMe }}
          onValuesChange={(values) => {
            if (values.rememberMe !== undefined) {
              setRememberMe(values.rememberMe);
              if (values.rememberMe) {
                localStorage.setItem('rememberMe', '1');
              } else {
                localStorage.removeItem('rememberMe');
              }
            }
          }}
          onFinish={async (values) => {
            await handleAccountSubmit(values as API.LoginParams);
          }}
          submitter={
            isVerifyStep
              ? { render: () => null }
              : {
                  searchConfig: {
                    submitText: intl.formatMessage({
                      id: 'pages.login.submit',
                      defaultMessage: 'Login',
                    }),
                  },
                  submitButtonProps: {
                    loading: submitting,
                    size: 'large',
                    style: { width: '100%' },
                  },
                }
          }
          actions={
            authStep === 'account' &&
            ((passkeySupported && webauthnEnabled) ||
              oidcOptions.length > 0) ? (
              <div>
                <Divider className={styles.oidcDivider}>
                  {intl.formatMessage({
                    id: 'pages.login.oidc.divider',
                    defaultMessage: 'Or continue with',
                  })}
                </Divider>
                {passkeySupported && webauthnEnabled && (
                  <Button
                    block
                    size="large"
                    icon={<KeyOutlined />}
                    loading={submitting}
                    onClick={handlePasskeyLogin}
                    className={styles.passkeyButton}
                  >
                    {intl.formatMessage({
                      id: 'pages.login.passkey.login',
                      defaultMessage: 'Sign in with Passkey',
                    })}
                  </Button>
                )}
                <OidcLogin options={oidcOptions} loading={submitting} />
              </div>
            ) : null
          }
        >
          {authStep === 'account' && (
            <div>
              {setupHint && (
                <Alert
                  type="info"
                  showIcon
                  style={{ marginBottom: 16 }}
                  message={intl.formatMessage(setupHint)}
                  action={
                    <Link to="/setup" replace>
                      {intl.formatMessage({
                        id: 'pages.login.setupLink',
                        defaultMessage: 'Create the first administrator',
                      })}
                    </Link>
                  }
                />
              )}
              {loginError && <LoginMessage content={loginError} />}

              <ProFormText
                name="username"
                fieldProps={{
                  size: 'large',
                  prefix: <UserOutlined />,
                  autoComplete: 'username',
                }}
                placeholder={intl.formatMessage({
                  id: 'pages.login.username.placeholder',
                  defaultMessage: 'Username',
                })}
                rules={[
                  {
                    required: true,
                    message: (
                      <FormattedMessage
                        id="pages.login.username.required"
                        defaultMessage="Please enter your username!"
                      />
                    ),
                  },
                ]}
              />

              <ProFormText.Password
                name="password"
                fieldProps={{
                  size: 'large',
                  prefix: <LockOutlined />,
                  autoComplete: 'current-password',
                }}
                placeholder={intl.formatMessage({
                  id: 'pages.login.password.placeholder',
                  defaultMessage: 'Password',
                })}
                rules={[
                  {
                    required: true,
                    message: (
                      <FormattedMessage
                        id="pages.login.password.required"
                        defaultMessage="Please enter your password!"
                      />
                    ),
                  },
                ]}
              />

              <div className={styles.loginFormExtra}>
                <Form.Item name="rememberMe" valuePropName="checked" noStyle>
                  <Checkbox>
                    {intl.formatMessage({
                      id: 'pages.login.rememberMe',
                      defaultMessage: 'Remember me',
                    })}
                  </Checkbox>
                </Form.Item>
                <a
                  className={styles.forgotPassword}
                  onClick={handleForgotPassword}
                >
                  {intl.formatMessage({
                    id: 'pages.login.forgotPassword',
                    defaultMessage: 'Forgot Password?',
                  })}
                </a>
              </div>
            </div>
          )}

          {authStep === 'email_check' && (
            <VerifyStep
              icon={<MailOutlined className={styles.verifyIcon} />}
              title={verifyStepTitle}
              description={verifyStepDescription}
              resetKey="email"
              error={loginError}
              submitting={submitting}
              alternatives={tfaAlternatives}
              onSubmit={handleVerifySubmit}
              onBack={handleBackToAccount}
            />
          )}

          {authStep === 'tfa_check' && (
            <VerifyStep
              icon={<SafetyCertificateOutlined className={styles.verifyIcon} />}
              title={verifyStepTitle}
              description={verifyStepDescription}
              resetKey="tfa"
              error={loginError}
              submitting={submitting}
              alternatives={tfaAlternatives}
              onSubmit={handleVerifySubmit}
              onBack={handleBackToAccount}
            />
          )}

          {authStep === 'enforce_tfa_setup' && verifySession && (
            <VerifyStep
              icon={<SafetyCertificateOutlined className={styles.verifyIcon} />}
              title={intl.formatMessage({
                id: 'pages.login.enforceTfaSetup.title',
                defaultMessage: 'Set Up Two-Factor Authentication',
              })}
              description={intl.formatMessage({
                id: 'pages.login.enforceTfaSetup.description',
                defaultMessage:
                  'Your administrator requires 2FA. Scan the QR code with your authenticator app and enter the 6-digit code.',
              })}
              resetKey="enforce_tfa_setup"
              error={loginError}
              submitting={submitting}
              alternatives={tfaAlternatives}
              onSubmit={handleVerifySubmit}
              onBack={handleBackToAccount}
              qrCodeUrl={verifySession.tfaSetupOtpauthUrl}
              secret={verifySession.tfaSetupSecret}
            />
          )}

          {authStep === 'passkey_check' && (
            <PasskeyVerifyStep
              error={loginError}
              submitting={submitting}
              alternatives={tfaAlternatives}
              onVerify={handlePasskeyVerify}
              onBack={handleBackToAccount}
            />
          )}
        </LoginForm>
      </div>
      <ForgotPasswordModal
        open={forgotPasswordOpen}
        initialUsername={accountForm.getFieldValue('username')}
        onClose={() => setForgotPasswordOpen(false)}
      />
      <Footer />
    </div>
  );
};

export default Login;
