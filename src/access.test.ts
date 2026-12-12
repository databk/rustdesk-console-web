import { expect, test } from '@jest/globals';
import routes from '../config/routes';
import createAccess from './access';

test('sends the neutral root route to a page available to every signed-in user', () => {
  const rootRoute = routes.find((route) => route.path === '/');

  expect(rootRoute?.redirect).toBe('/address-book/personal');
});

test('derives delegated route capabilities from effective permissions', () => {
  const access = createAccess({
    currentUser: { is_admin: false },
    permissions: {
      permissions: ['users.view', 'devices.view', 'devices.edit'],
      scopes: {
        'devices.view': {
          scope_type: 'device_group',
          device_group_guids: ['group-a'],
        },
      },
    },
  });

  expect(access.canUsersView).toBe(true);
  expect(access.canDevicesView).toBe(true);
  expect(access.canDevicesEdit).toBe(true);
  expect(access.canDevicesDelete).toBe(false);
  expect(access.canAdmin).toBe(false);
});

test('preserves the protected super-administrator presentation path', () => {
  const access = createAccess({
    currentUser: { is_admin: true },
    permissions: { permissions: [], scopes: {} },
  });

  expect(access.isSuperAdmin).toBe(true);
  expect(access.canAdmin).toBe(true);
  expect(access.canUsersView).toBe(true);
  expect(access.canStrategiesDelete).toBe(true);
});

test('fails closed when the permissions payload is malformed', () => {
  const access = createAccess({
    currentUser: { is_admin: false },
    permissions: {
      permissions: 'devices.view' as unknown as string[],
      scopes: {},
    },
  });

  expect(access.canDevicesView).toBe(false);
  expect(access.permissions).toEqual([]);
});

test('opens the deleted-device manager only for a global delete scope', () => {
  const groupScoped = createAccess({
    currentUser: { is_admin: false },
    permissions: {
      permissions: ['devices.delete'],
      scopes: {
        'devices.delete': {
          scope_type: 'device_group',
          device_group_guids: ['group-a'],
        },
      },
    },
  });
  const globalScoped = createAccess({
    currentUser: { is_admin: false },
    permissions: {
      permissions: ['devices.delete'],
      scopes: {
        'devices.delete': { scope_type: 'global', device_group_guids: [] },
      },
    },
  });
  const superAdmin = createAccess({
    currentUser: { is_admin: true },
    permissions: { permissions: [], scopes: {} },
  });

  expect(groupScoped.canManageDeletedDevices).toBe(false);
  expect(globalScoped.canManageDeletedDevices).toBe(true);
  expect(superAdmin.canManageDeletedDevices).toBe(true);
});

test('opens the strategy route for view-only or assign-only users', () => {
  const viewOnly = createAccess({
    currentUser: { is_admin: false },
    permissions: { permissions: ['strategies.view'], scopes: {} },
  });
  const assignOnly = createAccess({
    currentUser: { is_admin: false },
    permissions: { permissions: ['strategies.assign'], scopes: {} },
  });

  expect(viewOnly.canStrategiesAccess).toBe(true);
  expect(viewOnly.canStrategiesAssign).toBe(false);
  expect(assignOnly.canStrategiesAccess).toBe(true);
  expect(assignOnly.canStrategiesView).toBe(false);
});

test('opens only the connection audit route for disconnect-only users', () => {
  const disconnectOnly = createAccess({
    currentUser: { is_admin: false },
    permissions: { permissions: ['devices.disconnect'], scopes: {} },
  });

  expect(disconnectOnly.canAuditConnectionAccess).toBe(true);
  expect(disconnectOnly.canAuditView).toBe(false);
});

test('device operators cannot acquire global server controls', () => {
  const deviceOperator = createAccess({
    currentUser: { is_admin: false },
    permissions: {
      permissions: ['devices.view', 'devices.disconnect', 'devices.status'],
      scopes: {},
    },
  });
  expect(deviceOperator.canServersView).toBe(false);
  expect(deviceOperator.canServersControl).toBe(false);
  expect(deviceOperator.canServersDisconnect).toBe(false);
  const observer = createAccess({
    currentUser: { is_admin: false },
    permissions: { permissions: ['servers.view'], scopes: {} },
  });
  expect(observer.canServersView).toBe(true);
  expect(observer.canServersControl).toBe(false);
  expect(observer.canServersBan).toBe(false);
});

test('网页远控必须专门授权，文件与摄像头权限不能独立打开网页连接', () => {
  const ordinary = createAccess({
    currentUser: { is_admin: false },
    permissions: { permissions: ['devices.view'], scopes: {} },
  });
  expect(ordinary.canWebClientConnect).toBe(false);
  expect(ordinary.canWebClientFileTransfer).toBe(false);
  expect(ordinary.canWebClientViewCamera).toBe(false);
  const fileOnly = createAccess({
    currentUser: { is_admin: false },
    permissions: { permissions: ['web_client.file_transfer'], scopes: {} },
  });
  expect(fileOnly.canWebClientFileTransfer).toBe(false);
  const cameraOnly = createAccess({
    currentUser: { is_admin: false },
    permissions: { permissions: ['web_client.view_camera'], scopes: {} },
  });
  expect(cameraOnly.canWebClientViewCamera).toBe(false);
  const granted = createAccess({
    currentUser: { is_admin: false },
    permissions: {
      permissions: [
        'web_client.connect',
        'web_client.file_transfer',
        'web_client.view_camera',
      ],
      scopes: {},
    },
  });
  expect(granted.canWebClientConnect).toBe(true);
  expect(granted.canWebClientFileTransfer).toBe(true);
  expect(granted.canWebClientViewCamera).toBe(true);
  const adminAccess = createAccess({ currentUser: { is_admin: true } });
  expect(adminAccess.canWebClientConnect).toBe(true);
  expect(adminAccess.canWebClientViewCamera).toBe(true);
  expect(routes.find((route) => route.path === '/web-client')?.access).toBe(
    'canWebClientConnect',
  );
});
