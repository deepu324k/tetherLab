export type LinkModeId =
  | 'wifi_24_40'
  | 'wifi_5_40'
  | 'wifi_5_80_ac'
  | 'wifi_5_80_ax'
  | 'wifi_6_160_ax'
  | 'usb2_rndis'
  | 'usb2_ncm'
  | 'usb3_ncm'
  | 'eth_1g'
  | 'eth_25g';

export type LaptopOS = 'windows' | 'macos' | 'linux' | 'android';

export type PhonePlatform = 'android' | 'ios';

export type CableRating = 'unknown' | 'usb2_charge' | 'usb3_5g' | 'usb3_10g' | 'cat6_eth';

export type CarrierType = 'standard_5g' | 'cgnat_464xlat' | 'vpn_wrapped';

export interface LinkProfile {
  phone5gMbps: number;
  laptopMeasuredMbps: number;
  rttMs: number;
  linkMode: LinkModeId;
  laptopOs: LaptopOS;
  phonePlatform: PhonePlatform;
  cableRating: CableRating;
  carrierType: CarrierType;
  currentMtu: number;
  wifiPowerSave: boolean;
  hotspotBandsSupported: '2.4ghz' | '5ghz' | '6ghz';
  symptoms: string;
}

export interface LinkModeSpec {
  id: LinkModeId;
  label: string;
  shortLabel: string;
  category: 'wifi' | 'usb' | 'ethernet';
  phyRateMbps: number;
  realTcpCeilingMbps: number;
  duplexType: 'half' | 'full';
  typicalOverheadPct: number;
  addedLatencyMs: number;
  recommendedMtu: number;
  note: string;
}

export interface LossStage {
  id: string;
  label: string;
  lossMbps: number;
  remainingMbps: number;
  sharePct: number;
  explanation: string;
  actionable: boolean;
  severity: 'nominal' | 'warning' | 'critical';
}

export interface WaterfallAnalysis {
  baselineMbps: number;
  achievedMbps: number;
  totalGapMbps: number;
  efficiencyPct: number;
  effectiveCeilingMbps: number;
  projectedAfterTuningMbps: number;
  projectedWithEthernetMbps: number;
  primaryBottleneck: {
    title: string;
    detail: string;
    severity: 'nominal' | 'warning' | 'critical';
  };
  stages: LossStage[];
  recommendedMode: LinkModeSpec;
}

export interface BdpResult {
  bandwidthMbps: number;
  rttMs: number;
  bdpBytes: number;
  bdpKiB: number;
  bdpMiB: number;
  recommendedSocketBufferBytes: number;
  windowScaleShift: number;
  recommendedMtu: number;
  recommendedMssIpv4: number;
  recommendedMssIpv6: number;
  fragmentationLossPct: number;
  packetsPerSecond: number;
}

export interface ScriptOptions {
  os: LaptopOS;
  interfaceName: string;
  mtu: number;
  enableBbrOrAutotuning: boolean;
  disablePowerSave: boolean;
  setFastDns: boolean;
  enableOffloads: boolean;
  clampMss: boolean;
  dnsPrimary: string;
  dnsSecondary: string;
}

export interface GeneratedScript {
  filename: string;
  language: string;
  title: string;
  requiresElevation: string;
  content: string;
  rollbackContent: string;
  steps: string[];
}

export type SpeedTestMode = 'quick' | 'full' | 'rigorous';

export interface ThroughputPoint {
  tSec: number;
  mbps: number;
  phase: 'single' | 'multi' | 'upload';
}

export interface BenchmarkRun {
  id: string;
  timestamp: string;
  label: string;
  linkMode: LinkModeId;
  testMode?: SpeedTestMode;
  downloadMbps: number;
  peakDownloadMbps?: number;
  singleStreamMbps?: number;
  uploadMbps: number;
  peakUploadMbps?: number;
  idlePingMs: number;
  minPingMs?: number;
  p95PingMs?: number;
  p99PingMs?: number;
  loadedPingMs: number;
  jitterMs: number;
  packetLossPct?: number;
  handshakeMs?: number;
  bufferbloatDeltaMs: number;
  bufferbloatGrade: 'A' | 'B' | 'C' | 'D' | 'F';
  bytesTransferred: number;
  streams: number;
  durationSec?: number;
  stabilityPct?: number;
  throttleDropPct?: number;
  throughputSeries?: ThroughputPoint[];
  overallScore?: number;
  verdictTitle?: string;
}

export interface SystemHealthVerdict {
  score: number;
  rating: 'Optimal' | 'Good' | 'Bottlenecked' | 'Degraded';
  singleToMultiRatio: number;
  windowLimited: boolean;
  bufferbloatFlag: boolean;
  jitterFlag: boolean;
  verdictTitle: string;
  findings: { title: string; detail: string; severity: 'nominal' | 'warning' | 'critical' }[];
}

export interface DecisionNoulAnswer {
  type: 'noul';
  noul: number;
  confidence: number;
}

export interface DecisionChoiceAnswer {
  type: 'choice';
  choice: string;
  probabilities: Record<string, number>;
  confidence: number;
}

export interface DecisionScoreAnswer {
  type: 'score';
  score: number;
  legend: Record<string, string>;
  probabilities: Record<string, number>;
  confidence: number;
}

export interface DiagnosisResponse {
  model: string;
  totalInputTokens?: number;
  totalOutputTokens?: number;
  answers: {
    primary_bottleneck?: DecisionChoiceAnswer;
    usb_cable_suspect?: DecisionNoulAnswer;
    carrier_throttle_suspect?: DecisionNoulAnswer;
    hardware_upgrade_needed?: DecisionNoulAnswer;
    throughput_severity?: DecisionScoreAnswer;
    recommended_next_path?: DecisionChoiceAnswer;
  };
}
