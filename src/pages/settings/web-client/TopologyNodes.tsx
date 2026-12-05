import {
  DesktopOutlined,
  GlobalOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Select, Switch } from 'antd';
import classNames from 'classnames';
import React from 'react';
import type { IceProbeResult } from '@/features/web-client/core/ice-probe';
import type { P2pHandshakeProbeResult } from '@/features/web-client/core/p2p-probe';
import { SectionHelpButton } from './helpContent';
import type { NodeTone, RouteTab } from './helpers';
import sharedStyles from './index.less';
import { buildIceNodeMeta } from './statusDerived';
import topoStyles from './TopologyCanvas.less';
import type { DeviceOption, TopologyNodeStatuses } from './types';

function nodeStateClass(tone: NodeTone | 'planned'): string {
  if (tone === 'planned') return topoStyles.nodeStatePlanned;
  if (tone === 'ok') return topoStyles.nodeStateOk;
  if (tone === 'error') return topoStyles.nodeStateError;
  if (tone === 'warn' || tone === 'probing') return topoStyles.nodeStateWarn;
  return '';
}

interface NodeCardProps {
  nodeRef: (el: HTMLDivElement | null) => void;
  colClass?: string;
  accent: string;
  state: NodeTone | 'planned';
  compact?: boolean;
  active: boolean;
  icon: React.ReactNode;
  title: string;
  titleNode?: React.ReactNode;
  subtitle?: string;
  footer?: React.ReactNode;
  monoSub?: boolean;
  helpKey: string;
  onClick: () => void;
}

const TopologyNodeCard: React.FC<NodeCardProps> = ({
  nodeRef,
  colClass,
  accent,
  state,
  compact = false,
  active,
  icon,
  title,
  titleNode,
  subtitle,
  footer,
  monoSub = false,
  helpKey,
  onClick,
}) => (
  <div
    ref={nodeRef}
    style={{ '--node-accent': accent } as React.CSSProperties}
    className={classNames(
      colClass,
      topoStyles.routeNode,
      compact && topoStyles.routeNodeCompact,
      nodeStateClass(state),
      active && topoStyles.routeNodeActive,
    )}
  >
    <button
      type="button"
      className={topoStyles.nodeHitArea}
      aria-label={title}
      onClick={onClick}
    />
    <div
      className={classNames(
        topoStyles.nodeIcon,
        compact && topoStyles.nodeIconSmall,
      )}
    >
      {icon}
      {state === 'error' && (
        <span className={topoStyles.nodeErrorBadge} aria-hidden="true">
          !
        </span>
      )}
    </div>
    <div className={topoStyles.nodeBody}>
      <div className={topoStyles.nodeTitleRow}>
        {titleNode ? (
          <div
            className={topoStyles.nodeTitleControl}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {titleNode}
          </div>
        ) : (
          <span className={topoStyles.nodeTitle}>{title}</span>
        )}
        <span className={topoStyles.nodeHelpWrap}>
          <SectionHelpButton helpKey={helpKey} stopPropagation />
        </span>
      </div>
      {footer ? (
        <div
          className={topoStyles.nodeFooterWrap}
          onClick={(e) => e.stopPropagation()}
        >
          {footer}
        </div>
      ) : (
        <div
          className={classNames(
            topoStyles.nodeSub,
            monoSub && sharedStyles.mono,
          )}
          title={subtitle}
        >
          {subtitle}
        </div>
      )}
    </div>
  </div>
);

export interface TopologyNodesProps {
  activeTab: RouteTab;
  activeGroup: string;
  statuses: TopologyNodeStatuses;
  draftEnabled: boolean;
  switchDisabled: boolean;
  onToggleEnabled: (checked: boolean) => void;
  webrtc: {
    enabled: boolean;
    iceValid: boolean;
    planned?: boolean;
    viewerCanConnect?: boolean;
    iceProbing?: boolean;
    iceProbe?: IceProbeResult;
    p2pProbing?: boolean;
    p2pProbe?: P2pHandshakeProbeResult;
  };
  deviceOptions: DeviceOption[];
  devicesLoading?: boolean;
  selectedDeviceUuid: string | undefined;
  onSelectDevice: (uuid: string | undefined) => void;
  onSearchDevices?: (value: string) => void;
  onDevicePopupScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
  setNodeRef: (key: string) => (el: HTMLDivElement | null) => void;
  onJump: (groupId: string, focusId?: string) => void;
}

