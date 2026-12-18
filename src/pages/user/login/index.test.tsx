/** @jest-environment jsdom */
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { cleanup, render } from '@testing-library/react';
import { App } from 'antd';
import React from 'react';
import Login from './index';

let mockInitialState: Record<string, any> = {};

jest.mock('@umijs/max', () => {
  const ReactRuntime = require('react');
  return {
    FormattedMessage: ({ defaultMessage }: { defaultMessage: string }) =>
      ReactRuntime.createElement(ReactRuntime.Fragment, null, defaultMessage),
    Helmet: ({ children }: { children: unknown }) =>
      ReactRuntime.createElement(ReactRuntime.Fragment, null, children),
    history: { push: jest.fn(), replace: jest.fn() },
    Link: ({ to, children }: { to: string; children: unknown }) =>
      ReactRuntime.createElement('a', { href: to }, children),
    useIntl: () => ({
      formatMessage: ({ defaultMessage }: { defaultMessage: string }) =>
        defaultMessage,
    }),
    useModel: () => ({
      initialState: mockInitialState,
      setInitialState: jest.fn(),
    }),
  };
});
jest.mock('@ant-design/pro-components', () => {
  const ReactRuntime = require('react');
  const ProFormText = ({ placeholder }: { placeholder: string }) =>
    ReactRuntime.createElement('input', {
      'aria-label': placeholder,
      placeholder,
    });
  ProFormText.Password = ({ placeholder }: { placeholder: string }) =>
    ReactRuntime.createElement('input', {
      'aria-label': placeholder,
      placeholder,
      type: 'password',
    });
  return {
    LoginForm: ({ children, actions }: Record<string, any>) =>
      ReactRuntime.createElement('form', null, children, actions),
    ProFormText,
  };
});
jest.mock('@/components', () => ({ Footer: () => null }));
jest.mock('antd-style', () => ({
  createStyles: () => () => ({ styles: {} }),
  keyframes: () => '',
}));
jest.mock('./components/Lang', () => () => null);
jest.mock('@/services/rustdesk-console/auth', () => ({
  getLoginOptions: jest.fn(() => Promise.resolve([])),
  login: jest.fn(),
  selectTfaMethod: jest.fn(),
}));
jest.mock('@/services/rustdesk-console/passkey', () => ({
  passkeyAuthBegin: jest.fn(),
  passkeyAuthVerify: jest.fn(),
}));
jest.mock('@/services/rustdesk-console/permission', () => ({
  getMyPermissions: jest.fn(),
}));
jest.mock('@/utils/webauthn', () => ({
  isWebAuthnSupported: () => false,
  prepareRequestOptions: jest.fn(),
  serializeAuthenticationResponse: jest.fn(),
}));

beforeEach(() => {
  mockInitialState = {};
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: () => false,
    }),
  });
});

afterEach(() => {
  cleanup();
});

test('keeps account fields visible when setup is not required', () => {
  const view = render(
    React.createElement(App, null, React.createElement(Login)),
  );

  expect(view.getByLabelText('Username')).toBeTruthy();
  expect(view.getByLabelText('Password')).toBeTruthy();
  expect(view.queryByText('Create the first administrator')).toBeNull();
});

test('offers an accessible setup link while keeping account fields visible', () => {
  mockInitialState = {
    frontendSettings: { setupRequired: true, webauthnEnabled: false },
  };
  const view = render(
    React.createElement(App, null, React.createElement(Login)),
  );

  expect(view.getByLabelText('Username')).toBeTruthy();
  expect(view.getByLabelText('Password')).toBeTruthy();
  const setupLink = view.getByRole('link', {
    name: 'Create the first administrator',
  });
  expect(setupLink.getAttribute('href')).toBe('/setup');
});
