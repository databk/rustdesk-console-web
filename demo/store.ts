import { DEFAULT_GENERAL_SETTINGS } from '../src/utils/generalSettings';
import {
  ago,
  alarms,
  assignments,
  books,
  catalog,
  connections,
  custom,
  deviceGroups,
  devices,
  events,
  files,
  roles,
  shared,
  strategies,
  tags,
  times,
  userGroups,
  users,
} from './fixtures';
import { trend } from './model';

type Fields = Record<string, unknown>;
let actor = users[0];
let serial = 100;
const uid = () => `demo-${++serial}`;
const result = { message: 'OK', succ: true };
const settings = { ...DEFAULT_GENERAL_SETTINGS, watermarkEnabled: false };
export function actors() {
  return users
    .filter((u) => u.status === 1)
    .slice(0, 3)
    .map((u) => ({
      guid: u.guid,
      name: `${u.display_name || u.name} · ${
        u.is_admin
          ? 'Admin'
          : grants(u.guid)
              .map((g) => g.role_name)
              .join(', ')
      }`,
    }));
}
export function selectActor(id: string) {
  actor = users.find((u) => u.guid === id) ?? users[0];
}
function grants(id: string) {
  return (assignments.get(id) ?? []).flatMap((a) => {
    const role = roles.find((r) => r.guid === a.role_guid);
    return role
      ? [
          {
            ...a,
            role_name: role.name,
            permissions: role.permissions,
            guid: `${id}-${role.guid}`,
            ...times,
          },
        ]
      : [];
  });
}
function access(id: string): API.EffectivePermissions {
  const scopes: API.EffectivePermissions['scopes'] = {};
  for (const g of grants(id)) {
    for (const code of g.permissions) {
      const prior = scopes[code];
      const global =
        prior?.scope_type === 'global' ||
        g.scope_type === 'global' ||
        catalog.find((c) => c.code === code)?.scope === 'global';
      scopes[code] = {
        scope_type: global ? 'global' : 'device_group',
        device_group_guids: global
          ? []
          : [
              ...new Set([
                ...(prior?.device_group_guids ?? []),
                ...(g.device_group_guids ?? []),
              ]),
            ],
      };
    }
  }
  return { permissions: Object.keys(scopes), scopes };
}
function log(action: string, target: string) {
  events.unshift({
    guid: uid(),
    actor_user_name: actor.name,
    actor_user_guid: actor.guid,
    action,
    target_type: action.split('.')[0],
    target_guid: target,
    result: 'allowed',
    created_at: ago(),
    client_ip: '192.0.2.10',
    request_id: uid(),
  });
}
log('device.update', devices[0].guid);
function visible() {
  const scope = access(actor.guid).scopes['devices.view'];
  return devices
    .filter(
      (d) =>
        actor.is_admin ||
        scope?.scope_type === 'global' ||
        scope?.device_group_guids.includes(d.deviceGroupGuid ?? ''),
    )
    .map((d) => {
      const owner = users.find((u) => u.guid === d.userGuid)?.name;
      return {
        ...d,
        user: owner,
        user_name: owner,
        device_group_name: deviceGroups.find(
          (g) => g.guid === d.deviceGroupGuid,
        )?.name,
      };
    });
}
export function simulate(id: string) {
  const d = visible().find((row) => row.id === id);
  if (!d?.is_online || d.status !== 1) return false;
  connections.unshift({
    id: ++serial,
    deviceId: id,
    deviceUuid: d.guid,
    ip: d.info?.ip,
    peerName: actor.name,
    action: 'close',
    can_disconnect: false,
    type: 0,
    createdAt: ago(),
    closedAt: ago(),
    establishedAt: ago(),
  });
  log('device.connect', d.guid);
  return true;
}
function page<T extends object>(rows: T[], q: Fields) {
  const field = (r: T, k: string) => {
    const obj = r as Fields;
    if (k === 'search') return obj.name;
    if (k === 'keyword')
      return [
        obj.id,
        obj.user_name,
        obj.device_group_name,
        (obj.info as Fields)?.device_name,
      ].join(' ');
    if (k === 'os_family') return (obj.info as Fields)?.os;
    if (k === 'device_group_guid') return obj.deviceGroupGuid;
    if (k === 'device_username') return (obj.info as Fields)?.username;
    if (k === 'is_admin') return Number(obj.is_admin);
    return obj[k] ?? (obj.info as Fields)?.[k];
  };
  const items = rows.filter((r) =>
    Object.entries(q).every(([key, v]) => {
      if (
        v == null ||
        v === '' ||
        ![
          'search',
          'keyword',
          'os_family',
          'id',
          'device_name',
          'name',
          'note',
          'user_name',
          'os',
          'device_username',
          'alias',
          'email',
          'device_group_name',
          'device_group_guid',
          'user_group_guid',
          'user_group_name',
          'status',
          'is_online',
          'is_admin',
          'deviceId',
          'peerId',
          'action',
          'actor_user_name',
        ].includes(key)
      )
        return true;
      const actual = field(r, key);
      if (key.endsWith('_guid')) return actual === v;
      if (key === 'is_online')
        return actual === ['1', 'true', 'online'].includes(String(v));
      if (key === 'status')
        return (
          String(actual) ===
          String(v === 'enabled' ? 1 : v === 'disabled' ? 0 : v)
        );
      return String(actual ?? '')
        .toLowerCase()
        .includes(String(v).toLowerCase());
    }),
  );
  if (typeof q.sort_by === 'string') {
    const key = q.sort_by;
    items.sort(
      (a, b) =>
        String(field(a, key) ?? '').localeCompare(String(field(b, key) ?? '')) *
        (q.sort_order === 'desc' ? -1 : 1),
    );
  }
  const size = Number(q.pageSize) || 20,
    start = ((Number(q.current) || 1) - 1) * size;
  return { data: items.slice(start, start + size), total: items.length };
}
function roster() {
  return users.map((u) => ({
    ...u,
    user_group_name: userGroups.find((g) => g.guid === u.user_group_guid)?.name,
    role_names: grants(u.guid).map((g) => g.role_name),
  }));
}
const resources: Record<string, Array<{ guid: string }>> = {
  'device-groups': deviceGroups,
  'user-groups': userGroups,
  roles,
  strategies,
  users,
  devices,
};
function change(resource: string, id: string, method: string, body: Fields) {
  const rows = resources[resource];
  if (!rows) return;
  if (!actor.is_admin) {
    const d = visible().find((row) => row.guid === id);
    const scope = access(actor.guid).scopes['devices.edit'];
    if (
      resource !== 'devices' ||
      method !== 'PATCH' ||
      !d ||
      !scope ||
      (scope.scope_type !== 'global' &&
        !scope.device_group_guids.includes(d.deviceGroupGuid ?? ''))
    )
      return;
  }
  const record = rows.find((r) => r.guid === id);
  if (id && !record) return;
  if (resource === 'users' && id === users[0].guid) return;
  if (method === 'DELETE' && record) {
    rows.splice(rows.indexOf(record), 1);
    log(`${resource}.delete`, id);
    return result;
  }
  if (resource === 'devices' && record && method === 'PATCH') {
    const d = record as API.DeviceItem;
    if ('deviceGroupName' in body)
      d.deviceGroupGuid = deviceGroups.find(
        (g) => g.name === body.deviceGroupName,
      )?.guid;
    if ('strategyName' in body)
      d.strategy_name = String(body.strategyName ?? '');
    if ('userName' in body)
      d.userGuid = users.find((u) => u.name === body.userName)?.guid;
  }
  const fields = Object.fromEntries(
    Object.entries(body).filter(([k]) =>
      [
        'name',
        'display_name',
        'email',
        'user_group_guid',
        'note',
        'permissions',
        'status',
        'protected_account',
        'config_options',
      ].includes(k),
    ),
  );
  if (record && ['PATCH', 'PUT'].includes(method)) {
    Object.assign(record, fields, { updated_at: ago() });
    log(`${resource}.update`, id);
    return { ...record, ...result };
  }
  if (!id && method === 'POST' && fields.name && resource !== 'devices') {
    const item = {
      guid: uid(),
      ...times,
      ...(resource === 'users' ? { status: 1, is_admin: false } : {}),
      ...fields,
    };
    rows.push(item);
    log(`${resource}.create`, item.guid);
    return { ...item, ...result };
  }
  return undefined;
}
export function handle(
  path: string,
  method: string,
  q: Fields,
  body: Fields = {},
): unknown {
  const [, api, key, id = '', sub = ''] = path.split('/');
  if (api !== 'api') return;
  const get = method === 'GET';
  const list = visible();
  const online = list.filter((d) => d.is_online).length;
  switch (path) {
    case '/api/currentUser':
      return actor;
    case '/api/permissions/me':
      return access(actor.guid);
    case '/api/permissions':
      return { data: catalog };
    case '/api/settings/frontend':
      return { ...settings, setupRequired: false, webauthnEnabled: false };

    case '/api/system-update/capabilities':
      return {
        protocolVersion: 1,
        installationId: null,
        supported: false,
        ready: false,
        deployment: null,
        database: null,
        current: null,
        blockers: [{ code: 'HELPER_NOT_INSTALLED', message: 'Demo' }],
        activeJobId: null,
      };
    case '/api/system-update/jobs/current':
      return { installationId: null, job: null };
    case '/api/settings/web-client/probe': {
      const endpoint = {
        status: 'unconfigured',
        code: 'unconfigured',
        url: '',
        latencyMs: null,
      };
      return {
        checkedAt: ago(),
        origin: {
          status: 'unconfigured',
          effectiveOrigins: [],
          inherited: false,
          siteFrontendOrigin: '',
        },
        publicKey: { status: 'unconfigured' },
        idServer: endpoint,
        relayServer: endpoint,
        gatewayProbe: null,
      };
    }
    case '/api/web-client/sessions': {
      const target = list.find((d) => d.id === body.targetId);
      const scope = access(actor.guid).scopes['web_client.connect'];
      if (
        !actor.is_admin &&
        scope?.scope_type !== 'global' &&
        !scope?.device_group_guids.includes(target?.deviceGroupGuid ?? '')
      )
        return;

      if (
        method !== 'POST' ||
        body.mode === 'camera' ||
        !simulate(String(body.targetId))
      )
        return;
      return {
        sessionGuid: uid(),
        kind: 'desktop',
        tickets: { rendezvous: 'demo', relay: 'demo' },
        gatewayPath: '/api/web-client/socket',
        expiresAt: new Date(Date.now() + 60000).toISOString(),
      };
    }
    case '/api/update-check':
      return {
        backend: { has_update: false },
        frontend: { has_update: false },
      };
    case '/api/dashboard':
      return {
        users: { total: users.length, admin: 1, normal: users.length - 1 },
        devices: { total: list.length, online, offline: list.length - online },
        connections: {
          today: connections.length,
          successCount: connections.length,
          failureCount: 0,
        },
        files: {
          transferredToday: files.length,
          uploadToday: files.length,
          downloadToday: 0,
        },
        counts: {
          addressBooks: 1 + shared.length + custom.length,
          groups: deviceGroups.length,
          roles: roles.length,
          strategies: strategies.length,
        },
        systemStatus: { cpu: 21, memory: 46, disk: 32, uptime: 422820 },
      } satisfies API.DashboardData;
    case '/api/dashboard/trends':
      return trend(String(q.range || '7d'), connections.length);
    case '/api/devices/tombstones':
      return { data: [] };
    case '/api/peers':
    case '/api/web-client/devices':
    case '/api/devices':
      return page(list, q);
    case '/api/device-group/accessible':
    case '/api/web-client/device-groups':
    case '/api/device-groups/strategy-targets':
    case '/api/device-groups':
      if (get) return page(deviceGroups, q);
      break;
    case '/api/user-groups':
      if (get)
        return page(
          userGroups.map((g) => ({
            ...g,
            user_count: users.filter((u) => u.user_group_guid === g.guid)
              .length,
          })),
          q,
        );
      break;
    case '/api/admin/users':
      return page(roster(), q);
    case '/api/roles':
      if (get)
        return page(
          roles.map((r) => ({
            ...r,
            member_count: users.filter((u) =>
              grants(u.guid).some((g) => g.role_guid === r.guid),
            ).length,
          })),
          q,
        );
      break;
    case '/api/strategies/candidates':
    case '/api/strategies':
      if (get) return page(strategies, q);
      break;
    case '/api/strategies/target-candidates':
      return page<object>(
        q.target_type === 'user'
          ? roster()
          : list.map((d) => ({ ...d, uuid: d.guid })),
        q,
      );
    case '/api/audits/conn':
      return page(connections, q);
    case '/api/audits/file':
      return page(files, q);
    case '/api/audits/alarm':
      return page(alarms, q);
    case '/api/audits/console':
      return page(events, q);
    case '/api/audits/conn/active':
      return { data: [], total: 0 };
    case '/api/ab/settings':
      return { max_peer_one_ab: 500 };
    case '/api/ab/personal':
      return { guid: 'personal' };
    case '/api/ab/custom/profiles':
      return page(custom, q);
    case '/api/ab/shared/profiles':
    case '/api/ab/shared/list':
      return page(shared, q);
    case '/api/ab/rules':
      return page([], q);
    case '/api/ab/peers':
      return page(
        (books.get(String(q.ab || 'personal')) ?? []).filter(
          (row) =>
            !Array.isArray(q.tags) ||
            q.tags.every((t) => row.tags?.includes(t)),
        ),
        q,
      );
    case '/api/ab/shared/update/profile':
    case '/api/ab/custom/update/profile': {
      const rows = id === 'shared' ? shared : custom;
      const item = rows.find((r) => r.guid === body.guid);
      if (!item) return;
      if (typeof body.name === 'string') item.name = body.name;
      if (typeof body.note === 'string') item.note = body.note;
      return result;
    }
    case '/api/ab/shared':
    case '/api/ab/custom': {
      const rows = id === 'shared' ? shared : custom;
      if (method !== 'DELETE' || !Array.isArray(body.guids)) return;
      for (const guid of body.guids) {
        const i = rows.findIndex((r) => r.guid === guid);
        if (i >= 0) {
          rows.splice(i, 1);
          books.delete(guid);
          tags.delete(guid);
        }
      }
      return result;
    }
    case '/api/ab/custom/add':
    case '/api/ab/shared/add': {
      const guid = uid();
      const rows = id === 'custom' ? custom : shared;
      rows.push({
        guid,
        name: String(body.name),
        note: String(body.note ?? ''),
      });
      books.set(guid, []);
      tags.set(guid, []);
      return { guid, ...result };
    }
    case '/api/sessions':
    case '/api/passkey/list':
    case '/api/custom-client/logos':
    case '/api/custom-client/builds':
      return get ? [] : undefined;
    case '/api/custom-client/settings':
      return get
        ? {
            githubToken: '',
            generatorRepo: '',
            generatorRef: '',
            signingPublicKey: '',
          }
        : undefined;
    case '/api/servers':
      return {
        data: [
          {
            id: 'local',
            name: 'Console',
            local: true,
            reachable: true,
            services: ['hbbs', 'hbbr'].map((service) => ({
              service,
              state: 'running',
              running: true,
              available: true,
              restart_count: 0,
              runtime: {
                uptime_seconds: 422820,
                version: 'demo',
                sessions_count: 0,
              },
            })),
          },
        ],
      };
    case '/api/web-client/config':
      return { enabled: true, serverPublicKey: '', webrtcEnabled: false };
    case '/api/oidc-providers':
      return get ? page([], q) : undefined;
    case '/api/settings/general':
      if (get) return settings;
      break;
    case '/api/settings/server-management':
      return get
        ? {
            configured: true,
            url: 'https://example.invalid',
            nodeId: 'local',
            nodeName: 'Console',
            token: '',
          }
        : undefined;
    case '/api/settings/ldap':
    case '/api/settings/smtp':
    case '/api/settings/web-client':
      return get ? { enabled: false } : undefined;
    case '/api/users/batch/status':
    case '/api/devices/status': {
      const ids = (body.guids ?? body.user_guids) as string[];
      if (!actor.is_admin || !Array.isArray(ids)) return;
      for (const d of devices)
        if (key === 'devices' && ids.includes(d.guid))
          d.status = body.status === 'enabled' ? 1 : 0;
      for (const u of users)
        if (key === 'users' && ids.includes(u.guid) && !u.is_admin)
          u.status = Number(body.status) as API.UserStatus;
      const batch = {
        succeeded: ids,
        total: ids.length,
        succeededCount: ids.length,
        failedCount: 0,
        failed: [],
      };
      log(`${key}.status`, ids.join(', '));
      return key === 'devices' ? { success: true, data: batch } : batch;
    }
  }
  if (key === 'web-client' && id === 'sessions') {
    if (method === 'DELETE') return { ended: true };
    if (path.endsWith('/status')) return { active: true, transport: 'relay' };
    if (path.endsWith('/events')) return { accepted: true };
  }
  if (key === 'servers' && get) {
    if (path.endsWith('/network/tcp')) return { available: false };
    if (sub === 'sessions') return { data: [] };
    if (sub === 'bans')
      return {
        device_ids: [],
        ips: [],
        synchronization: {
          hbbs: { state: 'applied' },
          hbbr: { state: 'applied' },
        },
      };
    if (path.endsWith('/logs')) return { text: 'Demo · local' };
    if (path.endsWith('/config'))
      return {
        values: {},
        schema: [],
        available: true,
        pending_restart: false,
      };
  }
  if (key === 'ab') {
    if (id === 'tags') return tags.get(sub) ?? [];
    if (id === 'shared' && path.endsWith('/access'))
      return shared.find((r) => r.guid === sub);
    if (id === 'shared' && path.endsWith('/share-candidates'))
      return { users, groups: userGroups };
    if (id === 'peer' || id === 'tag') {
      const guid = path.split('/').pop() ?? '';
      const peers = books.get(guid),
        labels = tags.get(guid);
      if (!peers || !labels) return;
      if (id === 'peer') {
        if (Array.isArray(body))
          books.set(
            guid,
            peers.filter((p) => !body.includes(p.id)),
          );
        else {
          const fields = Object.fromEntries(
            Object.entries(body).filter(([k]) =>
              ['id', 'alias', 'note', 'hostname', 'platform', 'tags'].includes(
                k,
              ),
            ),
          );
          const existing = peers.find((p) => p.id === body.id);
          if (existing) Object.assign(existing, fields);
          else peers.unshift({ ...fields, id: String(body.id) });
        }
      } else if (Array.isArray(body)) {
        tags.set(
          guid,
          labels.filter((t) => !body.includes(t.name)),
        );
        for (const p of peers)
          p.tags = p.tags?.filter((t) => !body.includes(t));
      } else if (sub === 'rename') {
        const tag = labels.find((t) => t.name === body.old);
        if (tag) tag.name = String(body.new);
        for (const p of peers)
          p.tags = p.tags?.map((t) => (t === body.old ? String(body.new) : t));
      } else {
        const tag = labels.find((t) => t.name === body.name);
        if (tag) tag.color = Number(body.color);
        else
          labels.push({ name: String(body.name), color: Number(body.color) });
      }
      log('address_book.update', guid);
      return result;
    }
  }
  if (key === 'users' && sub === 'roles') {
    if (path.endsWith('/eligibility'))
      return {
        data: roles.map((r) => ({
          ...r,
          protected_account: false,
          assigned: grants(id).some((g) => g.role_guid === r.guid),
          can_assign: true,
          can_remove: true,
          allowed_scope_types: ['global', 'device_group'],
          assignable_device_groups: deviceGroups,
        })),
      };
    if (method === 'PUT' && actor.is_admin && Array.isArray(body.assignments)) {
      assignments.set(id, body.assignments);
      log('roles.assign', id);
    }
    return { data: grants(id), effective_scope: access(id).scopes };
  }
  if (key === 'user-groups' && sub === 'users') {
    if (get)
      return page(
        roster().filter((u) => u.user_group_guid === id),
        q,
      );
    const ids = body.user_guids;
    if (!actor.is_admin || !Array.isArray(ids)) return;
    for (const u of users) if (ids.includes(u.guid)) u.user_group_guid = id;
    return { moved_user_count: ids.length, ...result };
  }
  if (key === 'device-groups' && actor.is_admin && Array.isArray(body)) {
    for (const d of devices)
      if (body.includes(d.id) || body.includes(d.guid))
        d.deviceGroupGuid = method === 'DELETE' ? null : id;
    return result;
  }
  if (key === 'roles' && sub === 'protection-impact')
    return { guid: id, protected_account: false, affected_member_count: 0 };
  if (key === 'strategies' && sub === 'assignments') return page([], q);
  if (sub || !Object.hasOwn(resources, key)) return;
  if (get) return resources[key].find((r) => r.guid === id);
  return change(key, id, method, body);
}
