import {
  AppstoreOutlined,
  BulbOutlined,
  DesktopOutlined,
  GlobalOutlined,
  HistoryOutlined,
  LockOutlined,
  ReloadOutlined,
  SafetyOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  ConfigProvider,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  theme,
} from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import logo from '../public/logo.svg';
import DashboardContent from '../src/pages/dashboard/DashboardContent';
import { chinese, text as t } from './intl';
import {
  type Device,
  groups,
  initialDevices,
  initialMembers,
  initialRoles,
  type Member,
  trend,
} from './model';
import './style.css';

const pages = [
  t('仪表盘', 'Dashboard'),
  t('设备管理', 'Devices'),
  t('用户管理', 'Users'),
  t('角色管理', 'Roles'),
  t('操作记录', 'Activity'),
];
const icons = [
  AppstoreOutlined,
  DesktopOutlined,
  TeamOutlined,
  SafetyOutlined,
  HistoryOutlined,
];
const groupOptions = groups.map((label, value) => ({ label, value }));
const label = t('名称', 'Name');
const groupName = t('所属组', 'Group');
const action = t('操作', 'Actions');
const edit = t('编辑', 'Edit');
const remove = t('删除', 'Delete');
const cancel = t('取消', 'Cancel');
const simulation = t('模拟会话', 'Simulated session');
document.documentElement.lang = chinese ? 'zh-CN' : 'en';

