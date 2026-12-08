/** @jest-environment jsdom */
import { afterEach, expect, jest, test } from '@jest/globals';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { LobbyView } from './LobbyView';
import { detectOsKind } from './OsBadge';

jest.mock('../devices', () => ({
  DevicePicker: () => null,
}));

afterEach(cleanup);

const text = (_key: string, fallback: string) => fallback;

test('detectOsKind 正确识别 Darwin/macOS/OS X、Windows、Linux 发行版、Android 与 iOS', () => {
  expect(detectOsKind('Darwin 24.1.0')).toBe('macos');
  expect(detectOsKind('macOS 15.2')).toBe('macos');
  expect(detectOsKind('osx / OS X 10.15')).toBe('macos');
  expect(detectOsKind('OS X 10.15')).toBe('macos');
  expect(detectOsKind('Windows 11 Pro')).toBe('windows');
  expect(detectOsKind('win10')).toBe('windows');
  expect(detectOsKind('Ubuntu 24.04')).toBe('linux');
  expect(detectOsKind('Ubuntu 24.04 Linux')).toBe('linux');
  expect(detectOsKind('Android Linux 14')).toBe('android');
  expect(detectOsKind('iOS 18')).toBe('ios');
  expect(detectOsKind('bios-custom')).toBe('unknown');
  expect(detectOsKind(undefined)).toBe('unknown');
});

test('LobbyView 回车校验就绪与非空状态，状态点如实区分就绪/失败/断开，支持最近与收藏操作', () => {
  const onConnect = jest.fn();
  const onConnectWithMeta = jest.fn();
  const onToggleFavorite = jest.fn();
  const onRemoveRecent = jest.fn();

  const recentEntries = [
    {
      id: '123456789',
      name: 'Studio Mac',
      os: 'Darwin',
      favorite: true,
      lastConnectedAt: 1000,
    },
  ];

  const baseProps = {
    hidden: false,
    ready: false,
    activeSession: false,
    state: 'idle',
    connected: false,
    targetId: '   ',
    onTargetIdChange: jest.fn(),
    webrtcEnabled: false,
    preferWebRtc: false,
    onPreferWebRtcChange: jest.fn(),
    recentEntries,
    onToggleFavorite,
    onRemoveRecent,
    isFavorite: (id: string) => id === '123456789',
    onConnect,
    onConnectWithMeta,
    text,
  };

  const view = render(React.createElement(LobbyView, baseProps));
  const input = screen.getByLabelText('Remote ID');

  // Not ready & whitespace ID: Enter must not connect
  fireEvent.keyDown(input, { key: 'Enter' });
  fireEvent.keyUp(input, { key: 'Enter' });
  expect(onConnect).not.toHaveBeenCalled();

  // Failed state must NOT show green dot
  view.rerender(
    React.createElement(LobbyView, {
      ...baseProps,
      ready: true,
      state: 'failed',
      targetId: '123456789',
    }),
  );
  const dot = document.querySelector('[data-failed]') as HTMLElement;
  expect(dot.getAttribute('data-connected')).toBe('false');
  expect(dot.getAttribute('data-failed')).toBe('true');

  // Ready & idle with valid ID: dot is green and Enter triggers connect
  view.rerender(
    React.createElement(LobbyView, {
      ...baseProps,
      ready: true,
      state: 'idle',
      targetId: '123456789',
    }),
  );
  expect(dot.getAttribute('data-connected')).toBe('true');
  expect(dot.getAttribute('data-failed')).toBe('false');
  fireEvent.keyDown(screen.getByLabelText('Remote ID'), {
    key: 'Enter',
    keyCode: 13,
  });
  expect(onConnect).toHaveBeenCalledTimes(1);

  // Recent card actions
  fireEvent.click(
    screen.getByRole('button', { name: 'Connect: Studio Mac (123456789)' }),
  );
  expect(onConnectWithMeta).toHaveBeenCalledWith(recentEntries[0]);

  fireEvent.click(
    screen.getByRole('button', { name: 'Remove from favorites' }),
  );
  expect(onToggleFavorite).toHaveBeenCalledWith(recentEntries[0]);

  fireEvent.click(screen.getByRole('button', { name: 'Remove: Studio Mac' }));
  expect(onRemoveRecent).toHaveBeenCalledWith('123456789');
});
