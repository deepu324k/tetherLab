import type {
  BdpResult,
  CarrierType,
  LinkModeId,
  LinkModeSpec,
  LinkProfile,
  LossStage,
  SystemHealthVerdict,
  WaterfallAnalysis,
} from './types';

export const LINK_MODES: LinkModeSpec[] = [
  {
    id: 'wifi_24_40',
    label: 'Wi-Fi Hotspot · 2.4 GHz (20/40 MHz)',
    shortLabel: 'Wi-Fi 2.4 GHz',
    category: 'wifi',
    phyRateMbps: 144,
    realTcpCeilingMbps: 72,
    duplexType: 'half',
    typicalOverheadPct: 50,
    addedLatencyMs: 14,
    recommendedMtu: 1420,
    note: 'Congested band with strict airtime sharing; cannot carry fast 5G.',
  },
  {
    id: 'wifi_5_40',
    label: 'Wi-Fi Hotspot · 5 GHz (40 MHz / 1x1)',
    shortLabel: 'Wi-Fi 5 GHz (40 MHz)',
    category: 'wifi',
    phyRateMbps: 433,
    realTcpCeilingMbps: 255,
    duplexType: 'half',
    typicalOverheadPct: 41,
    addedLatencyMs: 6,
    recommendedMtu: 1420,
    note: 'Default phone hotspot mode. Typically cuts fast cellular speeds nearly in half due to half-duplex Wi-Fi and narrow channel.',
  },
  {
    id: 'wifi_5_80_ac',
    label: 'Wi-Fi Hotspot · 5 GHz (80 MHz Wi-Fi 5)',
    shortLabel: 'Wi-Fi 5 (80 MHz)',
    category: 'wifi',
    phyRateMbps: 866,
    realTcpCeilingMbps: 430,
    duplexType: 'half',
    typicalOverheadPct: 46,
    addedLatencyMs: 5,
    recommendedMtu: 1420,
    note: 'Reaches 380–430 Mbps near the phone when 80 MHz channel is free.',
  },
  {
    id: 'wifi_5_80_ax',
    label: 'Wi-Fi Hotspot · 5 GHz (80 MHz Wi-Fi 6)',
    shortLabel: 'Wi-Fi 6 (80 MHz)',
    category: 'wifi',
    phyRateMbps: 1201,
    realTcpCeilingMbps: 560,
    duplexType: 'half',
    typicalOverheadPct: 42,
    addedLatencyMs: 3.5,
    recommendedMtu: 1420,
    note: 'OFDMA and 1024-QAM cut contention; best cable-free path on modern phones.',
  },
  {
    id: 'wifi_6_160_ax',
    label: 'Wi-Fi Hotspot · 6 GHz (160 MHz Wi-Fi 6E/7)',
    shortLabel: 'Wi-Fi 6E (160 MHz)',
    category: 'wifi',
    phyRateMbps: 2402,
    realTcpCeilingMbps: 1180,
    duplexType: 'half',
    typicalOverheadPct: 40,
    addedLatencyMs: 2.5,
    recommendedMtu: 1420,
    note: 'Clean wide spectrum with minimal interference; easily handles high-speed 5G links.',
  },
  {
    id: 'usb2_rndis',
    label: 'USB Tethering · USB 2.0 (RNDIS)',
    shortLabel: 'USB 2.0 RNDIS',
    category: 'usb',
    phyRateMbps: 480,
    realTcpCeilingMbps: 210,
    duplexType: 'half',
    typicalOverheadPct: 56,
    addedLatencyMs: 4.5,
    recommendedMtu: 1420,
    note: 'USB 2.0 bulk framing plus single-thread RNDIS driver overhead caps below 5 GHz hotspot.',
  },
  {
    id: 'usb2_ncm',
    label: 'USB Tethering · USB 2.0 (NCM)',
    shortLabel: 'USB 2.0 NCM',
    category: 'usb',
    phyRateMbps: 480,
    realTcpCeilingMbps: 285,
    duplexType: 'half',
    typicalOverheadPct: 41,
    addedLatencyMs: 3,
    recommendedMtu: 1420,
    note: 'NCM aggregates frames better than RNDIS but remains physically capped by USB 2.0.',
  },
  {
    id: 'usb3_ncm',
    label: 'USB Tethering · USB 3.x (NCM / 5–10 Gbps)',
    shortLabel: 'USB 3.x NCM',
    category: 'usb',
    phyRateMbps: 5000,
    realTcpCeilingMbps: 1400,
    duplexType: 'full',
    typicalOverheadPct: 18,
    addedLatencyMs: 1.5,
    recommendedMtu: 1420,
    note: 'Requires both phone USB 3.x controller and a certified USB 3 data cable.',
  },
  {
    id: 'eth_1g',
    label: 'Ethernet Tethering · USB-C 1GbE Adapter',
    shortLabel: 'USB-C 1GbE',
    category: 'ethernet',
    phyRateMbps: 1000,
    realTcpCeilingMbps: 935,
    duplexType: 'full',
    typicalOverheadPct: 6.5,
    addedLatencyMs: 0.7,
    recommendedMtu: 1420,
    note: 'Full-duplex dedicated wire. Bypasses Wi-Fi contention and Windows RNDIS bottleneck.',
  },
  {
    id: 'eth_25g',
    label: 'Ethernet Tethering · USB-C 2.5GbE Adapter',
    shortLabel: 'USB-C 2.5GbE',
    category: 'ethernet',
    phyRateMbps: 2500,
    realTcpCeilingMbps: 2350,
    duplexType: 'full',
    typicalOverheadPct: 6,
    addedLatencyMs: 0.5,
    recommendedMtu: 1420,
    note: 'Maximum headroom for mmWave or carrier-aggregated 5G above 1 Gbps.',
  },
];

