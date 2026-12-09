import type { SessionState } from '@/features/web-client/core/session';
import type { WebRtcRouteInfo } from '@/features/web-client/worker/webrtc-bridge';

export { formatBytes, formatDuration } from './components/explorer-format';
export { detectOsKind, type OsKind } from './components/OsBadge';
export type { IslandDockEdge } from './use-island-dock';
export type { RecentDeviceEntry } from './use-recent-devices';

export type TextFn = (
  key: string,
  fallback: string,
  values?: Record<string, string | number>,
) => string;

export type ToolName =
  | 'session'
  | 'display'
  | 'input'
  | 'clipboard'
  | 'audio'
  | 'notices';

export type SessionMode = 'desktop' | 'camera';

export type FloatingCameraStatus =
  | 'idle'
  | 'connecting'
  | 'awaitingAuth'
  | 'live';

export function getFloatingCameraStatusLabel(
  status: Exclude<FloatingCameraStatus, 'idle'>,
  text: TextFn,
): string {
  if (status === 'live') {
    return text('floatingCameraLive', 'Camera live');
  }
  if (status === 'awaitingAuth') {
    return text('floatingCameraAwaitingAuth', 'Camera awaiting auth');
  }
  return text('floatingCameraConnecting', 'Camera connecting');
}

export interface SessionTab {
  key: string;
  targetId: string;
  deviceName?: string;
  os?: string;
  createdAt: number;
  forceRelay?: boolean;
  mode?: SessionMode;
  canViewCamera?: boolean;
  /** Primary tab slot reuses the pre-warmed worker created on page mount. */
  isPrimary?: boolean;
  /** Incrementing nonce to force reconnect in place when retrying. */
  attempt?: number;
}

export interface SessionTabSummary {
  state: SessionState;
  connected: boolean;
  displayReady: boolean;
  deviceName?: string;
  platform?: string;
  transport?: 'webrtc' | 'relay';
  webrtcRoute?: WebRtcRouteInfo;
  rttMs?: number;
  fps?: number;
  unread: number;
  recording: boolean;
  recordSeconds: number;
  callActive: boolean;
  readOnly: boolean;
  privacyMode: boolean;
  hasError: boolean;
  reconnecting?: boolean;
  cameraStatus?: FloatingCameraStatus;
}

export function isSessionSummaryActive(summary?: SessionTabSummary): boolean {
  return (
    !!summary &&
    (!!summary.reconnecting ||
      !['idle', 'closed', 'failed'].includes(summary.state))
  );
}

export const MAX_CONCURRENT_TABS = 8;
