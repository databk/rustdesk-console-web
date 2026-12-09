/** @jest-environment jsdom */
import { createRequire } from 'node:module';
import { afterEach, expect, jest, test } from '@jest/globals';
import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';
import { FileTransferStatus } from '../pages/web-client/components/FileTransferStatus';
import enUS from './en-US';
import esES from './es-ES';
import frFR from './fr-FR';
import ptBR from './pt-BR';
import ruRU from './ru-RU';
import zhCN from './zh-CN';

afterEach(cleanup);

type CreateIntl = (config: {
  locale: string;
  messages: Record<string, string>;
  onError?: (err: string) => void;
}) => {
  formatMessage: (
    descriptor: { id: string; defaultMessage?: string },
    values?: Record<string, string | number>,
  ) => string;
};

const pluginsRequire = createRequire(
  require.resolve('@umijs/plugins/package.json'),
);
const { createIntl } = pluginsRequire('react-intl') as {
  createIntl: CreateIntl;
};

const publishedDictionaries = [
  ['en-US', enUS as Record<string, string>],
  ['zh-CN', zhCN as Record<string, string>],
  ['es-ES', esES as Record<string, string>],
  ['fr-FR', frFR as Record<string, string>],
  ['pt-BR', ptBR as Record<string, string>],
  ['ru-RU', ruRU as Record<string, string>],
] as const;

const requiredGuardedKeys = [
  'pages.customClient.githubTokenTip',
  'pages.customClient.signingPublicKeyTip',
  'pages.settings.generalSection.deviceCloneIsolationWarning',
  'pages.settings.generalSection.deviceCloneIsolationGuide',
  'pages.webClientSettings.tab.plannedTag',
  'pages.webClientSettings.topo.rtcIcePlanned',
  'pages.webClientSettings.topo.p2pRailPlanned',
  'pages.roles.permission.web_client.file_transfer',
  'pages.roles.disableProtectionAffected',
  'webClient.filePhase.waiting',
] as const;

const stageJargonPattern =
  /(?:\b(?:Stage|Fase|Étape|Phase)\s*3\b|阶段\s*3|этап[а-яё]*\s*3)/iu;

test('六语发布词典的 customClient 提示完整、准确且不要求多余 workflow 权限', () => {
  for (const [locale, dict] of publishedDictionaries) {
    const tokenTip = dict['pages.customClient.githubTokenTip']?.trim() ?? '';
    const pubKeyTip =
      dict['pages.customClient.signingPublicKeyTip']?.trim() ?? '';
    expect({ locale, tokenTipPresent: tokenTip.length > 0 }).toEqual({
      locale,
      tokenTipPresent: true,
    });
    expect({
      locale,
      sameAsRepo: tokenTip === dict['pages.customClient.generatorRepo'],
    }).toEqual({ locale, sameAsRepo: false });
    expect({
      locale,
      mentionsActionsAndRepo:
        /\bActions\b/i.test(tokenTip) && /\brepo\b/i.test(tokenTip),
      mentionsWorkflow: /\bworkflow\b/i.test(tokenTip),
    }).toEqual({
      locale,
      mentionsActionsAndRepo: true,
      mentionsWorkflow: false,
    });
    expect({
      locale,
      mentionsEd25519: /Ed25519/i.test(pubKeyTip),
    }).toEqual({ locale, mentionsEd25519: true });
  }
});

test('六语发布词典包含关键受检词条，且无研发阶段黑话与裸仓库路径', () => {
  for (const [locale, dict] of publishedDictionaries) {
    for (const key of requiredGuardedKeys) {
      expect({
        locale,
        key,
        present: (dict[key]?.trim().length ?? 0) > 0,
      }).toEqual({ locale, key, present: true });
    }
    for (const [key, value] of Object.entries(dict)) {
      if (typeof value !== 'string') continue;
      expect({
        locale,
        key,
        hasStageJargon: stageJargonPattern.test(value),
      }).toEqual({ locale, key, hasStageJargon: false });
      expect({
        locale,
        key,
        hasInternalDocPath: value.includes('docs/clone-isolation.md'),
      }).toEqual({ locale, key, hasInternalDocPath: false });
    }
  }
});

test('发布词典带参数文案通过真实 react-intl ICU 解析且无格式化错误', () => {
  for (const [locale, dict] of publishedDictionaries) {
    const errors: string[] = [];
    const intl = createIntl({
      locale,
      messages: dict,
      onError: (err) => {
        errors.push(String(err));
      },
    });
    const formatted = intl.formatMessage(
      { id: 'pages.roles.disableProtectionAffected' },
      { count: 2 },
    );
    expect({ locale, errors }).toEqual({ locale, errors: [] });
    expect(formatted).toContain('2');
  }

  const zhErrors: string[] = [];
  const zhIntl = createIntl({
    locale: 'zh-CN',
    messages: zhCN as Record<string, string>,
    onError: (err) => {
      zhErrors.push(String(err));
    },
  });
  expect(
    zhIntl.formatMessage(
      { id: 'pages.webClientSettings.rtc.routeP2pVerified' },
      { ms: 18 },
    ),
  ).toContain('18ms');
  expect(
    zhIntl.formatMessage(
      { id: 'pages.webClientSettings.rtc.iceDiagNoCandidates' },
      { detail: '（超时）' },
    ),
  ).toContain('（超时）');
  expect(zhErrors).toEqual([]);
});

