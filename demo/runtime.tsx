import type { RequestConfig } from '@umijs/max';
import { getLocale, history, useModel } from '@umijs/max';
import { Button, Dropdown, message } from 'antd';
import React from 'react';
import { actors, handle, selectActor, simulate } from './store';

const t = (zh: string, en: string) => (getLocale().startsWith('zh') ? zh : en);

export const request: RequestConfig = {
  adapter: async (config) => {
    const url = new URL(config.url ?? '', location.origin);
    const path = url.pathname;
    if (path === '/api/logout') {
      location.replace(`${location.origin}/`);
      location.reload();
    }

    const data = handle(
      path,
      (config.method ?? 'GET').toUpperCase(),
      { ...config.params, tags: url.searchParams.getAll('tags') },
      typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
    );
    if (data === undefined) {
      message.info(
        t(
          '此操作在演示环境中不可用',
          'This action is unavailable in the demo.',
        ),
      );
      throw new Error('Demo only');
    }
    return {
      data: structuredClone(data),
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  },
};

document.addEventListener(
  'click',
  (event) => {
    const link =
      event.target instanceof Element ? event.target.closest('a') : null;
    if (link?.protocol !== 'rustdesk:') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!simulate(link.pathname.slice(1))) {
      message.info(
        t(
          '请选择在线且已启用的示例设备',
          'Choose an online, enabled sample device.',
        ),
      );
      return;
    }
    message.info(
      t(
        '已记录模拟连接，未启动本地客户端',
        'Simulation recorded. No local client was launched.',
      ),
    );
  },
  true,
);

function DemoMenu() {
  const { refresh } = useModel('@@initialState');
  return (
    <Dropdown
      trigger={['click']}
      menu={{
        items: [
          {
            key: 'notice',
            disabled: true,
            label: t(
              '虚拟数据，请勿输入真实信息',
              'Sample data only. Do not enter real information.',
            ),
          },
          ...actors().map((a) => ({ key: a.guid, label: a.name })),
          { type: 'divider' },
          { key: 'reset', label: t('重置演示', 'Reset demo') },
        ],
        onClick: async ({ key }) => {
          if (key === 'reset') {
            history.replace('/');
            location.reload();
            return;
          }
          selectActor(key);
          history.replace('/address-book/personal');
          await refresh();
        },
      }}
    >
      <Button size="small" type="dashed">
        {t('演示环境', 'Demo')}
      </Button>
    </Dropdown>
  );
}
type Layout = { actionsRender?: (...args: unknown[]) => React.ReactNode[] };
export function layout(config: Layout) {
  const render = config.actionsRender;
  return {
    ...config,
    actionsRender: (...args: unknown[]) => [
      <DemoMenu key="demo" />,
      ...(render?.(...args) ?? []),
    ],
  };
}
