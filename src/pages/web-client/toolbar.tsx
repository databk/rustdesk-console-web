import {
  CameraOutlined,
  CompressOutlined,
  CopyOutlined,
  DesktopOutlined,
  DisconnectOutlined,
  DownOutlined,
  ExpandOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  FolderOpenOutlined,
  HolderOutlined,
  LeftOutlined,
  LineChartOutlined,
  MessageOutlined,
  PhoneOutlined,
  PlusOutlined,
  PushpinFilled,
  PushpinOutlined,
  RightOutlined,
  SafetyCertificateOutlined,
  SoundOutlined,
  StopOutlined,
  SwapOutlined,
  ThunderboltOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons';
import React, { useEffect, useId, useRef, useState } from 'react';
import type { hbb } from '@/features/web-client/protocol';
import styles from './styles/workspace.less';
import type { TransportHudBadge } from './transport-display';
import {
  type FloatingCameraStatus,
  formatDuration,
  getFloatingCameraStatusLabel,
  type IslandDockEdge,
  type ToolName,
} from './types';
import { useIslandDock } from './use-island-dock';

export { FileDialog } from './components/FileDialog';
export type { ToolName };

function WebcamIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="10" r="6" />
      <circle cx="12" cy="10" r="2.2" />
      <path d="M8.5 19.5h7M12 16v3.5" />
    </svg>
  );
}

function KeyboardIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="5" width="20" height="14" rx="2.5" />
      <path d="M6 9h1m3 0h1m3 0h1m3 0h1M6 12h1m3 0h1m3 0h1m3 0h1M7 16h10" />
    </svg>
  );
}

type Text = (key: string, fallback: string) => string;

