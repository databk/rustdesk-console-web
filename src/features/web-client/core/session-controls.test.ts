import '../input/dom-test-encoding';
import { expect, jest, test } from '@jest/globals';
import { hbb } from '../protocol';
import { RemoteSession, type SessionPermissions } from './session';

function connectedSession() {
  const sent: hbb.Message[] = [];
  const permissionsChanged =
    jest.fn<(permissions: SessionPermissions) => void>();
  const session = new RemoteSession({
    security: jest.fn(),
    state: jest.fn(),
    error: jest.fn(),
    message: jest.fn<() => void>(),
    permissions: permissionsChanged,
  });
  const internal = session as unknown as {
    state: string;
    permissions: SessionPermissions;
    supportedPrivacyImpls: string[];
    activePrivacyImplKey: string;
    transport: { send: (bytes: Uint8Array) => void; close: () => void };
  };
  internal.state = 'connected';
  internal.transport = {
    send: (bytes: Uint8Array) => {
      sent.push(hbb.Message.decode(bytes));
    },
    close: jest.fn(),
  };
  return { session, internal, sent, permissionsChanged };
}

test('privacyMode, blockInput, lockAfterSessionEnd, and restartRemoteDevice emit expected protocol messages', () => {
  const { session, sent } = connectedSession();
  expect(session.setPrivacyMode(true)).toBe(true);
  expect(session.setBlockInput(true)).toBe(true);
  expect(session.setLockAfterSessionEnd(true)).toBe(true);
  expect(session.restartRemoteDevice()).toBe(true);

  expect(sent[0]?.misc?.togglePrivacyMode).toEqual(
    expect.objectContaining({ on: true, implKey: '' }),
  );
  expect(sent[0]?.misc?.option).toBeNull();
  expect(sent[1]?.misc?.option?.blockInput).toBe(
    hbb.OptionMessage.BoolOption.Yes,
  );
  expect(sent[2]?.misc?.option?.lockAfterSessionEnd).toBe(
    hbb.OptionMessage.BoolOption.Yes,
  );
  expect(sent[3]?.misc?.restartRemoteDevice).toBe(true);
});

test('setPrivacyMode selects peer-advertised implementation key, rejects unsupported explicit key, and reuses active key on disable', () => {
  const { session, internal, sent } = connectedSession();
  internal.supportedPrivacyImpls = [
    'privacy_mode_impl_exclude_from_capture',
    'privacy_mode_impl_virtual_display',
  ];

  expect(session.setPrivacyMode(true)).toBe(true);
  expect(sent[0]?.misc?.togglePrivacyMode).toEqual(
    expect.objectContaining({
      on: true,
      implKey: 'privacy_mode_impl_exclude_from_capture',
    }),
  );

  expect(
    session.setPrivacyMode(true, 'privacy_mode_impl_virtual_display'),
  ).toBe(true);
  expect(sent[1]?.misc?.togglePrivacyMode).toEqual(
    expect.objectContaining({
      on: true,
      implKey: 'privacy_mode_impl_virtual_display',
    }),
  );

  expect(session.setPrivacyMode(true, 'unsupported_impl')).toBe(false);
  expect(sent).toHaveLength(2);

  internal.activePrivacyImplKey = 'privacy_mode_impl_virtual_display';
  expect(session.setPrivacyMode(false)).toBe(true);
  expect(sent[2]?.misc?.togglePrivacyMode).toEqual(
    expect.objectContaining({
      on: false,
      implKey: 'privacy_mode_impl_virtual_display',
    }),
  );
});

