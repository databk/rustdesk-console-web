import { ClockCircleOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import { Select } from 'antd';
import classNames from 'classnames';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { EvaluatedDeviceReadiness, RouteTab } from './helpers';
import sharedStyles from './index.less';
import topoStyles from './TopologyCanvas.less';
import { UnifiedTopologyNodes } from './TopologyNodes';
import {
  ARROW_MARKERS,
  computeUnifiedTopologyGeom,
  type NodeBox,
  type TopologyGeom,
  type WebRtcTopologyInput,
  type WireChipDef,
  type WirePathDef,
} from './topologyGeom';
import type { DeviceOption, TopologyNodeStatuses } from './types';

export interface TopologyCanvasProps {
  activeTab: RouteTab;
  activeGroup: string;
  statuses: TopologyNodeStatuses;
  draftEnabled: boolean;
  switchDisabled: boolean;
  onToggleEnabled: (checked: boolean) => void;
  webrtc?: WebRtcTopologyInput;
  deviceOptions: DeviceOption[];
  devicesLoading?: boolean;
  selectedDeviceUuid: string | undefined;
  onSelectDevice: (uuid: string | undefined) => void;
  onSearchDevices?: (value: string) => void;
  onDevicePopupScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
  lastCheckedLabel: string;
  deviceEval: EvaluatedDeviceReadiness;
  onJump: (groupId: string, focusId?: string) => void;
}

function wireClass(kind: WirePathDef['styleKind']): string {
  if (kind === 'flowing') return topoStyles.edgeFlowing;
  if (kind === 'flowingFast') return topoStyles.edgeFlowingFast;
  if (kind === 'probing') return topoStyles.edgeProbing;
  return topoStyles.edgeDashed;
}

function chipToneClass(tone: WireChipDef['tone']): string {
  if (tone === 'ok') return topoStyles.chipOk;
  if (tone === 'error') return topoStyles.chipError;
  if (tone === 'warn') return topoStyles.chipWarn;
  if (tone === 'primary') return topoStyles.chipPrimary;
  return topoStyles.chipIdle;
}

const DEFAULT_WEBRTC_PLANNED: WebRtcTopologyInput = {
  enabled: false,
  iceValid: true,
  planned: true,
};

export const TopologyCanvas: React.FC<TopologyCanvasProps> = ({
  activeTab,
  activeGroup,
  statuses,
  draftEnabled,
  switchDisabled,
  onToggleEnabled,
  webrtc = DEFAULT_WEBRTC_PLANNED,
  deviceOptions,
  devicesLoading = false,
  selectedDeviceUuid,
  onSelectDevice,
  onSearchDevices,
  onDevicePopupScroll,
  lastCheckedLabel,
  deviceEval,
  onJump,
}) => {
  const intl = useIntl();
  const stageRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const refCallbacks = useRef<
    Record<string, (el: HTMLDivElement | null) => void>
  >({});
  const [geom, setGeom] = useState<TopologyGeom>({
    width: 0,
    height: 0,
    paths: [],
    chips: [],
  });

  const setNodeRef = useCallback((key: string) => {
    if (!refCallbacks.current[key]) {
      refCallbacks.current[key] = (el: HTMLDivElement | null) => {
        nodeRefs.current[key] = el;
      };
    }
    return refCallbacks.current[key];
  }, []);

  const measure = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const sRect = stage.getBoundingClientRect();
    if (!sRect.width || !sRect.height) return;

    const getBox = (key: string): NodeBox | null => {
      const el = nodeRefs.current[key];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        l: r.left - sRect.left,
        r: r.right - sRect.left,
        t: r.top - sRect.top,
        b: r.bottom - sRect.top,
        cx: r.left - sRect.left + r.width / 2,
        cy: r.top - sRect.top + r.height / 2,
      };
    };

    const computed = computeUnifiedTopologyGeom(
      getBox,
      statuses,
      deviceEval,
      intl,
      draftEnabled,
      webrtc,
      activeTab,
    );
    if (!computed) {
      setGeom((prev) =>
        prev.width === 0 &&
        prev.height === 0 &&
        prev.paths.length === 0 &&
        prev.chips.length === 0
          ? prev
          : { width: 0, height: 0, paths: [], chips: [] },
      );
      return;
    }
    const nextGeom: TopologyGeom = {
      width: sRect.width,
      height: sRect.height,
      paths: computed.paths,
      chips: computed.chips,
    };
    setGeom((prev) =>
      prev.width === nextGeom.width &&
      prev.height === nextGeom.height &&
      JSON.stringify(prev.paths) === JSON.stringify(nextGeom.paths) &&
      JSON.stringify(prev.chips) === JSON.stringify(nextGeom.chips)
        ? prev
        : nextGeom,
    );
  }, [activeTab, statuses, deviceEval, intl, draftEnabled, webrtc]);

  const measureRef = useRef(measure);

  useLayoutEffect(() => {
    measureRef.current = measure;
    measure();
  }, [measure]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureRef.current());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      className={classNames(
        topoStyles.topoCanvas,
        activeTab === 'webrtc' && topoStyles.topoCanvasWebrtc,
      )}
    >
      <div className={topoStyles.canvasMeta}>
        <span className={topoStyles.canvasTip}>
          <span className={topoStyles.canvasTipDot} />
          <span>
            {intl.formatMessage({
              id: 'pages.webClientSettings.topo.tip',
              defaultMessage:
                'Click any node or status chip to jump to its configuration below',
            })}
          </span>
        </span>
        <div className={topoStyles.canvasMetaRight}>
          <div className={topoStyles.metaChip}>
            <span>
              {intl.formatMessage({
                id: 'pages.webClientSettings.topo.observeDevice',
                defaultMessage: 'Observe Device',
              })}
            </span>
            <Select
              size="small"
              variant="borderless"
              aria-label={intl.formatMessage({
                id: 'pages.webClientSettings.topo.observeDevice',
                defaultMessage: 'Observe Device',
              })}
              allowClear
              showSearch
              filterOption={onSearchDevices ? false : undefined}
              optionFilterProp="label"
              loading={devicesLoading}
              style={{ minWidth: 150, maxWidth: 210 }}
              placeholder={intl.formatMessage({
                id: 'pages.webClientSettings.topo.noDeviceSelected',
                defaultMessage: 'Global route only',
              })}
              value={selectedDeviceUuid}
              options={deviceOptions}
              onSearch={onSearchDevices}
              onPopupScroll={onDevicePopupScroll}
              onChange={(val) => onSelectDevice(val)}
            />
          </div>
          <span className={classNames(topoStyles.metaChip, sharedStyles.mono)}>
            <ClockCircleOutlined style={{ color: 'var(--wcs-primary)' }} />
            <span>{lastCheckedLabel}</span>
          </span>
        </div>
      </div>

      <div className={topoStyles.stageScroll}>
        <div
          ref={stageRef}
          className={classNames(
            topoStyles.stageInner,
            activeTab === 'relay' && topoStyles.stageInnerRelay,
          )}
        >
          {geom.width > 0 && (
            <svg
              className={topoStyles.wireSvg}
              viewBox={`0 0 ${geom.width} ${geom.height}`}
              aria-hidden="true"
            >
              <defs>
                {ARROW_MARKERS.map((m) => (
                  <marker
                    key={m.id}
                    id={m.id}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto"
                  >
                    <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill={m.fill} />
                  </marker>
                ))}
                {geom.paths.map(
                  (p) =>
                    p.pathLabel &&
                    !p.flatLabel && (
                      <path
                        key={`def-${p.id}`}
                        id={`wcs-wire-path-${p.id}`}
                        d={p.d}
                      />
                    ),
                )}
              </defs>
              {geom.paths.map((p) => (
                <g key={p.id}>
                  {p.broken && p.firstHalfD && p.secondHalfD ? (
                    <>
                      {/* Broken wire: animated red pulse runs from source to midpoint cross and stops */}
                      <path
                        d={p.firstHalfD}
                        fill="none"
                        stroke="var(--wcs-error)"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                        opacity="0.18"
                      />
                      <path
                        d={p.firstHalfD}
                        fill="none"
                        stroke="var(--wcs-error)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        className={topoStyles.edgeBrokenFlow}
                      />
                      <path
                        d={p.secondHalfD}
                        fill="none"
                        stroke="var(--wcs-error)"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeDasharray="3 6"
                        opacity="0.3"
                        markerEnd={`url(#${p.marker})`}
                      />
                      <circle r="3.4" fill="var(--wcs-error)">
                        <animateMotion
                          dur="1.3s"
                          repeatCount="indefinite"
                          path={p.firstHalfD}
                          calcMode="spline"
                          keyTimes="0;1"
                          keySplines="0.2 0 0.45 1"
                        />
                        <animate
                          attributeName="opacity"
                          values="0;1;1;0"
                          keyTimes="0;0.12;0.84;1"
                          dur="1.3s"
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="r"
                          values="2.4;3.6;3.4;1.4"
                          keyTimes="0;0.18;0.84;1"
                          dur="1.3s"
                          repeatCount="indefinite"
                        />
                      </circle>
                      {p.midX !== undefined && p.midY !== undefined && (
                        <g
                          transform={`translate(${p.midX}, ${p.midY})`}
                          className={topoStyles.wireBreakBadge}
                          onClick={() => p.jump && onJump(p.jump, p.focus)}
                        >
                          <circle
                            r="8"
                            fill="none"
                            stroke="var(--wcs-error)"
                            strokeWidth="1.5"
                          >
                            <animate
                              attributeName="r"
                              values="7.5;14.5"
                              dur="1.3s"
                              repeatCount="indefinite"
                            />
                            <animate
                              attributeName="opacity"
                              values="0.65;0"
                              dur="1.3s"
                              repeatCount="indefinite"
                            />
                          </circle>
                          <circle
                            r="8.5"
                            fill="var(--wcs-error)"
                            stroke="var(--wcs-card)"
                            strokeWidth="2"
                          />
                          <path
                            d="M -3.2 -3.2 L 3.2 3.2 M 3.2 -3.2 L -3.2 3.2"
                            stroke="#ffffff"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                          />
                        </g>
                      )}
                    </>
                  ) : (
                    <>
                      {p.packet && (
                        <path
                          d={p.d}
                          fill="none"
                          stroke={p.color}
                          strokeWidth={(p.strokeWidth ?? 2) * 3}
                          strokeLinecap="round"
                          opacity="0.14"
                        />
                      )}
                      <path
                        d={p.d}
                        fill="none"
                        stroke={p.color}
                        strokeWidth={p.strokeWidth ?? 2}
                        strokeLinecap="round"
                        className={wireClass(p.styleKind)}
                        markerEnd={`url(#${p.marker})`}
                      />
                      {p.packet && (
                        <circle r="3.2" fill={p.color} opacity="0.95">
                          <animateMotion
                            dur={p.dur}
                            repeatCount="indefinite"
                            path={p.d}
                          />
                        </circle>
                      )}
                    </>
                  )}
                  {p.pathLabel &&
                    (p.flatLabel &&
                    p.midX !== undefined &&
                    p.midY !== undefined ? (
                      <text
                        x={p.midX}
                        y={p.midY + (p.pathLabelDy ?? 15)}
                        textAnchor="middle"
                        className={classNames(
                          topoStyles.wirePathText,
                          sharedStyles.mono,
                          p.broken && topoStyles.wirePathTextError,
                          p.packet && topoStyles.wirePathTextOk,
                        )}
                        onClick={() => p.jump && onJump(p.jump, p.focus)}
                      >
                        <title>{p.pathLabelTitle ?? p.pathLabel}</title>
                        {p.pathLabel}
                      </text>
                    ) : (
                      <text
                        dy={p.pathLabelDy ?? -8}
                        className={classNames(
                          topoStyles.wirePathText,
                          sharedStyles.mono,
                          p.broken && topoStyles.wirePathTextError,
                          p.packet && topoStyles.wirePathTextOk,
                        )}
                        onClick={() => p.jump && onJump(p.jump, p.focus)}
                      >
                        <title>{p.pathLabelTitle ?? p.pathLabel}</title>
                        <textPath
                          href={`#wcs-wire-path-${p.id}`}
                          startOffset="50%"
                          textAnchor="middle"
                        >
                          {p.pathLabel}
                        </textPath>
                      </text>
                    ))}
                </g>
              ))}
            </svg>
          )}

          <div className={topoStyles.edgeOverlay}>
            {geom.chips.map((c) => (
              <button
                key={c.id}
                type="button"
                style={{ left: c.x, top: c.y }}
                className={classNames(
                  topoStyles.wireChip,
                  sharedStyles.mono,
                  chipToneClass(c.tone),
                )}
                onClick={() => onJump(c.jump, c.focus)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <UnifiedTopologyNodes
            activeTab={activeTab}
            activeGroup={activeGroup}
            statuses={statuses}
            draftEnabled={draftEnabled}
            switchDisabled={switchDisabled}
            onToggleEnabled={onToggleEnabled}
            webrtc={webrtc}
            deviceOptions={deviceOptions}
            devicesLoading={devicesLoading}
            selectedDeviceUuid={selectedDeviceUuid}
            onSelectDevice={onSelectDevice}
            onSearchDevices={onSearchDevices}
            onDevicePopupScroll={onDevicePopupScroll}
            setNodeRef={setNodeRef}
            onJump={onJump}
          />
        </div>
      </div>
    </div>
  );
};
