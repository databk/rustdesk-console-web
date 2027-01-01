import { groups, initialDevices, initialMembers, initialRoles } from './model';
export const ago = (minutes = 0) =>
  new Date(Date.now() - minutes * 60000).toISOString();
export const times = { created_at: ago(43200), updated_at: ago(55) };
export const deviceGroups: API.DeviceGroupItem[] = groups.map((name, i) => ({
  name,
  guid: `dg${i}`,
  ...times,
}));
export const userGroups: API.UserGroupItem[] = groups.map((name, i) => ({
  name,
  guid: `ug${i}`,
  ...times,
}));
export const users: API.UserItem[] = initialMembers.map((m) => ({
  guid: `u${m.id}`,
  name: m.name.split(' ')[0].toLowerCase(),
  display_name: m.name,
  email: `${m.name.split(' ')[0].toLowerCase()}@example.com`,
  is_admin: m.role === 0,
  status: 1,
  user_group_guid: `ug${m.group}`,
  ...times,
}));
export const devices: API.DeviceItem[] = initialDevices.map((d, i) => ({
  id: String(d.id),
  guid: `d${i}`,
  userGuid: users[i % users.length].guid,
  deviceGroupGuid: `dg${d.group}`,
  status: 1,
  is_online: d.online,
  last_online: ago(d.online ? 0 : 135 + i),
  info: {
    device_name: d.name,
    username: users[i % users.length].name,
    os: d.os,
    version: '1.4.2',
    cpu: 'Intel Core i7',
    memory: '16 GB',
    ip: `192.0.2.${i + 1}`,
  },
  ...times,
}));
export const catalog: API.PermissionItem[] = [
  'devices.view',
  'devices.edit',
  'devices.delete',
  'devices.disconnect',
  'web_client.connect',
  'web_client.file_transfer',
  'dashboard.view',
  'address_books.view',
  'address_books.edit',
  'users.view',
  'roles.view',
  'audit.view',
  'user_groups.view',
  'strategies.view',
  'servers.view',
].map((code) => {
  const [resource, action] = code.split('.');
  return {
    code,
    resource,
    action,
    name: code,
    description: code,
    scope:
      resource === 'devices' || resource === 'web_client'
        ? 'device_group'
        : 'global',
    assignable: true,
    system_only: false,
  };
});
export const roles: API.RoleItem[] = initialRoles.slice(1).map((role, i) => ({
  guid: `r${i + 1}`,
  name: role.name,
  note: '',
  permissions: [
    'devices.view',
    'address_books.view',
    ...(role.connect ? ['web_client.connect', 'devices.edit'] : []),
  ],
  ...times,
}));
export const assignments = new Map<string, API.UserRoleAssignmentParams[]>(
  initialMembers.slice(1).map((m) => [
    `u${m.id}`,
    [
      {
        role_guid: `r${m.role}`,
        scope_type: 'device_group',
        device_group_guids: [`dg${m.group}`],
      },
    ],
  ]),
);
export const strategies: API.StrategyItem[] = [
  'Standard',
  'Remote support',
  'View only',
].map((name, i) => ({ name, guid: `s${i}`, config_options: {}, ...times }));
export const events: API.ConsoleAuditItem[] = [];
export const connections: API.ConnectionAuditItem[] = devices
  .slice(0, 20)
  .map((d, i) => ({
    id: i + 1,
    deviceId: d.id,
    deviceUuid: d.guid,
    peerId: devices[34 - i].id,
    peerName: users[i % users.length].name,
    ip: d.info?.ip,
    createdAt: ago(60 + i * 32),
    establishedAt: ago(60 + i * 32),
    closedAt: ago(46 + i * 32),
    type: 0,
    action: 'close',
    can_disconnect: false,
    connId: String(i + 1),
  }));
export const files: API.FileAuditItem[] = connections
  .slice(0, 9)
  .map((c, i) => ({
    ...c,
    peerId: c.peerId ?? undefined,
    type: 0,
    isFile: true,
    path: `Reports/report-${i}.pdf`,
    files: [[`report-${i}.pdf`, 102400]],
    fileCount: 1,
    clientName: c.peerName ?? undefined,
    clientIp: c.ip,
  }));
export const alarms: API.AlarmAuditItem[] = [
  {
    id: 1,
    deviceId: devices[5].id,
    typ: 0,
    infoIp: '192.0.2.8',
    createdAt: ago(80),
  },
];
export const shared: API.SharedAddressBook[] = [
  { name: groups[1], guid: 'team', owner: 'alex', is_owner: true, rule: 3 },
];
export const custom: API.AddressBookProfile[] = [];
export const books = new Map<string, API.PeerItem[]>();
export const tags = new Map<string, API.TagItem[]>();
for (const [guid, rows] of [
  ['personal', devices.slice(0, 10)],
  ['team', devices.slice(10, 15)],
] as const) {
  books.set(
    guid,
    rows.map((d) => ({
      id: d.id,
      alias: d.info?.device_name,
      hostname: d.info?.device_name,
      username: d.info?.username,
      platform: d.info?.os?.split(' ')[0],
      tags: [
        groups[deviceGroups.findIndex((g) => g.guid === d.deviceGroupGuid)],
      ],
    })),
  );
  tags.set(
    guid,
    groups.map((name) => ({ name })),
  );
}
