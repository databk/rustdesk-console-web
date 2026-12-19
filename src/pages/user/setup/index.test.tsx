/** @jest-environment jsdom */
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { App } from 'antd';
import React from 'react';
import {
  currentUser as queryCurrentUser,
  login,
} from '@/services/rustdesk-console/auth';
import { getMyPermissions } from '@/services/rustdesk-console/permission';
import { getFrontendSettings } from '@/services/rustdesk-console/settings';
import { createInitialAdmin } from '@/services/rustdesk-console/setup';
import { TOKEN_KEY } from '@/utils/auth';
import Setup from './index';

type ModelState = Record<string, any>;

let mockModelState: ModelState = {};
const mockSetInitialState = jest.fn();

jest.mock('@umijs/max', () => {
  const ReactRuntime = require('react');
  return {
    Helmet: ({ children }: { children: unknown }) =>
      ReactRuntime.createElement(ReactRuntime.Fragment, null, children),
    history: { replace: jest.fn(), push: jest.fn() },
    useIntl: () => ({
      formatMessage: ({ defaultMessage }: { defaultMessage: string }) =>
        defaultMessage,
    }),
    useModel: () => {
      const [state, setState] = ReactRuntime.useState(mockModelState);
      const setInitialState = (updater: unknown) => {
        mockSetInitialState(updater);
        setState((previous: ModelState) => {
          const next =
            typeof updater === 'function'
              ? (updater as (state: ModelState) => ModelState)(previous)
              : (updater as ModelState);
          mockModelState = next;
          return next;
        });
      };
      return { initialState: state, setInitialState };
    },
  };
});
jest.mock('@/components', () => ({ Footer: () => null }));
jest.mock('antd-style', () => ({
  createStyles: () => () => ({ styles: {} }),
}));
jest.mock('../login/components/Lang', () => () => null);
jest.mock('@/services/rustdesk-console/auth', () => ({
  currentUser: jest.fn(),
  login: jest.fn(),
}));
jest.mock('@/services/rustdesk-console/permission', () => ({
  getMyPermissions: jest.fn(),
}));
jest.mock('@/services/rustdesk-console/settings', () => ({
  getFrontendSettings: jest.fn(),
}));
jest.mock('@/services/rustdesk-console/setup', () => ({
  createInitialAdmin: jest.fn(),
}));

import { history } from '@umijs/max';

const historyReplaceMock = jest.mocked(history.replace);
const queryCurrentUserMock = jest.mocked(queryCurrentUser);
const loginMock = jest.mocked(login);
const getMyPermissionsMock = jest.mocked(getMyPermissions);
const getFrontendSettingsMock = jest.mocked(getFrontendSettings);
const createInitialAdminMock = jest.mocked(createInitialAdmin);

beforeEach(() => {
  mockModelState = {};
  mockSetInitialState.mockReset();
  historyReplaceMock.mockReset();
  queryCurrentUserMock.mockReset();
  loginMock.mockReset();
  getMyPermissionsMock.mockReset();
  getFrontendSettingsMock.mockReset();
  createInitialAdminMock.mockReset();
  localStorage.clear();
  sessionStorage.clear();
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

test('rechecks settings after an initial load failure before leaving /setup', async () => {
  mockModelState = {
    frontendSettings: { setupRequired: false },
    frontendSettingsLoadFailed: true,
  };
  getFrontendSettingsMock.mockResolvedValue({
    watermarkEnabled: true,
    defaultLanguage: 'en-US',
    webauthnEnabled: false,
    setupRequired: true,
  });

  render(React.createElement(App, null, React.createElement(Setup)));

  await waitFor(() => expect(getFrontendSettingsMock).toHaveBeenCalledTimes(1));
  expect(mockSetInitialState).toHaveBeenCalled();
  expect(historyReplaceMock).not.toHaveBeenCalled();
});

test('leaves /setup when the rechecked settings confirm setup is complete', async () => {
  mockModelState = {
    frontendSettings: { setupRequired: false },
    frontendSettingsLoadFailed: true,
  };
  getFrontendSettingsMock.mockResolvedValue({
    watermarkEnabled: true,
    defaultLanguage: 'en-US',
    webauthnEnabled: false,
    setupRequired: false,
  });

  render(React.createElement(App, null, React.createElement(Setup)));

  await waitFor(() =>
    expect(historyReplaceMock).toHaveBeenCalledWith('/user/login'),
  );
});

test('keeps the created account configured when profile loading fails after automatic sign-in', async () => {
  mockModelState = {
    currentUser: undefined,
    frontendSettings: {
      watermarkEnabled: true,
      defaultLanguage: 'en-US',
      webauthnEnabled: false,
      setupRequired: true,
    },
    frontendSettingsLoadFailed: false,
  };
  createInitialAdminMock.mockResolvedValue({ message: 'ok' });
  loginMock.mockResolvedValue({
    type: 'access_token',
    access_token: 'issued-token',
  });
  queryCurrentUserMock.mockRejectedValue(new Error('profile unavailable'));

  const view = render(
    React.createElement(App, null, React.createElement(Setup)),
  );
  fireEvent.change(view.getByLabelText('Username'), {
    target: { value: 'owner' },
  });
  fireEvent.change(view.getByLabelText('Password'), {
    target: { value: 'secret-password' },
  });
  fireEvent.change(view.getByLabelText('Confirm password'), {
    target: { value: 'secret-password' },
  });
  fireEvent.click(view.getByRole('button', { name: 'Create administrator' }));

  await waitFor(() =>
    expect(historyReplaceMock).toHaveBeenCalledWith('/user/login'),
  );
  expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull();
  const updater = mockSetInitialState.mock.calls.at(-1)?.[0] as (
    state: ModelState,
  ) => ModelState;
  const next = updater(mockModelState);
  expect(next.frontendSettings.setupRequired).toBe(false);
  expect(next.currentUser).toBeUndefined();
});

test('clears the session when permission loading rejects authentication after automatic sign-in', async () => {
  mockModelState = {
    currentUser: undefined,
    frontendSettings: {
      watermarkEnabled: true,
      defaultLanguage: 'en-US',
      webauthnEnabled: false,
      setupRequired: true,
    },
    frontendSettingsLoadFailed: false,
  };
  createInitialAdminMock.mockResolvedValue({ message: 'ok' });
  loginMock.mockResolvedValue({
    type: 'access_token',
    access_token: 'issued-token',
  });
  queryCurrentUserMock.mockResolvedValue({ guid: 'owner-1' });
  getMyPermissionsMock.mockRejectedValue({ response: { status: 403 } });

  const view = render(
    React.createElement(App, null, React.createElement(Setup)),
  );
  fireEvent.change(view.getByLabelText('Username'), {
    target: { value: 'owner' },
  });
  fireEvent.change(view.getByLabelText('Password'), {
    target: { value: 'secret-password' },
  });
  fireEvent.change(view.getByLabelText('Confirm password'), {
    target: { value: 'secret-password' },
  });
  fireEvent.click(view.getByRole('button', { name: 'Create administrator' }));

  await waitFor(() =>
    expect(historyReplaceMock).toHaveBeenCalledWith('/user/login'),
  );
  expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull();
  const updater = mockSetInitialState.mock.calls.at(-1)?.[0] as (
    state: ModelState,
  ) => ModelState;
  const next = updater(mockModelState);
  expect(next.frontendSettings.setupRequired).toBe(false);
  expect(next.currentUser).toBeUndefined();
  expect(next.permissions).toBeUndefined();
  expect(next.permissionsLoadFailed).toBe(false);
});