export const DEFAULT_PROFILE: LinkProfile = {
  phone5gMbps: 500,
  laptopMeasuredMbps: 250,
  rttMs: 38,
  linkMode: 'wifi_5_40',
  laptopOs: 'windows',
  phonePlatform: 'android',
  cableRating: 'usb2_charge',
  carrierType: 'cgnat_464xlat',
  currentMtu: 1500,
  wifiPowerSave: true,
  hotspotBandsSupported: '5ghz',
  symptoms:
    'Laptop gets much slower speeds over Wi-Fi hotspot and USB tethering than the phone gets directly.',
};

export function getLinkMode(id: LinkModeId): LinkModeSpec {
  return LINK_MODES.find((m) => m.id === id) ?? LINK_MODES[1];
}

export function recommendedMtuForCarrier(carrierType: CarrierType): number {
  switch (carrierType) {
    case 'vpn_wrapped':
      return 1360;
    case 'cgnat_464xlat':
      return 1400;
    case 'standard_5g':
    default:
      return 1420;
  }
}

export function calculateMtuFragmentationLossPct(
  currentMtu: number,
  carrierType: CarrierType
): number {
  const safeMtu = recommendedMtuForCarrier(carrierType);
  if (currentMtu <= safeMtu) return 0;
  const excessBytes = currentMtu - safeMtu;
  // Fragmentation overhead grows sharply once packets split across the 5G GTP-U/464XLAT hop
  const pct = 4 + (excessBytes / safeMtu) * 180;
  return Math.min(28, Number(pct.toFixed(1)));
}

export function calculateBdp(
  bandwidthMbps: number,
  rttMs: number,
  currentMtu: number,
  carrierType: CarrierType
): BdpResult {
  const safeBw = Math.max(1, bandwidthMbps);
  const safeRtt = Math.max(1, rttMs);
  const bdpBytes = Math.round((safeBw * 1_000_000 * (safeRtt / 1000)) / 8);
  const bdpKiB = Number((bdpBytes / 1024).toFixed(1));
  const bdpMiB = Number((bdpBytes / (1024 * 1024)).toFixed(2));

  // Recommend 2x BDP rounded up to nearest MiB, clamped to 4 MiB..64 MiB for burst headroom
  const targetBytes = Math.max(4 * 1024 * 1024, bdpBytes * 2);
  const mibAligned = Math.ceil(targetBytes / (1024 * 1024)) * 1024 * 1024;
  const recommendedSocketBufferBytes = Math.min(64 * 1024 * 1024, mibAligned);

  // RFC 1323 window scale: 65535 * 2^shift >= bdpBytes
  let windowScaleShift = 0;
  while (65535 * Math.pow(2, windowScaleShift) < recommendedSocketBufferBytes && windowScaleShift < 14) {
    windowScaleShift += 1;
  }

  const recommendedMtu = recommendedMtuForCarrier(carrierType);
  const recommendedMssIpv4 = recommendedMtu - 40;
  const recommendedMssIpv6 = recommendedMtu - 60;
  const fragmentationLossPct = calculateMtuFragmentationLossPct(currentMtu, carrierType);
  const packetsPerSecond = Math.round((safeBw * 1_000_000) / (recommendedMtu * 8));

  return {
    bandwidthMbps: safeBw,
    rttMs: safeRtt,
    bdpBytes,
    bdpKiB,
    bdpMiB,
    recommendedSocketBufferBytes,
    windowScaleShift,
    recommendedMtu,
    recommendedMssIpv4,
    recommendedMssIpv6,
    fragmentationLossPct,
    packetsPerSecond,
  };
}