test('privacyMode, blockInput, lockAfterSessionEnd, and restart respect remote permission denial and readOnly', () => {
  const { session, internal, sent } = connectedSession();
  internal.permissions.privacyMode = false;
  internal.permissions.blockInput = false;
  internal.permissions.restart = false;

  expect(session.setPrivacyMode(true)).toBe(false);
  expect(session.setBlockInput(true)).toBe(false);
  expect(session.restartRemoteDevice()).toBe(false);
  expect(sent).toHaveLength(0);

  // Turning off privacy/blockInput stays allowed even if re-enabling is denied
  expect(session.setPrivacyMode(false)).toBe(true);
  expect(session.setBlockInput(false)).toBe(true);
  expect(sent).toHaveLength(2);

  // Remote keyboard revocation blocks enabling both blockInput and lockAfterSessionEnd, while disabling stays allowed
  internal.permissions.blockInput = true;
  internal.permissions.keyboard = false;
  expect(session.setBlockInput(true)).toBe(false);
  expect(session.setBlockInput(false)).toBe(true);
  expect(session.setLockAfterSessionEnd(true)).toBe(false);
  expect(session.setLockAfterSessionEnd(false)).toBe(true);
  internal.permissions.keyboard = true;

  // Local readOnly mode blocks enabling disruptive controls & restart, while allowing turning them off
  internal.permissions.privacyMode = true;
  internal.permissions.blockInput = true;
  internal.permissions.restart = true;
  session.setReadOnly(true);
  expect(session.setPrivacyMode(true)).toBe(false);
  expect(session.setBlockInput(true)).toBe(false);
  expect(session.setLockAfterSessionEnd(true)).toBe(false);
  expect(session.restartRemoteDevice()).toBe(false);
  expect(session.setPrivacyMode(false)).toBe(true);
  expect(session.setBlockInput(false)).toBe(true);
  expect(session.setLockAfterSessionEnd(false)).toBe(true);
  expect(sent).toHaveLength(7);
});

test('disconnected session rejects control commands safely', () => {
  const { session, internal, sent } = connectedSession();
  internal.state = 'closed';
  expect(session.setPrivacyMode(true)).toBe(false);
  expect(session.setBlockInput(true)).toBe(false);
  expect(session.setLockAfterSessionEnd(true)).toBe(false);
  expect(session.restartRemoteDevice()).toBe(false);
  expect(sent).toHaveLength(0);
});

test('atomic press macro chord preserves physically held modifiers in RemoteSession', () => {
  const { session, sent } = connectedSession();
  // Operator holds physical Control
  expect(
    session.sendInput({
      keyEvent: {
        controlKey: hbb.ControlKey.Control,
        down: true,
        mode: hbb.KeyboardMode.Legacy,
      },
    }),
  ).toBe(true);
  // Atomic press chord (e.g. Task Manager Ctrl+Shift+Esc) must not delete held Control
  expect(
    session.sendInput({
      keyEvent: {
        controlKey: hbb.ControlKey.Escape,
        press: true,
        mode: hbb.KeyboardMode.Legacy,
        modifiers: [hbb.ControlKey.Control, hbb.ControlKey.Shift],
      },
    }),
  ).toBe(true);
  sent.length = 0;
  // Disconnect cleanup still releases the operator's physically held Control key
  session.disconnect();
  expect(sent).toEqual([
    expect.objectContaining({
      keyEvent: expect.objectContaining({
        controlKey: hbb.ControlKey.Control,
        down: false,
      }),
    }),
  ]);
});

test('camera mode blocks desktop-only controls and omits showRemoteCursor in setViewOptions', () => {
  const { session, internal, sent } = connectedSession();
  (internal as unknown as { mode: 'desktop' | 'camera' }).mode = 'camera';
  expect(
    session.sendInput({
      keyEvent: {
        chr: 97,
        down: true,
        mode: hbb.KeyboardMode.Legacy,
      },
    }),
  ).toBe(false);
  expect(session.setClipboardEnabled(true)).toBe(false);
  expect(session.setPrivacyMode(true)).toBe(false);
  expect(session.setBlockInput(true)).toBe(false);
  expect(session.setLockAfterSessionEnd(true)).toBe(false);
  expect(session.restartRemoteDevice()).toBe(false);
  expect(sent).toHaveLength(0);

  expect(
    session.setViewOptions({
      quality: 'balanced',
      fps: 30,
      remoteCursor: true,
    }),
  ).toBe(true);
  expect(sent).toHaveLength(1);
  expect(sent[0]?.misc?.option).toEqual(
    expect.objectContaining({
      imageQuality: hbb.ImageQuality.Balanced,
      customFps: 30,
    }),
  );
  expect(
    Object.prototype.hasOwnProperty.call(
      sent[0]?.misc?.option ?? {},
      'showRemoteCursor',
    ),
  ).toBe(false);
});