export function SessionToolbar({
  tool,
  onSelect,
  onFiles,
  onDisconnect,
  onFullscreen,
  fullscreen,
  connected,
  busy,
  audio,
  fileAllowed,
  text,
  children,
  onChat,
  onCall,
  onRecord,
  onScreenshot,
  onNewSession,
  unread = 0,
  callActive = false,
  recording = false,
  recordingAllowed = true,
  recordPreparing = false,
  recordSeconds = 0,
  readOnly = false,
  privacyMode = false,
  fileOpen = false,
  cameraOpen = false,
  cameraStatus = 'idle',
  onCamera,
  onShowCamera,
  onDisconnectCamera,
  chatOpen = false,
  callOpen = false,
  qualityOpen = false,
  onQuality,
  recordPhase = 'idle',
  targetId,
  deviceLabel,
  hudTransport,
  rttMs,
  fps,
  displays,
  selectedDisplay = 0,
  onSelectDisplay,
  hasNotices = false,
  noticeHasError = false,
  noticeLabel,
  noticesId = 'web-client-notices',
  noticesOpen = false,
  onToggleNotices,
  legacyNotice,
  fileLegacyNotice,
  topInset = 0,
  dockEdgeOverride,
  onDockEdgeChange,
  active = true,
}: {
  tool?: ToolName;
  onSelect: (tool?: ToolName) => void;
  onFiles: () => void;
  onDisconnect: () => void;
  onFullscreen: () => void;
  fullscreen: boolean;
  connected: boolean;
  busy: boolean;
  audio: boolean;
  fileAllowed: boolean;
  text: Text;
  children?: React.ReactNode;
  onChat?: () => void;
  onCall?: () => void;
  onRecord?: () => void;
  onScreenshot?: () => void;
  onNewSession?: () => void;
  unread?: number;
  callActive?: boolean;
  recording?: boolean;
  recordingAllowed?: boolean;
  recordPreparing?: boolean;
  recordSeconds?: number;
  readOnly?: boolean;
  privacyMode?: boolean;
  fileOpen?: boolean;
  cameraOpen?: boolean;
  cameraStatus?: FloatingCameraStatus;
  onCamera?: () => void;
  onShowCamera?: () => void;
  onDisconnectCamera?: () => void;
  chatOpen?: boolean;
  callOpen?: boolean;
  qualityOpen?: boolean;
  onQuality: () => void;
  recordPhase?: string;
  targetId?: string;
  deviceLabel?: string;
  hudTransport?: TransportHudBadge;
  rttMs?: number;
  fps?: number;
  displays?: hbb.IDisplayInfo[];
  selectedDisplay?: number;
  onSelectDisplay?: (index: number) => void;
  hasNotices?: boolean;
  noticeHasError?: boolean;
  noticeLabel?: string;
  noticesId?: string;
  noticesOpen?: boolean;
  onToggleNotices?: () => void;
  legacyNotice?: React.ReactNode;
  fileLegacyNotice?: React.ReactNode;
  topInset?: number;
  dockEdgeOverride?: IslandDockEdge;
  onDockEdgeChange?: (edge: IslandDockEdge) => void;
  active?: boolean;
}) {
  const toolbarButtonsId = useId();
  const root = useRef<HTMLDivElement>(null);
  const dock = useIslandDock(root, topInset);
  const [shown, setShown] = useState(false);
  const [idleDim, setIdleDim] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dimTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hovered = useRef(false);
  const handle = useRef<HTMLButtonElement>(null);

  const dockEdgeRef = useRef<IslandDockEdge>(dock.edge);
  dockEdgeRef.current = dock.edge;
  const prevOverride = useRef<IslandDockEdge | undefined>(undefined);
  const prevDockEdge = useRef<IslandDockEdge>(dock.edge);

  useEffect(() => {
    if (dockEdgeOverride && dockEdgeOverride !== prevOverride.current) {
      prevOverride.current = dockEdgeOverride;
      if (dockEdgeOverride !== dockEdgeRef.current) {
        dock.setEdge(dockEdgeOverride);
      }
    }
  }, [dockEdgeOverride, dock.setEdge]);

  useEffect(() => {
    if (dock.edge !== prevDockEdge.current) {
      prevDockEdge.current = dock.edge;
      prevOverride.current = dock.edge;
      onDockEdgeChange?.(dock.edge);
    }
  }, [dock.edge, onDockEdgeChange]);

  const cancel = () => {
    clearTimeout(timer.current);
    clearTimeout(dimTimer.current);
  };
  const schedule = () => {
    cancel();
    if (!dock.pinned && !tool) {
      timer.current = setTimeout(() => {
        if (!hovered.current && !root.current?.contains(document.activeElement))
          setShown(false);
      }, 1600);
      dimTimer.current = setTimeout(() => {
        if (!hovered.current && !root.current?.contains(document.activeElement))
          setIdleDim(true);
      }, 3000);
    }
  };

  useEffect(() => {
    if (tool || dock.pinned) {
      setShown(true);
      setIdleDim(false);
    }
    schedule();
    return cancel;
  }, [tool, dock.pinned]);

  useEffect(() => {
    if (!tool) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        onSelect(undefined);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [tool, onSelect]);

  const expanded = shown || dock.pinned || !!tool;
  const vertical = dock.edge === 'left' || dock.edge === 'right';
  const identityLabel = deviceLabel || targetId || '';

  const toggleExpanded = () => {
    if (expanded) {
      if (tool) onSelect(undefined);
      if (dock.pinned) dock.setPinned(false);
      setShown(false);
    } else {
      setIdleDim(false);
      setShown(true);
    }
  };
  const toggleExpandedRef = useRef(toggleExpanded);
  toggleExpandedRef.current = toggleExpanded;

  // Global hotkey Ctrl+Alt+Shift toggles Control Island cleanly
  useEffect(() => {
    if (!active) return;
    const onGlobalKey = (event: KeyboardEvent) => {
      if (
        !event.repeat &&
        event.ctrlKey &&
        event.altKey &&
        event.shiftKey &&
        !event.getModifierState?.('AltGraph') &&
        ['Shift', 'Control', 'Alt'].includes(event.key)
      ) {
        toggleExpandedRef.current();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [active]);

  const button = (
    label: string,
    icon: React.ReactNode,
    click: () => void,
    selected = false,
    disabled = false,
    extra?: React.ReactNode,
    extraClass?: string,
  ) => (
    <button
      type="button"
      className={
        extraClass
          ? `${styles.toolbarIconBtn} ${extraClass}`
          : styles.toolbarIconBtn
      }
      title={label}
      aria-label={label}
      aria-pressed={selected}
      disabled={disabled}
      onClick={click}
    >
      {icon}
      {extra}
    </button>
  );

  const expandChevron =
    dock.edge === 'left' ? (
      <RightOutlined />
    ) : dock.edge === 'right' ? (
      <LeftOutlined />
    ) : (
      <DownOutlined />
    );

  const telemetrySuffix =
    rttMs !== undefined || fps !== undefined
      ? [
          rttMs !== undefined ? `${rttMs}ms` : '',
          fps !== undefined ? `${Math.round(fps)}fps` : '',
        ]
          .filter(Boolean)
          .join(' · ')
      : '';
  const cameraStatusLabel =
    cameraStatus !== 'idle'
      ? getFloatingCameraStatusLabel(cameraStatus, text)
      : '';
  const cameraChipTone =
    cameraStatus === 'live'
      ? 'success'
      : cameraStatus === 'awaitingAuth'
        ? 'warning'
        : 'info';
  const cameraDotTone =
    cameraStatus === 'awaitingAuth'
      ? 'warning'
      : cameraStatus === 'connecting'
        ? 'accent'
        : undefined;

  return (
    <>
      {dock.dragging && dock.snapPreview && (
        <div
          className={styles.snapGuide}
          data-edge={dock.snapPreview}
          aria-hidden="true"
        />
      )}
      <div
        ref={dock.setContainer}
        className={styles.controlIsland}
        style={dock.positionStyle}
        data-session-toolbar
        data-tool-open={!!tool}
        data-expanded={expanded}
        data-dock-edge={dock.edge}
        data-idle-dim={!expanded && idleDim}
        onPointerEnter={() => {
          hovered.current = true;
          cancel();
          setIdleDim(false);
          setShown(true);
        }}
        onPointerLeave={() => {
          hovered.current = false;
          schedule();
        }}
        onFocusCapture={() => {
          cancel();
          setIdleDim(false);
          setShown(true);
        }}
        onBlurCapture={schedule}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Escape') {
            e.stopPropagation();
            onSelect(undefined);
            handle.current?.focus({ preventScroll: true });
            if (!dock.pinned) setShown(false);
          }
          const navKeys = vertical
            ? ['ArrowDown', 'ArrowUp', 'Home', 'End']
            : ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
          const toolbarEl = (e.target as Element).closest('[role="toolbar"]');
          if (navKeys.includes(e.key) && toolbarEl) {
            const items = Array.from(
              toolbarEl.querySelectorAll<HTMLButtonElement>(
                'button:not(:disabled)',
              ),
            );
            const index = items.indexOf(e.target as HTMLButtonElement);
            const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown';
            items[
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? items.length - 1
                  : (index + (forward ? 1 : items.length - 1)) % items.length
            ]?.focus();
            e.preventDefault();
          }
        }}
      >
        <div className={styles.islandPill}>
          <button
            type="button"
            className={styles.islandDragGrip}
            aria-label={text('dockDragHandle', 'Drag to move or dock toolbar')}
            title={text('dockDragHandle', 'Drag to move or dock toolbar')}
            {...dock.dragHandlers}
          >
            <HolderOutlined />
          </button>
          {identityLabel && (
            <span className={styles.islandIdentity} title={identityLabel}>
              <span
                className={styles.tabDot}
                data-state={connected ? 'connected' : 'connecting'}
              />
              <span>{identityLabel}</span>
            </span>
          )}
          {hudTransport && (
            <button
              type="button"
              className={styles.islandTransportBtn}
              data-transport={hudTransport.tone}
              aria-pressed={qualityOpen}
              aria-label={`${text('connectionRoute', 'Connection')}: ${hudTransport.label}`}
              title={hudTransport.title}
              onClick={onQuality}
            >
              {hudTransport.tone === 'webrtc' ? (
                <ThunderboltOutlined />
              ) : (
                <SwapOutlined />
              )}
              <span>
                {telemetrySuffix
                  ? `${hudTransport.label} · ${telemetrySuffix}`
                  : hudTransport.label}
              </span>
            </button>
          )}
          {connected && recording && (
            <button
              type="button"
              className={styles.islandMicroChip}
              data-tone="danger"
              title={text('recordStop', 'Stop recording')}
              onClick={onRecord}
            >
              <i className={styles.tabRecDot} />
              <span>{formatDuration(recordSeconds)}</span>
            </button>
          )}
          {connected && callActive && (
            <button
              type="button"
              className={styles.islandMicroChip}
              data-tone="success"
              title={text('voiceCall', 'Voice call')}
              onClick={onCall}
            >
              <PhoneOutlined />
              <span>{text('callActive', 'Call active')}</span>
            </button>
          )}
          {connected && cameraStatus !== 'idle' && (
            <span
              className={styles.islandCameraGroup}
              data-camera-pill
              data-camera-status={cameraStatus}
            >
              <button
                type="button"
                className={styles.islandMicroChip}
                data-tone={cameraChipTone}
                aria-label={`${cameraStatusLabel} · ${text('floatingCameraRestore', 'Show camera window')}`}
                title={`${cameraStatusLabel} · ${text('floatingCameraRestore', 'Show camera window')}`}
                onClick={onShowCamera ?? onCamera}
              >
                <WebcamIcon />
                <span>{cameraStatusLabel}</span>
              </button>
              {onDisconnectCamera && (
                <button
                  type="button"
                  className={`${styles.islandMicroChip} ${styles.islandMicroChipClose}`}
                  data-tone={cameraChipTone}
                  aria-label={text(
                    'floatingCameraDisconnect',
                    'Disconnect camera',
                  )}
                  title={text('floatingCameraDisconnect', 'Disconnect camera')}
                  onClick={onDisconnectCamera}
                >
                  <DisconnectOutlined />
                </button>
              )}
            </span>
          )}
          <span
            className={styles.srOnly}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-camera-live-status
          >
            {active && connected && !cameraOpen && cameraStatusLabel
              ? cameraStatusLabel
              : ''}
          </span>
          {connected && privacyMode && (
            <span
              className={styles.islandMicroChip}
              title={text('privacyMode', 'Privacy mode')}
            >
              <EyeInvisibleOutlined />
              <span>{text('privacyModeShort', 'Privacy')}</span>
            </span>
          )}
          {connected && readOnly && (
            <span
              className={styles.islandMicroChip}
              role="status"
              title={text('viewOnlyMode', 'View only')}
            >
              <EyeOutlined />
              <span>{text('viewOnlyMode', 'View only')}</span>
            </span>
          )}
          {legacyNotice}
          {fileLegacyNotice}
          {hasNotices && onToggleNotices && (
            <button
              type="button"
              className={styles.islandMicroChip}
              data-tone={noticeHasError ? 'danger' : 'info'}
              aria-label={text('sessionAlerts', 'Session notices')}
              aria-expanded={noticesOpen}
              aria-controls={noticesId}
              onClick={onToggleNotices}
            >
              <SafetyCertificateOutlined />
              {noticeLabel && <span>{noticeLabel}</span>}
            </button>
          )}
          <button
            ref={handle}
            className={styles.islandExpandBtn}
            type="button"
            aria-label={text('openTools', 'Show session menu')}
            aria-expanded={expanded}
            aria-controls={toolbarButtonsId}
            onClick={() => {
              if (dock.consumeJustDragged()) return;
              toggleExpanded();
            }}
          >
            {expandChevron}
            {busy && <i className={styles.toolbarDot} data-tone="accent" />}
          </button>
        </div>

        <div className={styles.toolbarShell} hidden={!expanded}>
          <div
            id={toolbarButtonsId}
            className={styles.toolbarButtons}
            role="toolbar"
            aria-label={text('sessionMenu', 'Session menu')}
          >
            {button(
              text(
                dock.pinned ? 'unpinMenu' : 'pinMenu',
                dock.pinned ? 'Unpin menu' : 'Pin menu',
              ),
              dock.pinned ? <PushpinFilled /> : <PushpinOutlined />,
              () => dock.setPinned(!dock.pinned),
              dock.pinned,
            )}

            {connected &&
              displays &&
              displays.length > 1 &&
              onSelectDisplay && (
                <fieldset
                  className={styles.monitorSwitchGroup}
                  aria-label={text('display', 'Monitor')}
                >
                  {displays.map((item, idx) => (
                    <button
                      key={item.name || `${item.x}:${item.y}:${idx}`}
                      type="button"
                      aria-pressed={selectedDisplay === idx}
                      title={`${text('display', 'Monitor')} ${idx + 1}${item.name ? ` · ${item.name}` : ''}`}
                      onClick={() => onSelectDisplay(idx)}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </fieldset>
              )}

            <span className={styles.toolbarSeparator} />

            <button
              type="button"
              className={styles.toolbarModeBtn}
              data-readonly={readOnly}
              title={text('sessionOptions', 'Session')}
              aria-label={text('sessionOptions', 'Session')}
              aria-pressed={tool === 'session'}
              disabled={!connected}
              onClick={() =>
                onSelect(tool === 'session' ? undefined : 'session')
              }
            >
              <SafetyCertificateOutlined />
              <span>
                {text(
                  readOnly ? 'viewOnlyMode' : 'controlMode',
                  readOnly ? 'View only' : 'Control',
                )}
              </span>
            </button>

            {button(
              text('displayOptions', 'Display'),
              <DesktopOutlined />,
              () => onSelect(tool === 'display' ? undefined : 'display'),
              tool === 'display',
              !connected,
            )}
            {button(
              text('toolInput', 'Keyboard and mouse'),
              <KeyboardIcon />,
              () => onSelect(tool === 'input' ? undefined : 'input'),
              tool === 'input',
              !connected,
            )}
            {button(
              text('toolClipboard', 'Clipboard'),
              <CopyOutlined />,
              () => onSelect(tool === 'clipboard' ? undefined : 'clipboard'),
              tool === 'clipboard',
              !connected,
            )}
            {button(
              text('files', 'File transfer'),
              <FolderOpenOutlined />,
              onFiles,
              fileOpen,
              !connected || !fileAllowed,
              busy && <i className={styles.toolbarDot} data-tone="accent" />,
            )}
            {button(
              text('toolAudio', 'Audio'),
              <SoundOutlined />,
              () => onSelect(tool === 'audio' ? undefined : 'audio'),
              tool === 'audio',
              !connected,
              audio && (
                <i
                  className={styles.toolbarDot}
                  title={text('activeAudio', 'Audio playing')}
                />
              ),
            )}
            {onScreenshot &&
              button(
                text('takeScreenshot', 'Take screenshot'),
                <CameraOutlined />,
                () => {
                  onSelect(undefined);
                  onScreenshot();
                },
                false,
                !connected,
              )}
            {onCamera &&
              button(
                text('floatingCamera', 'Remote camera'),
                <WebcamIcon />,
                onCamera,
                cameraOpen,
                !connected,
                cameraStatus !== 'idle' && (
                  <i
                    className={styles.toolbarDot}
                    data-tone={cameraDotTone}
                    title={cameraStatusLabel}
                  />
                ),
              )}
            {button(
              text('qualityMonitor', 'Quality monitor'),
              <LineChartOutlined />,
              () => {
                onSelect(undefined);
                onQuality();
              },
              qualityOpen,
              !connected,
            )}
            {onChat &&
              button(
                text('chat', 'Chat'),
                <MessageOutlined />,
                () => {
                  onSelect(undefined);
                  onChat();
                },
                chatOpen,
                !connected,
                unread > 0 && <b className={styles.toolbarUnread}>{unread}</b>,
              )}
            {onCall &&
              button(
                text('voiceCall', 'Voice call'),
                <PhoneOutlined />,
                () => {
                  onSelect(undefined);
                  onCall();
                },
                callOpen,
                !connected,
                callActive && (
                  <i
                    className={styles.toolbarDot}
                    title={text('callActive', 'Call active')}
                  />
                ),
              )}
            {onRecord &&
              button(
                text(
                  recording ? 'recordStop' : 'recordStart',
                  recording ? 'Stop recording' : 'Record screen',
                ),
                recording ? <StopOutlined /> : <VideoCameraOutlined />,
                () => {
                  onSelect(undefined);
                  onRecord();
                },
                recording,
                !connected || !recordingAllowed || recordPreparing,
                recordPhase !== 'idle' && (
                  <i
                    className={styles.toolbarDot}
                    data-tone={recording ? 'danger' : 'accent'}
                    data-recording={recording}
                    title={
                      recordPhase === 'recording'
                        ? text('recording', 'Recording')
                        : recordPhase === 'choosing'
                          ? text(
                              'recordChoosing',
                              'Choose a recording save location…',
                            )
                          : recordPhase === 'stopping'
                            ? text('recordStopping', 'Stopping recording…')
                            : text('recordSaving', 'Saving recording…')
                    }
                  />
                ),
              )}

            <span className={styles.toolbarSeparator} />

            {onNewSession &&
              button(
                text('newSessionTab', 'New session'),
                <PlusOutlined />,
                () => {
                  onSelect(undefined);
                  onNewSession();
                },
                false,
                false,
              )}

            {button(
              text(
                fullscreen ? 'exitFullscreen' : 'fullscreen',
                fullscreen ? 'Exit fullscreen' : 'Fullscreen',
              ),
              fullscreen ? <CompressOutlined /> : <ExpandOutlined />,
              onFullscreen,
            )}

            {button(
              text('disconnect', 'Disconnect'),
              <DisconnectOutlined />,
              onDisconnect,
              false,
              false,
              undefined,
              styles.toolbarDisconnect,
            )}
          </div>

          <div className={styles.toolbarPopover} hidden={!tool}>
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