export const UnifiedTopologyNodes: React.FC<TopologyNodesProps> = ({
  activeTab,
  activeGroup,
  statuses,
  draftEnabled,
  switchDisabled,
  onToggleEnabled,
  webrtc,
  deviceOptions,
  devicesLoading = false,
  selectedDeviceUuid,
  onSelectDevice,
  onSearchDevices,
  onDevicePopupScroll,
  setNodeRef,
  onJump,
}) => {
  const intl = useIntl();
  const iceMeta = buildIceNodeMeta({
    intl,
    webrtcEnabled: webrtc.enabled,
    draftEnabled,
    iceValid: webrtc.iceValid,
    planned: webrtc.planned,
    iceProbing: webrtc.iceProbing,
    iceProbe: webrtc.iceProbe,
    p2pProbing: webrtc.p2pProbing,
    p2pProbe: webrtc.p2pProbe,
  });
  const peerJumpGroup =
    activeTab === 'webrtc' ? 'grp-rtc-access' : 'grp-access';

  const browserNode = (
    <TopologyNodeCard
      nodeRef={setNodeRef('u-browser')}
      colClass={
        activeTab === 'webrtc'
          ? topoStyles.colBrowserRtc
          : topoStyles.colBrowser
      }
      accent="var(--wcs-info)"
      state={statuses.browser}
      active={activeGroup === 'grp-entry'}
      icon={<GlobalOutlined />}
      title={intl.formatMessage({
        id: 'pages.webClientSettings.topo.browser',
        defaultMessage: 'Browser Entry',
      })}
      subtitle={statuses.browserSub}
      monoSub
      helpKey="entry"
      onClick={() => onJump('grp-entry')}
    />
  );

  const peerNode = (
    <TopologyNodeCard
      nodeRef={setNodeRef('u-peer')}
      colClass={
        activeTab === 'webrtc' ? topoStyles.colPeerRtc : topoStyles.colPeer
      }
      accent="var(--wcs-success)"
      state={statuses.peer}
      active={activeGroup === 'grp-access' || activeGroup === 'grp-rtc-access'}
      icon={<DesktopOutlined />}
      title={statuses.peerTitle}
      titleNode={
        <Select
          size="small"
          variant="borderless"
          className={topoStyles.peerNodeSelect}
          popupMatchSelectWidth={240}
          aria-label={intl.formatMessage({
            id: 'pages.webClientSettings.topo.peerSelectAria',
            defaultMessage: 'Select Target Device',
          })}
          allowClear
          showSearch
          filterOption={onSearchDevices ? false : undefined}
          optionFilterProp="label"
          loading={devicesLoading}
          placeholder={intl.formatMessage({
            id: 'pages.webClientSettings.topo.peerDefault',
            defaultMessage: 'Target Device',
          })}
          value={selectedDeviceUuid}
          options={deviceOptions}
          onSearch={onSearchDevices}
          onPopupScroll={onDevicePopupScroll}
          onChange={(val) => onSelectDevice(val)}
        />
      }
      subtitle={statuses.peerSub}
      helpKey={activeTab === 'webrtc' ? 'rtc_req' : 'peer'}
      onClick={() => onJump(peerJumpGroup)}
    />
  );

  if (activeTab === 'webrtc') {
    return (
      <div
        className={classNames(topoStyles.routeGrid, topoStyles.routeGridWebrtc)}
      >
        {browserNode}
        {peerNode}
        <TopologyNodeCard
          nodeRef={setNodeRef('u-ice')}
          colClass={topoStyles.colIceRtc}
          accent="var(--wcs-orange)"
          state={iceMeta.tone}
          compact
          active={activeGroup === 'grp-rtc-ice'}
          icon={<ThunderboltOutlined />}
          title="STUN / TURN"
          subtitle={iceMeta.sub}
          helpKey="rtc_ice"
          onClick={() => onJump('grp-rtc-ice')}
        />
      </div>
    );
  }

  return (
    <div className={topoStyles.routeGrid}>
      {browserNode}

      <TopologyNodeCard
        nodeRef={setNodeRef('u-console')}
        colClass={topoStyles.colConsole}
        accent="var(--wcs-primary)"
        state={statuses.console}
        active={activeGroup === 'grp-proxy'}
        icon={<SafetyCertificateOutlined />}
        title={intl.formatMessage({
          id: 'pages.webClientSettings.topo.console',
          defaultMessage: 'Console Gateway',
        })}
        footer={
          <div className={topoStyles.nodeSwitchRow}>
            <Switch
              id="masterWebClientSwitch"
              size="small"
              aria-label={intl.formatMessage({
                id: 'pages.webClientSettings.enabled',
                defaultMessage: 'Enable Web Client',
              })}
              checked={draftEnabled}
              disabled={switchDisabled}
              onChange={onToggleEnabled}
            />
            <label
              htmlFor="masterWebClientSwitch"
              className={classNames(
                topoStyles.nodeSwitchText,
                draftEnabled && topoStyles.nodeSwitchTextOn,
              )}
            >
              {draftEnabled
                ? intl.formatMessage({
                    id: 'pages.webClientSettings.topo.switchOn',
                    defaultMessage: 'Enabled',
                  })
                : intl.formatMessage({
                    id: 'pages.webClientSettings.topo.switchOff',
                    defaultMessage: 'Off',
                  })}
            </label>
          </div>
        }
        helpKey="console"
        onClick={() => onJump('grp-proxy')}
      />

      <div className={classNames(topoStyles.colServers, topoStyles.stackedCol)}>
        <TopologyNodeCard
          nodeRef={setNodeRef('u-hbbs')}
          accent="var(--wcs-purple)"
          state={statuses.hbbsNode}
          compact
          active={activeGroup === 'grp-servers'}
          icon={<KeyOutlined />}
          title={intl.formatMessage({
            id: 'pages.webClientSettings.topo.hbbs',
            defaultMessage: 'hbbs · ID & Key',
          })}
          subtitle={statuses.hbbsSub}
          monoSub
          helpKey="servers"
          onClick={() => onJump('grp-servers', 'fIdServerUrl')}
        />
        <TopologyNodeCard
          nodeRef={setNodeRef('u-hbbr')}
          accent="var(--wcs-cyan)"
          state={statuses.hbbrNode}
          compact
          active={activeGroup === 'grp-servers'}
          icon={<SwapOutlined />}
          title={intl.formatMessage({
            id: 'pages.webClientSettings.topo.hbbr',
            defaultMessage: 'hbbr · Relay',
          })}
          subtitle={statuses.hbbrSub}
          monoSub
          helpKey="hbbr"
          onClick={() => onJump('grp-servers', 'fRelayServerUrl')}
        />
      </div>

      {peerNode}
    </div>
  );
};
