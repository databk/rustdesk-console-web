import { PageContainer } from '@ant-design/pro-components';
import { useAccess, useIntl } from '@umijs/max';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  Popconfirm,
  Row,
  Select,
  Space,
  Spin,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  controlServer,
  disconnectRelaySession,
  getRelaySessions,
  getServerBans,
  getServerConfig,
  getServerLogs,
  getServerNodes,
  type RelaySession,
  type ServerBans,
  type ServerConfig,
  type ServerNode,
  type ServerService,
  saveServerBans,
  saveServerConfig,
} from '@/services/rustdesk-console/server';
import NetworkSettings from './network';
import ExportConfigModal from './ExportConfigModal';
import { useUnsavedChanges } from './useUnsavedChanges';

interface Instance {
  key: string;
  nodeId: string;
  service: ServerService;
  label: string;
}

type ManagedSession = RelaySession & { relay_id: string };
const ALL_RELAYS = '__all_relays__';
const primaryOf = (nodes: ServerNode[]) =>
  nodes.find((node) => node.services.some((item) => item.service === 'hbbs')) ??
  nodes.find((node) => !node.relay && node.services.length === 0);
const instancesOf = (nodes: ServerNode[]): Instance[] =>
  nodes.flatMap((node) =>
    node.services.map((item) => ({
      key: JSON.stringify([node.id, item.service]),
      nodeId: node.id,
      service: item.service,
      label: `${item.service} · ${node.name}`,
    })),
  );
const editableConfig = (config: ServerConfig) =>
  Object.fromEntries(
    config.schema.map((field) => [
      field.name,
      field.secret
        ? ''
        : (config.pending_restart_detail?.[field.name]?.pending ??
          config.values[field.name] ??
          ''),
    ]),
  );