function Demo() {
  const [page, setPage] = useState(0);
  const [dark, setDark] = useState(
    matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const [members, setMembers] = useState(initialMembers);
  const [devices, setDevices] = useState(initialDevices);
  const [roles, setRoles] = useState(initialRoles);
  const [actor, setActor] = useState(1);
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<number>();
  const [draft, setDraft] = useState<Member | Device>();
  const [session, setSession] = useState<Device>();
  const [log, setLog] = useState<
    { id: number; time: string; name: string; event: string }[]
  >([]);
  const [connections, setConnections] = useState(84);
  const user = members.find((u) => u.id === actor) ?? members[0];
  const admin = user.role === 0;
  const role = roles[user.role];
  const visible = devices.filter((d) => role.all || d.group === user.group);
  const online = visible.filter((d) => d.online).length;
  const trends = useMemo(() => trend(range, connections), [range, connections]);
  const data: API.DashboardData = {
    users: { total: members.length, admin: 1, normal: members.length - 1 },
    devices: {
      total: devices.length,
      online,
      offline: devices.length - online,
    },
    connections: {
      today: connections,
      successCount: connections - 2,
      failureCount: 2,
    },
    files: { transferredToday: 23, uploadToday: 10, downloadToday: 13 },
    counts: {
      addressBooks: 4,
      groups: groups.length,
      roles: roles.length,
      strategies: 3,
    },
    systemStatus: { cpu: 21, memory: 46, disk: 32, uptime: 422820 },
  };
  const options = roles.map(({ name }, value) => ({ value, label: name }));
  const filtered = (item: Member | Device) =>
    (group === undefined || item.group === group) &&
    `${item.name} ${item.id}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  function record(event: string) {
    setLog((list) =>
      [
        {
          id: (list[0]?.id ?? 0) + 1,
          time: new Date().toLocaleTimeString(),
          name: user.name,
          event,
        },
        ...list,
      ].slice(0, 100),
    );
  }
  function go(next: number) {
    setPage(next);
    setQuery('');
    setGroup(undefined);
    setDraft(undefined);
    setSession(undefined);
  }
  function reset() {
    setMembers(initialMembers);
    setDevices(initialDevices);
    setRoles(initialRoles);
    setLog([]);
    setConnections(84);
    setRange('7d');
    setActor(1);
    go(0);
  }
  function save() {
    if (!admin || !draft?.name.trim()) return;
    const item = { ...draft, name: draft.name.trim() };
    if ('os' in item)
      setDevices((list) =>
        list.some((d) => d.id === item.id)
          ? list.map((d) => (d.id === item.id ? item : d))
          : [item, ...list],
      );
    else
      setMembers((list) =>
        list.some((m) => m.id === item.id)
          ? list.map((m) => (m.id === item.id ? item : m))
          : [item, ...list],
      );
    record(`${t('保存', 'Saved')} · ${item.name}`);
    setDraft(undefined);
    setGroup(undefined);
    setQuery('');
  }
  function add() {
    setDraft(
      page === 1
        ? {
            id: Math.max(800000000, ...devices.map((d) => d.id)) + 1,
            name: '',
            group: group ?? 0,
            online: true,
            os: 'Windows 11',
          }
        : {
            id: Math.max(...members.map((m) => m.id)) + 1,
            name: '',
            group: group ?? 0,
            role: 2,
          },
    );
  }
  function controls(item: Member | Device) {
    if (!admin || (!('os' in item) && item.role === 0)) return null;
    return (
      <>
        <Button size="small" type="link" onClick={() => setDraft(item)}>
          {edit}
        </Button>
        <Popconfirm
          title={`${remove} ${item.name}?`}
          onConfirm={() => {
            if ('os' in item)
              setDevices((list) => list.filter((d) => d.id !== item.id));
            else setMembers((list) => list.filter((m) => m.id !== item.id));
            record(`${remove} · ${item.name}`);
          }}
        >
          <Button size="small" type="link" danger>
            {remove}
          </Button>
        </Popconfirm>
      </>
    );
  }
  return (
    <ConfigProvider
      locale={chinese ? zhCN : enUS}
      theme={{
        algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: { colorPrimary: '#1677ff', borderRadius: 9 },
      }}
    >
      <div className={dark ? 'demo dark' : 'demo'}>
        <div className="notice">
          <b>{t('演示环境', 'Demo')}</b>
          {t('数据仅供体验，刷新即可还原。', 'Sample data resets on reload.')}
        </div>
        <header>
          <strong>
            <img src={logo} alt="" width="26" height="26" />
            RustDesk Console
          </strong>
          <Space wrap>
            <Select
              aria-label={t('体验身份', 'Preview as')}
              value={user.id}
              onChange={(id) => {
                setActor(id);
                go(id === 1 ? 0 : 1);
              }}
              options={members.map((m) => ({
                value: m.id,
                label: `${m.name} · ${roles[m.role].name}`,
              }))}
            />
            <Button icon={<ReloadOutlined />} onClick={reset}>
              {t('重置', 'Reset')}
            </Button>
            <Button
              aria-label={t('切换主题', 'Toggle theme')}
              icon={<BulbOutlined />}
              onClick={() => setDark(!dark)}
            />
            <Button
              icon={<GlobalOutlined />}
              href={chinese ? '?lang=en' : '?lang=zh'}
            >
              {chinese ? 'EN' : '中文'}
            </Button>
          </Space>
        </header>
        <div className="work">
          <nav>
            {pages.map((p, i) => {
              if (!admin && i !== 1) return null;
              const Icon = icons[i];
              return (
                <button
                  type="button"
                  key={p}
                  aria-current={page === i ? 'page' : undefined}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {p}
                </button>
              );
            })}
          </nav>
          <main>
            <h1>{pages[page]}</h1>
            {page === 0 && (
              <DashboardContent
                data={data}
                trendRange={range}
                trends={trends}
                onTrendRangeChange={setRange}
              />
            )}
            {(page === 1 || page === 2) && (
              <Card>
                {!admin && (
                  <p>
                    <LockOutlined /> {role.name} ·{' '}
                    {role.all ? t('所有组', 'All groups') : groups[user.group]}{' '}
                    ·{' '}
                    {role.connect
                      ? t('允许模拟连接', 'Simulation enabled')
                      : t('仅查看', 'View only')}
                  </p>
                )}
                <div className="tools">
                  <Input
                    allowClear
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('搜索名称或 ID', 'Search by name or ID')}
                  />
                  <Select
                    allowClear
                    placeholder={groupName}
                    options={groupOptions}
                    value={group}
                    onChange={setGroup}
                  />
                  {admin && (
                    <Button type="primary" onClick={add}>
                      {page === 1
                        ? t('添加设备', 'Add device')
                        : t('添加用户', 'Add user')}
                    </Button>
                  )}
                </div>
                {page === 1 ? (
                  <Table<Device>
                    scroll={{ x: 740 }}
                    rowKey="id"
                    pagination={{ pageSize: 8, showSizeChanger: false }}
                    dataSource={visible.filter(filtered)}
                    columns={[
                      { title: label, dataIndex: 'name' },
                      { title: 'ID', dataIndex: 'id' },
                      { title: t('系统', 'OS'), dataIndex: 'os' },
                      { title: groupName, render: (_, d) => groups[d.group] },
                      {
                        title: t('状态', 'Status'),
                        render: (_, d) => (
                          <Tag color={d.online ? 'green' : 'default'}>
                            {d.online
                              ? t('在线', 'Online')
                              : t('离线', 'Offline')}
                          </Tag>
                        ),
                      },
                      {
                        title: action,
                        render: (_, d) => (
                          <Space size={0}>
                            <Button
                              type="link"
                              size="small"
                              disabled={!role.connect || !d.online}
                              onClick={() => {
                                setSession(d);
                                setConnections((n) => n + 1);
                                record(`${simulation} · ${d.name}`);
                              }}
                            >
                              {t('模拟连接', 'Simulate')}
                            </Button>
                            {controls(d)}
                          </Space>
                        ),
                      },
                    ]}
                  />
                ) : (
                  <Table<Member>
                    scroll={{ x: 610 }}
                    rowKey="id"
                    dataSource={members.filter(filtered)}
                    columns={[
                      { title: label, dataIndex: 'name' },
                      { title: groupName, render: (_, u) => groups[u.group] },
                      {
                        title: t('角色', 'Role'),
                        render: (_, u) => roles[u.role].name,
                      },
                      { title: action, render: (_, u) => controls(u) },
                    ]}
                  />
                )}
              </Card>
            )}
            {page === 3 && (
              <Card>
                <p>
                  {t(
                    '更改权限后，在顶部切换成员，查看可见设备和模拟连接权限。演示将成员组映射到同名设备组。',
                    'Change a role, then switch users in the header to test device access. This example maps team names to device groups.',
                  )}
                </p>
                <Table
                  dataSource={roles}
                  rowKey="name"
                  pagination={false}
                  columns={[
                    { title: label, dataIndex: 'name' },
                    ...(['all', 'connect'] as const).map((key) => ({
                      title:
                        key === 'all'
                          ? t('跨组查看', 'View all groups')
                          : t('模拟连接', 'Simulate'),
                      render: (_: unknown, r: typeof role, i: number) => (
                        <Switch
                          disabled={i === 0}
                          checked={r[key]}
                          aria-label={r.name + key}
                          onChange={(v) => {
                            setRoles((list) =>
                              list.map((x, j) =>
                                i === j ? { ...x, [key]: v } : x,
                              ),
                            );
                            record(`${r.name} · ${key} ${v ? 'ON' : 'OFF'}`);
                          }}
                        />
                      ),
                    })),
                  ]}
                />
              </Card>
            )}
            {page === 4 && (
              <Card>
                {log.length ? (
                  <Table
                    rowKey="id"
                    dataSource={log}
                    columns={[
                      { title: t('时间', 'Time'), dataIndex: 'time' },
                      { title: label, dataIndex: 'name' },
                      { title: action, dataIndex: 'event' },
                    ]}
                  />
                ) : (
                  <Empty
                    description={t(
                      '添加一台设备或发起模拟连接后，在此查看记录。',
                      'Add a device or simulate a session to see events here.',
                    )}
                  />
                )}
              </Card>
            )}
          </main>
        </div>
        <Modal
          destroyOnHidden
          title={
            draft && 'os' in draft ? t('设备', 'Device') : t('用户', 'User')
          }
          open={!!draft}
          onCancel={() => setDraft(undefined)}
          onOk={save}
          okText={t('保存', 'Save')}
          cancelText={cancel}
          okButtonProps={{ disabled: !draft?.name.trim() }}
        >
          {draft && (
            <div className="editor">
              <label htmlFor="field1">
                {label}
                <Input
                  id="field1"
                  maxLength={54}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </label>
              <label htmlFor="field2">
                {groupName}
                <Select
                  id="field2"
                  value={draft.group}
                  options={groupOptions}
                  onChange={(group) => setDraft({ ...draft, group })}
                />
              </label>
              {'os' in draft ? (
                <label htmlFor="field3">
                  {t('在线', 'Online')}{' '}
                  <Switch
                    id="field3"
                    checked={draft.online}
                    onChange={(online) => setDraft({ ...draft, online })}
                  />
                </label>
              ) : (
                <label htmlFor="field4">
                  {t('角色', 'Role')}
                  <Select
                    id="field4"
                    options={options.slice(1)}
                    value={draft.role}
                    onChange={(role) => setDraft({ ...draft, role })}
                  />
                </label>
              )}
            </div>
          )}
        </Modal>
        <Modal
          destroyOnHidden
          title={`${simulation} · ${session?.name ?? ''}`}
          open={!!session}
          width={760}
          onCancel={() => setSession(undefined)}
          footer={
            <Button onClick={() => setSession(undefined)}>
              {t('断开模拟连接', 'End simulation')}
            </Button>
          }
        >
          <div className="screen">
            <DesktopOutlined />
            <b>{session?.name}</b>
            <span>{session?.os}</span>
            <span>
              {t(
                '本地预览，没有连接实际设备',
                'Local preview. No device is connected.',
              )}
            </span>
          </div>
        </Modal>
      </div>
    </ConfigProvider>
  );
}
const root = document.getElementById('demo');
if (root) createRoot(root).render(<Demo />);