export function analyzeWaterfall(profile: LinkProfile): WaterfallAnalysis {
  const baselineMbps = Math.max(10, profile.phone5gMbps);
  const achievedMbps = Math.max(0, Math.min(baselineMbps, profile.laptopMeasuredMbps));
  const totalGapMbps = Number(Math.max(0, baselineMbps - achievedMbps).toFixed(1));
  const efficiencyPct = Number(((achievedMbps / baselineMbps) * 100).toFixed(1));
  const mode = getLinkMode(profile.linkMode);

  // Stage 1: Hard PHY/protocol ceiling of the phone-to-laptop hop
  const linkCeilingLoss = Math.max(0, baselineMbps - mode.realTcpCeilingMbps);
  const afterLink = baselineMbps - linkCeilingLoss;

  // Stage 2: MTU mismatch / 464XLAT fragmentation overhead
  const fragPct = calculateMtuFragmentationLossPct(profile.currentMtu, profile.carrierType);
  const maxRemainingGap = Math.max(0, afterLink - achievedMbps);
  const mtuLoss = Math.min(maxRemainingGap, Math.round((afterLink * fragPct) / 100));
  const afterMtu = afterLink - mtuLoss;

  // Stage 3: Wi-Fi power save / driver interrupt & single-stream TCP window loss
  const remainingAfterMtu = Math.max(0, afterMtu - achievedMbps);
  let osDriverFactor = 0.06;
  if (mode.category === 'wifi' && profile.wifiPowerSave) osDriverFactor += 0.14;
  if (mode.id === 'usb2_rndis' && profile.laptopOs === 'windows') osDriverFactor += 0.12;
  if (profile.rttMs > 45) osDriverFactor += 0.08;
  const driverLoss = Math.min(remainingAfterMtu, Math.round(afterMtu * osDriverFactor));
  const afterDriver = afterMtu - driverLoss;

  // Stage 4: Residual unexplained loss (likely carrier hotspot QCI / TTL throttle or RF interference)
  const residualLoss = Math.max(0, Number((afterDriver - achievedMbps).toFixed(1)));

  const buildStage = (
    id: string,
    label: string,
    lossMbps: number,
    remainingMbps: number,
    explanation: string,
    actionable: boolean
  ): LossStage => {
    const sharePct = totalGapMbps > 0 ? Number(((lossMbps / totalGapMbps) * 100).toFixed(1)) : 0;
    const severity =
      lossMbps >= baselineMbps * 0.2 ? 'critical' : lossMbps >= baselineMbps * 0.07 ? 'warning' : 'nominal';
    return {
      id,
      label,
      lossMbps: Number(lossMbps.toFixed(1)),
      remainingMbps: Number(remainingMbps.toFixed(1)),
      sharePct,
      explanation,
      actionable,
      severity,
    };
  };

  const stages: LossStage[] = [
    buildStage(
      'link_ceiling',
      mode.category === 'wifi'
        ? 'Wi-Fi half-duplex & channel ceiling'
        : mode.category === 'usb'
        ? 'USB PHY & framing overhead'
        : 'Ethernet wire framing',
      linkCeilingLoss,
      afterLink,
      mode.note,
      linkCeilingLoss > 10
    ),
    buildStage(
      'mtu_frag',
      'MTU / 464XLAT fragmentation',
      mtuLoss,
      afterMtu,
      fragPct > 0
        ? `Current MTU (${profile.currentMtu} B) exceeds safe ${recommendedMtuForCarrier(profile.carrierType)} B carrier hop.`
        : `MTU (${profile.currentMtu} B) fits inside carrier encapsulation with zero fragmentation.`,
      fragPct > 0
    ),
    buildStage(
      'os_driver',
      mode.category === 'wifi' && profile.wifiPowerSave
        ? 'Wi-Fi power-save & TCP buffer lag'
        : 'Driver offload & TCP window lag',
      driverLoss,
      afterDriver,
      mode.category === 'wifi' && profile.wifiPowerSave
        ? 'Laptop Wi-Fi NIC power saving and un-tuned TCP receive buffers throttle bursts.'
        : 'Default TCP auto-tuning and single-thread tether driver limit high-BDP bursts.',
      driverLoss > 5
    ),
    buildStage(
      'carrier_residual',
      'Carrier QCI / TTL or RF interference',
      residualLoss,
      achievedMbps,
      residualLoss > 35
        ? 'Large unexplained drop even after link and MTU math — check carrier hotspot throttle or phone thermal throttling.'
        : 'Minor ambient variance from local radio noise or phone NAT forwarding CPU.',
      residualLoss > 20
    ),
  ];

  // Pick the largest stage as primary bottleneck
  const dominant = [...stages].sort((a, b) => b.lossMbps - a.lossMbps)[0];
  const recommendedMode =
    profile.phone5gMbps > 900 ? getLinkMode('eth_25g') : getLinkMode('eth_1g');

  // Projected recovery if user applies OS/MTU/power-save tweaks on CURRENT link mode
  const recoverableOnCurrent = Math.round(mtuLoss * 0.85 + driverLoss * 0.78);
  const projectedAfterTuningMbps = Math.min(
    Math.min(baselineMbps, mode.realTcpCeilingMbps),
    Math.round(achievedMbps + recoverableOnCurrent)
  );

  // Projected throughput when switching to USB-C 1GbE/2.5GbE Ethernet Tethering + tuning
  const projectedWithEthernetMbps = Math.min(
    recommendedMode.realTcpCeilingMbps,
    Math.round(baselineMbps * (residualLoss > 60 ? 0.82 : 0.94))
  );

  return {
    baselineMbps,
    achievedMbps,
    totalGapMbps,
    efficiencyPct,
    effectiveCeilingMbps: mode.realTcpCeilingMbps,
    projectedAfterTuningMbps,
    projectedWithEthernetMbps,
    primaryBottleneck: {
      title:
        totalGapMbps <= baselineMbps * 0.08
          ? 'Near-native 5G throughput achieved'
          : dominant.label,
      detail:
        totalGapMbps <= baselineMbps * 0.08
          ? 'Your laptop is capturing over 92% of the phone’s direct 5G speed.'
          : dominant.explanation,
      severity:
        totalGapMbps <= baselineMbps * 0.08 ? 'nominal' : dominant.severity,
    },
    stages,
    recommendedMode,
  };
}