test('中文发布词典保持统一术语及准确的权限、审计、诊断与策略语义', () => {
  const zh = zhCN as Record<string, string>;
  expect(zh['menu.settings.webClient']).toBe('网页远控');
  expect(zh['pages.webClientSettings.title']).toBe('网页远控');
  expect(zh['pages.roles.permission.web_client.file_transfer']).toBe(
    '网页文件传输',
  );
  expect(zh['pages.roles.permission.servers.control']).toBe('控制服务器服务');
  expect(zh['pages.roles.permissionsInfo']).toBe('有效权限与系统功能数量');
  expect(zh['pages.roles.systemIdentity.superAdminSummary']).toContain(
    '唯一系统所有者',
  );
  expect(zh['pages.audits.webClient.request_allowed']).toBe('允许网页远控请求');
  expect(zh['pages.audits.webClient.request_denied']).toBe('拒绝网页远控请求');
  expect(zh['pages.audits.webClient.gateway_open']).toBe('网页远控通道已开启');
  expect(zh['pages.audits.webClient.session_ended']).toBe('网页远控会话已结束');
  expect(zh['pages.audits.twoFactor']).toBe('双因素认证');
  expect(zh['pages.strategies.category.floating']).toBe('悬浮窗');
  expect(zh['pages.strategies.option.allow-only-conn-window-open.label']).toBe(
    '仅在 RustDesk 窗口打开时允许连接',
  );
  expect(zh['pages.webClientSettings.rtc.signalingReady']).toBe(
    '在线，已在 hbbs 注册',
  );
  expect(zh['pages.customClient.statusNeutral']).toBe('构建结果：中性');
  expect(zh['pages.serverManagementSettings.urlInvalid']).toContain('凭据');
  expect(zh['pages.serverManagementSettings.urlInvalid']).toContain('查询参数');
});

test('FileTransferStatus 使用中文发布词典在本机选文件、本机冲突和远端等待阶段显示准确状态', () => {
  const zh = zhCN as Record<string, string>;
  const zhText = (key: string, fallback: string) =>
    zh[`webClient.${key}`] || fallback;
  const noop = jest.fn();

  const { rerender } = render(
    <FileTransferStatus
      busy={true}
      choosing={true}
      onCancelTransfer={noop}
      onResolveRemoteConflict={noop}
      onKeepLocalConflict={noop}
      onOverwriteLocalConflict={noop}
      text={zhText}
    />,
  );
  expect(screen.getByRole('status').textContent).toContain('等待确认');
  expect(screen.getByRole('status').textContent).not.toContain('等待远端确认');

  rerender(
    <FileTransferStatus
      busy={true}
      choosing={false}
      localConflictName="report.pdf"
      onCancelTransfer={noop}
      onResolveRemoteConflict={noop}
      onKeepLocalConflict={noop}
      onOverwriteLocalConflict={noop}
      text={zhText}
    />,
  );
  expect(screen.getByRole('status').textContent).toContain('存在重名文件');
  expect(screen.getByRole('status').textContent).not.toContain('等待远端确认');

  rerender(
    <FileTransferStatus
      progress={{
        id: 2,
        direction: 'download',
        name: 'failed-prev.zip',
        transferred: 128,
        total: 1024,
        phase: 'error',
      }}
      busy={true}
      choosing={false}
      localConflictName="report.pdf"
      onCancelTransfer={noop}
      onResolveRemoteConflict={noop}
      onKeepLocalConflict={noop}
      onOverwriteLocalConflict={noop}
      text={zhText}
    />,
  );
  expect(screen.getByRole('status').textContent).toContain('存在重名文件');
  expect(screen.getByRole('status').textContent).not.toContain(
    'failed-prev.zip',
  );

  rerender(
    <FileTransferStatus
      progress={{
        id: 1,
        direction: 'download',
        name: 'report.pdf',
        transferred: 0,
        total: 1024,
        phase: 'waiting',
      }}
      busy={true}
      choosing={false}
      onCancelTransfer={noop}
      onResolveRemoteConflict={noop}
      onKeepLocalConflict={noop}
      onOverwriteLocalConflict={noop}
      text={zhText}
    />,
  );
  expect(screen.getByRole('status').textContent).toContain(
    'report.pdf · 等待确认',
  );
});