const Servers: React.FC = () => {
  const intl = useIntl();
  const t = (id: string, values?: Record<string, string>) =>
    intl.formatMessage({ id }, values);
  const networkText = (key: string) =>
    intl.formatMessage({ id: `pages.servers.network.${key}` });
  const access = useAccess();
  const { message, modal } = App.useApp();
  const [nodes, setNodes] = useState<ServerNode[]>([]);
  const [target, setTarget] = useState<Instance | null>(null);
  const [relayFilter, setRelayFilter] = useState<string | null>(null);
  const [tab, setTab] = useState('overview');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sessions, setSessions] = useState<ManagedSession[]>([]);
  const [sessionFailures, setSessionFailures] = useState<string[]>([]);
  const [logs, setLogs] = useState('');
  const [config, setConfig] = useState<ServerConfig>();
  const [configDirty, setConfigDirty] = useState(false);
  const [bans, setBans] = useState<ServerBans>();
  const [bansOwner, setBansOwner] = useState<{ id: string; name: string }>();
  const [bansDirty, setBansDirty] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [configForm] = Form.useForm<{ values: Record<string, string> }>();
  const [bansForm] = Form.useForm<{ deviceIds: string; ips: string }>();
  const nodesRef = useRef(nodes);
  const targetRef = useRef(target);
  const configDirtyRef = useRef(false);
  const bansDirtyRef = useRef(false);
  const editVersion = useRef(0);
  const mutationVersion = useRef(0);
  const busyRef = useRef(false);
  const mounted = useRef(true);
  nodesRef.current = nodes;
  targetRef.current = target;
  const primary = primaryOf(nodes);
  const hbbsPublicKey = primary?.services.find(
    (item) => item.service === 'hbbs',
  )?.runtime?.public_key;
  const bansTargetChanged = !!bansOwner && bansOwner.id !== primary?.id;
  const instances = instancesOf(nodes);
  const selected = nodes.find((item) => item.id === target?.nodeId);
  const selectedService = selected?.services.find(
    (item) => item.service === target?.service,
  );
  const targetExists = !!selectedService;
  const targetReady = !!selected?.reachable && !!selectedService?.available;
  const relays = nodes.filter((node) =>
    node.services.some((item) => item.service === 'hbbr'),
  );
  const filterMissing =
    relayFilter !== null && !relays.some((node) => node.id === relayFilter);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const discardDrafts = useCallback(() => {
    editVersion.current += 1;
    if (configDirtyRef.current) {
      setConfig(undefined);
      configForm.resetFields();
    }
    if (bansDirtyRef.current) {
      setBans(undefined);
      setBansOwner(undefined);
      bansForm.resetFields();
    }
    configDirtyRef.current = false;
    bansDirtyRef.current = false;
    setConfigDirty(false);
    setBansDirty(false);
  }, [configForm, bansForm]);
  const confirmDiscard = useUnsavedChanges(
    configDirty || bansDirty,
    discardDrafts,
    configDirty ? target?.label || '' : t('pages.servers.globalBanRules'),
    intl.locale.startsWith('zh'),
  );

  useEffect(() => {
    if (tab === 'config' && !access.canServersConfig) {
      configDirtyRef.current = false;
      setConfigDirty(false);
      setConfig(undefined);
      setTab('overview');
    }
    if (tab === 'bans' && !access.canServersBan) {
      bansDirtyRef.current = false;
      setBansDirty(false);
      setBans(undefined);
      setTab('overview');
    }
  }, [tab, access.canServersConfig, access.canServersBan]);

  useEffect(() => {
    if (!access.canServersView) {
      setLoading(false);
      return;
    }
    let active = true;
    let fetching = false;
    setLoading(true);
    setFailed(false);
    setSessions([]);
    setSessionFailures([]);
    setLogs('');
    const load = async () => {
      if (fetching) return;
      fetching = true;
      const mutation = mutationVersion.current;
      try {
        const response = await getServerNodes();
        if (!active) return;
        const currentNodes = response.data;
        nodesRef.current = currentNodes;
        setNodes(currentNodes);
        if (!target) {
          const choices = instancesOf(currentNodes);
          setTarget(
            choices.find((item) => item.service === 'hbbs') ??
              choices[0] ??
              null,
          );
        }
        const currentPrimary = primaryOf(currentNodes);
        const currentTarget =
          target &&
          currentNodes.find(
            (item) =>
              item.id === target.nodeId &&
              item.services.some(
                (service) => service.service === target.service,
              ),
          );
        const current = () => active && mutation === mutationVersion.current;
        if (busyRef.current) return;
        if (tab === 'sessions') {
          const currentRelays = currentNodes.filter(
            (item) =>
              item.services.some((service) => service.service === 'hbbr') &&
              (relayFilter === null || item.id === relayFilter),
          );
          const results = await Promise.allSettled(
            currentRelays.map((item) =>
              item.reachable
                ? getRelaySessions(item.id)
                : Promise.reject(new Error('Relay unreachable')),
            ),
          );
          if (current()) {
            const merged: ManagedSession[] = [];
            const failures: string[] = [];
            results.forEach((result, index) => {
              const relay = currentRelays[index];
              if (result.status === 'fulfilled') {
                merged.push(
                  ...result.value.data.map((session) => ({
                    ...session,
                    relay_id: relay.id,
                  })),
                );
              } else failures.push(relay.name);
            });
            setSessions(merged);
            setSessionFailures(failures);
          }
        } else if (tab === 'logs' && target && currentTarget?.reachable) {
          const result = await getServerLogs(target.nodeId, target.service);
          if (current()) setLogs(result.text);
        } else if (
          tab === 'config' &&
          access.canServersConfig &&
          target &&
          currentTarget &&
          !configDirtyRef.current
        ) {
          const edits = editVersion.current;
          const result = await getServerConfig(target.nodeId, target.service);
          if (
            current() &&
            edits === editVersion.current &&
            !configDirtyRef.current
          ) {
            setConfig(result);
            configForm.resetFields();
            configForm.setFieldsValue({ values: editableConfig(result) });
          }
        } else if (
          tab === 'bans' &&
          access.canServersBan &&
          currentPrimary &&
          !bansDirtyRef.current
        ) {
          const edits = editVersion.current;
          const result = await getServerBans(currentPrimary.id);
          if (
            current() &&
            edits === editVersion.current &&
            !bansDirtyRef.current
          ) {
            setBans(result);
            setBansOwner({ id: currentPrimary.id, name: currentPrimary.name });
            bansForm.resetFields();
            bansForm.setFieldsValue({
              deviceIds: result.device_ids.join('\n'),
              ips: result.ips.join('\n'),
            });
          }
        }
        if (current()) setFailed(false);
      } catch {
        if (active) setFailed(true);
      } finally {
        fetching = false;
        if (active) setLoading(false);
      }
    };
    void load();
    const timer = setInterval(() => void load(), 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [
    tab,
    target?.key,
    relayFilter,
    revision,
    access.canServersView,
    access.canServersConfig,
    access.canServersBan,
    configForm,
    bansForm,
  ]);

  const run = async (operation: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    mutationVersion.current += 1;
    setBusy(true);
    try {
      await operation();
      if (mounted.current) setRevision((value) => value + 1);
    } catch {
      if (mounted.current) message.error(t('pages.servers.operationFailed'));
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const requireInstance = (instance: Instance) => {
    const current = nodesRef.current.find(
      (item) => item.id === instance.nodeId,
    );
    if (
      !current?.reachable ||
      !current.services.some(
        (item) => item.service === instance.service && item.available,
      )
    ) {
      throw new Error('Target instance unavailable');
    }
  };
  const selectInstance = (instance: Instance, nextTab = tab) => {
    if (target?.key === instance.key && tab === nextTab) return;
    confirmDiscard(() => {
      setConfig(undefined);
      configForm.resetFields();
      setLogs('');
      setTarget(instance);
      setTab(nextTab);
    });
  };
  const instanceSelect = (
    <Select
      aria-label={t('pages.servers.serviceInstance')}
      value={target?.key}
      placeholder={t('pages.servers.selectServiceInstance')}
      disabled={busy || instances.length === 0}
      style={{ minWidth: 240, maxWidth: '100%' }}
      onChange={(key) => {
        const instance = instances.find((item) => item.key === key);
        if (instance) selectInstance(instance);
      }}
      options={[
        ...instances.map((item) => ({ value: item.key, label: item.label })),
        ...(target && !targetExists
          ? [
              {
                value: target.key,
                label: `${target.label} · ${t('pages.servers.unavailable')}`,
                disabled: true,
              },
            ]
          : []),
      ]}
    />
  );
  const targetWarning =
    target && !targetExists ? (
      <Alert
        showIcon
        type="warning"
        title={t('pages.servers.instanceNoLongerListed', {
          label: target.label,
        })}
      />
    ) : target && !targetReady ? (
      <Alert
        showIcon
        type="warning"
        title={t('pages.servers.instanceUnreachable', {
          label: target.label,
        })}
      />
    ) : null;
  const managementUnavailable = (
    <Alert type="info" title={networkText('managementUnavailable')} />
  );
  const restart = (instance: Instance, apply = false) =>
    run(async () => {
      requireInstance(instance);
      await controlServer(
        instance.nodeId,
        instance.service,
        apply ? 'apply' : 'restart',
      );
      message.success(
        t('pages.servers.restartRequested', { label: instance.label }),
      );
    });

  const overview = (
    <Space orientation="vertical" style={{ width: '100%' }} size="large">
      <Typography.Text type="secondary">
        {t('pages.servers.overviewHint')}
      </Typography.Text>
      <Row gutter={[16, 16]}>
        {nodes.flatMap((item) => {
          if (!item.services.length)
            return [
              <Col xs={24} xl={12} key={item.id}>
                <Card
                  title={item.name}
                  extra={
                    <Tag color="orange">{t('pages.servers.unreachable')}</Tag>
                  }
                >
                  {t('pages.servers.serviceInstancesUnavailable')}
                </Card>
              </Col>,
            ];
          return item.services.map((service) => {
            const instance = instances.find(
              (entry) =>
                entry.nodeId === item.id && entry.service === service.service,
            );
            if (!instance) return null;
            const reachable = item.reachable && service.available;
            return (
              <Col xs={24} xl={12} key={instance.key}>
                <Card
                  role="region"
                  aria-label={instance.label}
                  style={{ height: '100%' }}
                  title={
                    <Space wrap>
                      <Tag color={service.service === 'hbbs' ? 'blue' : 'cyan'}>
                        {service.service}
                      </Tag>
                      {item.name}
                    </Space>
                  }
                  extra={
                    <Tag color={reachable ? 'green' : 'orange'}>
                      {reachable
                        ? service.state
                        : t('pages.servers.unreachable')}
                    </Tag>
                  }
                >
                  <Descriptions
                    column={{ xs: 1, sm: 2 }}
                    items={[
                      {
                        key: 'version',
                        label: t('pages.servers.version'),
                        children: service.runtime?.version || '—',
                      },
                      {
                        key: 'uptime',
                        label: t('pages.servers.uptimeSeconds'),
                        children: service.runtime?.uptime_seconds ?? '—',
                      },
                      ...(service.runtime?.address
                        ? [
                            {
                              key: 'address',
                              label: t('pages.servers.relayAddress'),
                              children: service.runtime.address,
                            },
                          ]
                        : []),
                      ...(service.runtime?.sessions_count === undefined
                        ? []
                        : [
                            {
                              key: 'sessions',
                              label: t('pages.servers.relaySessions'),
                              children: service.runtime.sessions_count,
                            },
                          ]),
                      ...(service.image
                        ? [
                            {
                              key: 'image',
                              label: t('pages.servers.image'),
                              children: service.image,
                            },
                          ]
                        : []),
                      ...(service.restart_count === undefined
                        ? []
                        : [
                            {
                              key: 'restarts',
                              label: t('pages.servers.restartCount'),
                              children: service.restart_count,
                            },
                          ]),
                      ...(service.runtime?.public_key
                        ? [
                            {
                              key: 'key',
                              label: t('pages.servers.publicKey'),
                              children: (
                                <Typography.Text
                                  copyable
                                  style={{ wordBreak: 'break-all' }}
                                >
                                  {service.runtime.public_key}
                                </Typography.Text>
                              ),
                              span: 2,
                            },
                          ]
                        : []),
                    ]}
                  />
                  <Space wrap>
                    <Button
                      disabled={busy}
                      onClick={() => selectInstance(instance, 'logs')}
                    >
                      {t('pages.servers.logs')}
                    </Button>
                    {access.canServersConfig && (
                      <Button
                        disabled={busy}
                        onClick={() => selectInstance(instance, 'config')}
                      >
                        {t('pages.servers.configuration')}
                      </Button>
                    )}
                    {access.canServersControl && (
                      <Popconfirm
                        title={t('pages.servers.restartConfirm', {
                          label: instance.label,
                        })}
                        description={t('pages.servers.restartDescription')}
                        onConfirm={() => restart(instance)}
                        okButtonProps={{ disabled: busy || !reachable }}
                      >
                        <Button disabled={busy || !reachable}>
                          {t('pages.servers.restart')}
                        </Button>
                      </Popconfirm>
                    )}
                  </Space>
                </Card>
              </Col>
            );
          });
        })}
      </Row>
      {tab === 'overview' && (
        <div>
          <Typography.Paragraph type="secondary">
            {t('pages.servers.tcpInfoHint')}
          </Typography.Paragraph>
          <NetworkSettings revision={revision} local />
        </div>
      )}
    </Space>
  );

  const sessionTable = (
    <Space orientation="vertical" style={{ width: '100%' }}>
      <Select
        aria-label={t('pages.servers.filterRelays')}
        value={relayFilter === null ? ALL_RELAYS : JSON.stringify(relayFilter)}
        disabled={busy}
        style={{ minWidth: 240, maxWidth: '100%' }}
        options={[
          { value: ALL_RELAYS, label: t('pages.servers.allRelays') },
          ...relays.map((item) => ({
            value: JSON.stringify(item.id),
            label: `hbbr · ${item.name}`,
          })),
          ...(filterMissing
            ? [
                {
                  value: JSON.stringify(relayFilter),
                  label: `${relayFilter} · ${t('pages.servers.unavailable')}`,
                  disabled: true,
                },
              ]
            : []),
        ]}
        onChange={(value) => {
          if (value === ALL_RELAYS) {
            setRelayFilter(null);
            return;
          }
          const relay = relays.find(
            (item) => JSON.stringify(item.id) === value,
          );
          if (!relay) return;
          setRelayFilter(relay.id);
          const instance = instances.find(
            (item) => item.nodeId === relay.id && item.service === 'hbbr',
          );
          if (instance) {
            setTarget(instance);
            setConfig(undefined);
            configForm.resetFields();
          }
        }}
      />
      <Alert type="info" title={t('pages.servers.sessionsHint')} />
      {filterMissing && (
        <Alert
          showIcon
          type="warning"
          title={t('pages.servers.relayNoLongerListed', {
            filter: relayFilter || '',
          })}
        />
      )}
      {primary && !primary.reachable && (
        <Alert type="warning" title={t('pages.servers.primaryUnreachable')} />
      )}
      {relays.length === 0 && (
        <Alert
          showIcon
          type="warning"
          title={t('pages.servers.noRelaysDiscovered')}
        />
      )}
      {sessionFailures.length > 0 && (
        <Alert
          showIcon
          type="warning"
          title={t('pages.servers.sessionQueriesFailed', {
            relays: sessionFailures.join(', '),
          })}
        />
      )}
      <Table<ManagedSession>
        rowKey={(item) => JSON.stringify([item.relay_id, item.uuid])}
        dataSource={sessions}
        scroll={{ x: 1200 }}
        columns={[
          {
            title: t('pages.servers.relay'),
            render: (_, item) =>
              nodes.find((entry) => entry.id === item.relay_id)?.name ||
              item.relay_id,
          },
          { title: 'UUID', dataIndex: 'uuid' },
          {
            title: t('pages.servers.reportedTargetId'),
            render: (_, item) =>
              [item.target_id, item.peer_target_id]
                .filter(Boolean)
                .join(' / ') || '—',
          },
          {
            title: t('pages.servers.endpoints'),
            render: (_, item) => item.endpoints.join(' ↔ '),
          },
          { title: t('pages.servers.transport'), dataIndex: 'transport' },
          {
            title: t('pages.servers.started'),
            render: (_, item) =>
              new Date(item.started_at * 1000).toLocaleString(intl.locale),
          },
          { title: t('pages.servers.trafficBytes'), dataIndex: 'bytes' },
          { title: 'B/s', dataIndex: 'bytes_per_second' },
          ...(access.canServersDisconnect
            ? [
                {
                  title: t('pages.servers.action'),
                  render: (_: unknown, item: ManagedSession) => {
                    const owner = nodes.find(
                      (entry) => entry.id === item.relay_id,
                    );
                    const ready =
                      owner?.reachable &&
                      owner.services.some(
                        (entry) => entry.service === 'hbbr' && entry.available,
                      );
                    return (
                      <Popconfirm
                        title={t('pages.servers.closeSessionConfirm', {
                          name: owner?.name || item.relay_id,
                        })}
                        onConfirm={() =>
                          run(async () => {
                            requireInstance({
                              key: '',
                              nodeId: item.relay_id,
                              service: 'hbbr',
                              label: owner?.name || item.relay_id,
                            });
                            await disconnectRelaySession(
                              item.relay_id,
                              item.uuid,
                            );
                            message.success(
                              t('pages.servers.sessionCloseRequested'),
                            );
                          })
                        }
                        okButtonProps={{ disabled: busy || !ready }}
                      >
                        <Button
                          danger
                          disabled={busy || item.closing || !ready}
                        >
                          {item.closing
                            ? t('pages.servers.closing')
                            : t('pages.servers.disconnect')}
                        </Button>
                      </Popconfirm>
                    );
                  },
                },
              ]
            : []),
        ]}
      />
    </Space>
  );

  const configuration = (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      {instanceSelect}
      {targetWarning}
      {config && target && (
        <>
          <Alert
            type={configDirty || config.pending_restart ? 'warning' : 'info'}
            title={
              configDirty
                ? t('pages.servers.unsavedChanges')
                : config.pending_restart
                  ? t('pages.servers.configSavedRestartNeeded', {
                      label: target.label,
                    })
                  : t('pages.servers.dynamicSettingsHint')
            }
          />
          {!config.available && (
            <Alert type="warning" title={t('pages.servers.serviceOffline')} />
          )}
          <Form
            form={configForm}
            layout="vertical"
            disabled={busy || !targetReady}
            onValuesChange={() => {
              editVersion.current += 1;
              configDirtyRef.current = true;
              setConfigDirty(true);
            }}
            onFinish={(values) => {
              const instance = target;
              const settings = Object.fromEntries(
                Object.entries(values.values || {}).filter(([name, value]) => {
                  if (typeof value !== 'string') return false;
                  const field = config.schema.find(
                    (entry) => entry.name === name,
                  );
                  return (
                    !field?.secret ||
                    (value !== '' &&
                      value !== '__REDACTED__' &&
                      value !== '<redacted>')
                  );
                }),
              );
              void run(async () => {
                requireInstance(instance);
                const result = await saveServerConfig(
                  instance.nodeId,
                  instance.service,
                  settings,
                );
                if (!mounted.current || targetRef.current?.key !== instance.key)
                  return;
                editVersion.current += 1;
                configDirtyRef.current = false;
                setConfigDirty(false);
                setConfig(result);
                configForm.resetFields();
                configForm.setFieldsValue({ values: editableConfig(result) });
                message.success(
                  result.pending_restart
                    ? t('pages.servers.configSavedRestart', {
                        label: instance.label,
                      })
                    : t('pages.servers.dynamicConfigSaved', {
                        label: instance.label,
                      }),
                );
              });
            }}
          >
            {config.schema.map((field) => (
              <Form.Item
                key={field.name}
                name={['values', field.name]}
                label={
                  <Space wrap>
                    {field.name}
                    <Tag color={field.restart_required ? 'orange' : 'blue'}>
                      {field.restart_required
                        ? t('pages.servers.restartRequired')
                        : t('pages.servers.dynamicSetting')}
                    </Tag>
                  </Space>
                }
                extra={
                  field.minimum === undefined
                    ? undefined
                    : `${field.minimum} – ${field.maximum}`
                }
              >
                {field.secret ? (
                  <Input.Password
                    autoComplete="new-password"
                    placeholder={t('pages.servers.secretFieldPlaceholder')}
                  />
                ) : (
                  <Input placeholder={field.default} />
                )}
              </Form.Item>
            ))}
            <Space wrap>
              <Button
                htmlType="submit"
                type="primary"
                loading={busy}
                disabled={!targetReady || !configDirty}
              >
                {t('pages.servers.saveConfiguration')}
              </Button>
              {access.canServersControl && config.pending_restart && (
                <Popconfirm
                  title={t('pages.servers.restartToApplyConfirm', {
                    label: target.label,
                  })}
                  description={t('pages.servers.restartDescription')}
                  onConfirm={() => restart(target, true)}
                  okButtonProps={{
                    disabled: busy || configDirty || !targetReady,
                  }}
                >
                  <Button disabled={busy || configDirty || !targetReady}>
                    {t('pages.servers.restartToApply')}
                  </Button>
                </Popconfirm>
              )}
            </Space>
          </Form>
        </>
      )}
    </Space>
  );
  const banEditor = (
    <Space orientation="vertical" style={{ width: '100%' }} size={16}>
      <Alert
        type="info"
        title={t('pages.servers.bansScope', {
          name: bansOwner?.name || primary?.name || '',
        })}
        description={t('pages.servers.bansScopeDescription')}
      />
      {bansTargetChanged && (
        <Alert
          showIcon
          type="warning"
          title={t('pages.servers.bansPrimaryChanged')}
        />
      )}
      {bans && (
        <>
          <Space wrap>
            {Object.entries(bans.synchronization).map(([name, status]) => (
              <Tag
                key={name}
                color={status.state === 'pending' ? 'orange' : 'blue'}
              >
                {name}:{' '}
                {status.state === 'pending'
                  ? t('pages.servers.bansPending')
                  : name === 'hbbr'
                    ? t('pages.servers.bansManagedByHbbs')
                    : t('pages.servers.bansApplied')}
              </Tag>
            ))}
          </Space>
          <Typography.Text type="secondary">
            {t('pages.servers.bansDistributionHint')}
          </Typography.Text>
          {bansDirty && (
            <Alert type="warning" title={t('pages.servers.bansUnsaved')} />
          )}
          <Form
            form={bansForm}
            layout="vertical"
            disabled={busy || !primary?.reachable || bansTargetChanged}
            onValuesChange={() => {
              editVersion.current += 1;
              bansDirtyRef.current = true;
              setBansDirty(true);
            }}
            onFinish={(values) => {
              if (!bansOwner || bansTargetChanged) return;
              const nodeId = bansOwner.id;
              const lines = (value: string) =>
                value
                  .split('\n')
                  .map((line) => line.trim())
                  .filter(Boolean);
              const rules = {
                device_ids: lines(values.deviceIds || ''),
                ips: lines(values.ips || ''),
              };
              modal.confirm({
                title: t('pages.servers.replaceBanRulesConfirm'),
                content: t('pages.servers.replaceBanRulesContent', {
                  name: bansOwner.name,
                }),
                okText: t('pages.servers.confirmSaveRules'),
                cancelText: t('pages.servers.keepEditing'),
                onOk: () =>
                  run(async () => {
                    const currentPrimary = primaryOf(nodesRef.current);
                    if (
                      !currentPrimary?.reachable ||
                      currentPrimary.id !== nodeId
                    )
                      throw new Error('Primary unavailable');
                    const result = await saveServerBans(nodeId, rules);
                    if (!mounted.current) return;
                    editVersion.current += 1;
                    bansDirtyRef.current = false;
                    setBansDirty(false);
                    setBans(result);
                    bansForm.resetFields();
                    bansForm.setFieldsValue({
                      deviceIds: result.device_ids.join('\n'),
                      ips: result.ips.join('\n'),
                    });
                    message.success(t('pages.servers.globalBanRulesSaved'));
                    if (
                      Object.values(result.synchronization).some(
                        (status) => status.state === 'pending',
                      )
                    )
                      message.warning(t('pages.servers.someRulesPending'));
                  }),
              });
            }}
          >
            <Form.Item
              name="deviceIds"
              label={t('pages.servers.deviceIdsLabel')}
            >
              <Input.TextArea rows={6} />
            </Form.Item>
            <Form.Item name="ips" label={t('pages.servers.ipAddressesLabel')}>
              <Input.TextArea rows={6} />
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={busy}
              disabled={!primary?.reachable || !bansDirty || bansTargetChanged}
            >
              {t('pages.servers.saveRules')}
            </Button>
          </Form>
        </>
      )}
    </Space>
  );

  if (!access.canServersView)
    return <Alert type="warning" title={t('pages.servers.permissionDenied')} />;
  return (
    <PageContainer
      title={t('pages.servers.title')}
      extra={[
        <Button key="export" onClick={() => setExportOpen(true)}>
          {t('pages.servers.exportConfig')}
        </Button>,
        <Button
          key="refresh"
          disabled={busy}
          onClick={() =>
            confirmDiscard(() => setRevision((value) => value + 1))
          }
        >
          {t('pages.servers.refresh')}
        </Button>,
      ]}
    >
      {failed && (
        <Alert
          type="error"
          showIcon
          title={t('pages.servers.fetchFailed')}
          style={{ marginBottom: 16 }}
        />
      )}
      {!loading && nodes.length === 0 && (
        <Alert
          type="info"
          showIcon
          title={networkText('managementUnavailable')}
          description={networkText('managementSetup')}
          style={{ marginBottom: 16 }}
        />
      )}
      <Spin spinning={loading}>
        <Tabs
          activeKey={tab}
          destroyOnHidden
          onChange={
            busy ? undefined : (next) => confirmDiscard(() => setTab(next))
          }
          items={[
            {
              key: 'overview',
              label: t('pages.servers.tabServices'),
              children: overview,
            },
            {
              key: 'sessions',
              label: t('pages.servers.tabRelaySessions'),
              children: nodes.length ? sessionTable : managementUnavailable,
            },
            {
              key: 'logs',
              label: t('pages.servers.tabLogs'),
              children: target ? (
                <Space orientation="vertical" style={{ width: '100%' }}>
                  {instanceSelect}
                  {targetWarning}
                  <pre
                    style={{
                      maxHeight: 600,
                      overflow: 'auto',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {logs}
                  </pre>
                </Space>
              ) : (
                managementUnavailable
              ),
            },
            ...(access.canServersConfig
              ? [
                  {
                    key: 'config',
                    label: t('pages.servers.tabConfiguration'),
                    children: target ? configuration : managementUnavailable,
                  },
                ]
              : []),
            ...(access.canServersBan
              ? [
                  {
                    key: 'bans',
                    label: t('pages.servers.tabBans'),
                    children: primary ? banEditor : managementUnavailable,
                  },
                ]
              : []),
          ]}
        />
      </Spin>
      <ExportConfigModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        defaultKey={hbbsPublicKey || ''}
      />
    </PageContainer>
  );
};

export default Servers;