export function gradeBufferbloat(deltaMs: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  if (deltaMs <= 10) return 'A';
  if (deltaMs <= 30) return 'B';
  if (deltaMs <= 60) return 'C';
  if (deltaMs <= 120) return 'D';
  return 'F';
}

export function computeJitterMs(samples: number[]): number {
  if (samples.length < 2) return 0;
  let sumDiff = 0;
  for (let i = 1; i < samples.length; i += 1) {
    sumDiff += Math.abs(samples[i] - samples[i - 1]);
  }
  return Number((sumDiff / (samples.length - 1)).toFixed(1));
}

export function computePercentile(samples: number[], percentile: number): number {
  if (samples.length === 0) return 0;
  const sorted = [...samples].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((percentile / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(1));
}

export function evaluateSystemHealth(input: {
  phone5gMbps: number;
  downloadMbps: number;
  singleStreamMbps: number;
  idlePingMs: number;
  loadedPingMs: number;
  jitterMs: number;
}): SystemHealthVerdict {
  const ratio =
    input.downloadMbps > 0 ? Number((input.singleStreamMbps / input.downloadMbps).toFixed(2)) : 1;
  const deltaMs = Math.max(0, input.loadedPingMs - input.idlePingMs);
  const capturePct = input.phone5gMbps > 0 ? (input.downloadMbps / input.phone5gMbps) * 100 : 100;

  const windowLimited = ratio < 0.65 && input.downloadMbps > 40;
  const bufferbloatFlag = deltaMs > 30;
  const jitterFlag = input.jitterMs > 12;

  let score = 100;
  if (capturePct < 85) score -= Math.min(40, Math.round((85 - capturePct) * 0.75));
  if (windowLimited) score -= 18;
  if (bufferbloatFlag) score -= Math.min(25, Math.round((deltaMs - 30) * 0.35));
  if (jitterFlag) score -= Math.min(12, Math.round((input.jitterMs - 12) * 0.5));
  score = Math.max(15, Math.min(100, score));

  const findings: SystemHealthVerdict['findings'] = [];

  if (capturePct >= 85) {
    findings.push({
      title: 'Throughput capture near target',
      detail: `Measured ${input.downloadMbps} Mbps (${Math.round(capturePct)}% of ${input.phone5gMbps} Mbps reference).`,
      severity: 'nominal',
    });
  } else {
    findings.push({
      title: 'Significant tether throughput loss',
      detail: `Only ${Math.round(capturePct)}% of phone 5G speed reached this device — likely half-duplex Wi-Fi 40 MHz or USB 2.0 RNDIS.`,
      severity: capturePct < 60 ? 'critical' : 'warning',
    });
  }

  if (windowLimited) {
    findings.push({
      title: 'Single-stream TCP window bottleneck detected',
      detail: `Single flow reached ${Math.round(ratio * 100)}% of multi-stream speed (5Gophers / BBR symptom). Enable BBR or widen TCP buffers.`,
      severity: 'warning',
    });
  } else {
    findings.push({
      title: 'Single-stream scaling is healthy',
      detail: `Single flow achieved ${Math.round(ratio * 100)}% of multi-stream capacity.`,
      severity: 'nominal',
    });
  }

  if (bufferbloatFlag) {
    findings.push({
      title: `Loaded latency spiked +${deltaMs.toFixed(1)} ms (Bufferbloat)`,
      detail: 'Matches RFC 8290 drop-tail queuing under load. Use FQ-CoDel / BBR or full-duplex 1GbE Ethernet.',
      severity: deltaMs > 60 ? 'critical' : 'warning',
    });
  } else {
    findings.push({
      title: 'Queue responsiveness is clean',
      detail: `Loaded latency rose only +${deltaMs.toFixed(1)} ms under full download saturation.`,
      severity: 'nominal',
    });
  }

  if (jitterFlag) {
    findings.push({
      title: `Elevated jitter (±${input.jitterMs} ms)`,
      detail: 'Often caused by Wi-Fi power saving, channel contention, or 464XLAT MTU packet splitting.',
      severity: 'warning',
    });
  }

  const rating: SystemHealthVerdict['rating'] =
    score >= 85 ? 'Optimal' : score >= 70 ? 'Good' : score >= 50 ? 'Bottlenecked' : 'Degraded';

  const verdictTitle =
    rating === 'Optimal'
      ? 'End-to-end link is healthy and low-latency'
      : windowLimited
      ? 'TCP window / single-thread tether bottleneck'
      : bufferbloatFlag
      ? 'Bufferbloat degrading latency under load'
      : 'Local Wi-Fi or USB link capping throughput';

  return {
    score,
    rating,
    singleToMultiRatio: ratio,
    windowLimited,
    bufferbloatFlag,
    jitterFlag,
    verdictTitle,
    findings,
  };
}

export function sanitizeCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

/**
 * Computes a realistic sustained throughput matching Ookla/Cloudflare style:
 * discards initial slow-start ramp buckets and trims the lowest 20% and highest 5% outliers.
 */
export function computeTrimmedMeanMbps(samplesMbps: number[], warmupSamples = 2): number {
  const valid = samplesMbps.filter((v) => Number.isFinite(v) && v >= 0);
  if (valid.length === 0) return 0;
  const steady = valid.length > warmupSamples + 2 ? valid.slice(warmupSamples) : valid;
  const sorted = [...steady].sort((a, b) => a - b);
  const trimLow = Math.floor(sorted.length * 0.2);
  const dropTop = sorted.length >= 6 ? Math.max(1, Math.floor(sorted.length * 0.1)) : 0;
  const trimHigh = Math.max(trimLow + 1, sorted.length - dropTop);
  const kept = sorted.slice(trimLow, trimHigh);
  const avg = kept.reduce((acc, v) => acc + v, 0) / kept.length;
  return Number(avg.toFixed(1));
}

/** Returns 0–100 stability score derived from coefficient of variation of steady-state buckets. */
export function computeStabilityPct(samplesMbps: number[], warmupSamples = 2): number {
  const valid = samplesMbps.filter((v) => Number.isFinite(v) && v > 0);
  if (valid.length < 3) return 100;
  const steady = valid.length > warmupSamples + 2 ? valid.slice(warmupSamples) : valid;
  const mean = steady.reduce((acc, v) => acc + v, 0) / steady.length;
  if (mean <= 0) return 0;
  const variance = steady.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / steady.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(10, Math.min(100, Math.round((1 - cv) * 100)));
}

/** Positive number indicates % drop from first half to second half of steady test (thermal/QCI throttle). */
export function detectThrottleDropPct(samplesMbps: number[], warmupSamples = 2): number {
  const valid = samplesMbps.filter((v) => Number.isFinite(v) && v > 0);
  if (valid.length < 6) return 0;
  const steady = valid.length > warmupSamples + 4 ? valid.slice(warmupSamples) : valid;
  const mid = Math.floor(steady.length / 2);
  const firstHalf = steady.slice(0, mid);
  const secondHalf = steady.slice(mid);
  const avg1 = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const avg2 = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
  if (avg1 <= 0) return 0;
  return Number((((avg1 - avg2) / avg1) * 100).toFixed(1));
}

