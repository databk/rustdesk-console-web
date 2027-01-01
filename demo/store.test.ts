import { afterEach, expect, it } from '@jest/globals';
import { handle, selectActor } from './store';

const read = (path: string, query: Record<string, unknown> = {}) =>
  handle(`/api/${path}`, 'GET', query);
afterEach(() => selectActor('u1'));

it('filters and pages real device responses, persisting demo edits and recording them', () => {
  expect(read('devices', { keyword: 'DEV-PC-01' })).toMatchObject({ total: 1 });
  expect(read('devices', { current: 2, pageSize: 20 })).toMatchObject({
    total: 36,
    data: expect.any(Array),
  });
  handle('/api/devices/d0', 'PATCH', {}, { note: 'test' });
  expect(read('devices', { id: '731100100' })).toMatchObject({
    data: [{ note: 'test' }],
  });
  expect(read('audits/console')).toMatchObject({
    data: expect.arrayContaining([
      expect.objectContaining({ target_guid: 'd0', action: 'devices.update' }),
    ]),
  });
});
it('scopes a viewer to one group and never grants a browser session', () => {
  selectActor('u2');
  expect(read('devices')).toMatchObject({ total: 9 });
  expect(read('devices', { id: '731100100' })).toMatchObject({ total: 0 });
  expect(
    handle('/api/web-client/sessions', 'POST', {}, { targetId: '731100417' }),
  ).toBeUndefined();
});
it('simulates a desktop only for an online sample device and records it', () => {
  const start = (targetId: string) =>
    handle('/api/web-client/sessions', 'POST', {}, { targetId });
  expect(start('unknown')).toBeUndefined();
  expect(start('731102002')).toBeUndefined();
  expect(start('731100100')).toMatchObject({ kind: 'desktop' });
  expect(read('audits/conn', { deviceId: '731100100' })).toMatchObject({
    total: 2,
  });
});
it('leaves unsupported actions unavailable and discards password input', () => {
  expect(handle('/api/system-update/jobs', 'POST', {}, {})).toBeUndefined();
  expect(handle('/api/settings/smtp', 'PUT', {}, {})).toBeUndefined();
  handle('/api/users', 'POST', {}, { name: 'sample', password: 'never-store' });
  expect(JSON.stringify(read('admin/users', { name: 'sample' }))).not.toContain(
    'never-store',
  );
});
