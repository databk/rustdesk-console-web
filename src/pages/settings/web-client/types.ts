import type { NodeTone, ServerMode } from './helpers';

export interface FormDraft {
  enabled: boolean;
  webrtcEnabled: boolean;
  iceServers: string;
  serverMode: ServerMode;
  customOrigins: string[];
  idServerUrl: string;
  relayServerUrl: string;
  serverPublicKey: string;
}

export const EMPTY_DRAFT: FormDraft = {
  enabled: false,
  webrtcEnabled: false,
  iceServers: '',
  serverMode: 'external',
  customOrigins: [],
  idServerUrl: '',
  relayServerUrl: '',
  serverPublicKey: '',
};

export interface EffectiveServers {
  idServerUrl: string;
  relayServerUrl: string;
  serverPublicKey: string;
}

export interface HelpContent {
  title: string;
  lines: string[];
}

export interface TopologyNodeStatuses {
  browser: NodeTone;
  browserSub: string;
  console: NodeTone;
  consoleSub: string;
  gateway: NodeTone;
  gatewayChip: string;
  hbbsEdge: NodeTone;
  hbbsNode: NodeTone;
  hbbsSub: string;
  hbbsUrlLabel: string;
  hbbsUrlFull: string;
  hbbr: NodeTone;
  hbbrNode: NodeTone;
  hbbrSub: string;
  hbbrUrlLabel: string;
  hbbrUrlFull: string;
  peer: NodeTone;
  peerTitle: string;
  peerSub: string;
}

export interface DeviceOption {
  value: string;
  label: string;
}
