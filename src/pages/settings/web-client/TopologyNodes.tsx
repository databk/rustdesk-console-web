import {
  DesktopOutlined,
  GlobalOutlined,
  KeyOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Switch } from 'antd';
import classNames from 'classnames';
import React from 'react';
import type { NodeTone } from './helpers';
import { SectionHelpButton } from './helpContent';
import sharedStyles from './index.less';
import topoStyles from './TopologyCanvas.less';
import type { TopologyNodeStatuses } from './types';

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
        <span className={topoStyles.nodeTitle}>{title}</span>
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
        >
          {subtitle}
        </div>
      )}
    </div>
  </div>
);

export interface TopologyNodesProps {
  activeGroup: string;
  statuses: TopologyNodeStatuses;
  draftEnabled: boolean;
  switchDisabled: boolean;
  onToggleEnabled: (checked: boolean) => void;
  webrtc: {
    enabled: boolean;
    iceValid: boolean;
    planned?: boolean;
  };
  setNodeRef: (key: string) => (el: HTMLDivElement | null) => void;
  onJump: (groupId: string, focusId?: string) => void;
}

export const UnifiedTopologyNodes: React.FC<TopologyNodesProps> = ({
  activeGroup,
  statuses,
  draftEnabled,
  switchDisabled,
  onToggleEnabled,
  webrtc,
  setNodeRef,
  onJump,
}) => {
  const intl = useIntl();
  const iceState: NodeTone | 'planned' = webrtc.planned
    ? 'planned'
    : !webrtc.iceValid
      ? 'error'
      : webrtc.enabled && draftEnabled
        ? 'ok'
        : 'idle';
  const iceSub = webrtc.planned
    ? intl.formatMessage({
        id: 'pages.webClientSettings.topo.rtcIcePlanned',
        defaultMessage: 'Stage 3 Plan',
      })
    : !webrtc.iceValid
      ? intl.formatMessage({
          id: 'pages.webClientSettings.topo.rtcIceInvalid',
          defaultMessage: 'Invalid URI',
        })
      : webrtc.enabled
        ? intl.formatMessage({
            id: 'pages.webClientSettings.topo.rtcIceSub',
            defaultMessage: 'NAT discovery & hole-punch',
          })
        : intl.formatMessage({
            id: 'pages.webClientSettings.topo.rtcIceOff',
            defaultMessage: 'Off',
          });

  return (
    <div className={topoStyles.routeGrid}>
      <TopologyNodeCard
        nodeRef={setNodeRef('u-browser')}
        colClass={topoStyles.colBrowser}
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

      <TopologyNodeCard
        nodeRef={setNodeRef('u-console')}
        colClass={topoStyles.colConsole}
        accent="var(--wcs-primary)"
        state={statuses.console}
        active={activeGroup === 'grp-proxy' || activeGroup === 'grp-rtc-policy'}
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
        <TopologyNodeCard
          nodeRef={setNodeRef('u-ice')}
          accent="var(--wcs-orange)"
          state={iceState}
          compact
          active={activeGroup === 'grp-rtc-ice'}
          icon={<ThunderboltOutlined />}
          title="STUN / TURN"
          subtitle={iceSub}
          helpKey="rtc_ice"
          onClick={() => onJump('grp-rtc-ice')}
        />
      </div>

      <TopologyNodeCard
        nodeRef={setNodeRef('u-peer')}
        colClass={topoStyles.colPeer}
        accent="var(--wcs-success)"
        state={statuses.peer}
        active={activeGroup === 'grp-access' || activeGroup === 'grp-rtc-req'}
        icon={<DesktopOutlined />}
        title={statuses.peerTitle}
        subtitle={statuses.peerSub}
        helpKey="peer"
        onClick={() => onJump('grp-access')}
      />
    </div>
  );
};
