import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PROFILE,
  analyzeWaterfall,
  calculateBdp,
  calculateMtuFragmentationLossPct,
  computeJitterMs,
  gradeBufferbloat,
  recommendedMtuForCarrier,
  sanitizeCsvCell,
} from './tetherMath';
import { generateOptimizationScript } from './scriptGenerator';

test('analyzeWaterfall models the 500 -> 250 Mbps hotspot drop accurately', () => {
  const result = analyzeWaterfall(DEFAULT_PROFILE);
  assert.equal(result.baselineMbps, 500);
  assert.equal(result.achievedMbps, 250);
  assert.equal(result.totalGapMbps, 250);
  assert.equal(result.efficiencyPct, 50);
  assert.ok(result.stages.length === 4);

  // Sum of losses equals total gap
  const totalLoss = result.stages.reduce((acc, s) => acc + s.lossMbps, 0);
  assert.ok(Math.abs(totalLoss - result.totalGapMbps) <= 2, `Expected loss sum ~${result.totalGapMbps}, got ${totalLoss}`);

  // Switching to USB-C 1GbE should project higher throughput than 5 GHz 40 MHz Wi-Fi
  assert.ok(result.projectedWithEthernetMbps > result.projectedAfterTuningMbps);
  assert.ok(result.projectedWithEthernetMbps >= 450);
});

test('USB 2.0 RNDIS ceiling is lower than 5 GHz 40 MHz Wi-Fi ceiling', () => {
  const wifi = analyzeWaterfall({ ...DEFAULT_PROFILE, linkMode: 'wifi_5_40', laptopMeasuredMbps: 245 });
  const usb2 = analyzeWaterfall({ ...DEFAULT_PROFILE, linkMode: 'usb2_rndis', laptopMeasuredMbps: 195 });
  assert.ok(usb2.effectiveCeilingMbps < wifi.effectiveCeilingMbps);
});

test('calculateBdp returns exact 500 Mbps @ 40 ms BDP and valid RFC 1323 window shift', () => {
  const bdp = calculateBdp(500, 40, 1500, 'cgnat_464xlat');
  // 500e6 * 0.04 / 8 = 2,500,000 bytes
  assert.equal(bdp.bdpBytes, 2_500_000);
  assert.equal(bdp.recommendedMtu, 1400);
  assert.equal(bdp.recommendedMssIpv4, 1360);
  assert.equal(bdp.recommendedMssIpv6, 1340);
  assert.ok(bdp.recommendedSocketBufferBytes >= bdp.bdpBytes * 2);
  assert.ok(65535 * Math.pow(2, bdp.windowScaleShift) >= bdp.recommendedSocketBufferBytes);
  assert.ok(bdp.fragmentationLossPct > 0);
});

test('recommendedMtuForCarrier and fragmentation loss handle safe values', () => {
  assert.equal(recommendedMtuForCarrier('standard_5g'), 1420);
  assert.equal(recommendedMtuForCarrier('cgnat_464xlat'), 1400);
  assert.equal(recommendedMtuForCarrier('vpn_wrapped'), 1360);
  assert.equal(calculateMtuFragmentationLossPct(1400, 'cgnat_464xlat'), 0);
  assert.equal(calculateMtuFragmentationLossPct(1360, 'vpn_wrapped'), 0);
  assert.ok(calculateMtuFragmentationLossPct(1500, 'vpn_wrapped') > calculateMtuFragmentationLossPct(1500, 'standard_5g'));
});

test('bufferbloat grading and jitter calculations', () => {
  assert.equal(gradeBufferbloat(8), 'A');
  assert.equal(gradeBufferbloat(25), 'B');
  assert.equal(gradeBufferbloat(55), 'C');
  assert.equal(gradeBufferbloat(95), 'D');
  assert.equal(gradeBufferbloat(150), 'F');
  assert.equal(computeJitterMs([30, 34, 32, 36]), 3.3);
  assert.equal(computeJitterMs([40]), 0);
});

test('script generator produces tailored Windows, macOS, and Linux scripts with sanitized fields', () => {
  const win = generateOptimizationScript({
    os: 'windows',
    interfaceName: 'Wi-Fi";rm -rf',
    mtu: 1400,
    enableBbrOrAutotuning: true,
    disablePowerSave: true,
    setFastDns: true,
    enableOffloads: true,
    clampMss: false,
    dnsPrimary: '1.1.1.1',
    dnsSecondary: '8.8.8.8',
  });
  assert.equal(win.filename, 'tetherlab-optimize-windows.ps1');
  assert.ok(win.content.includes('mtu=1400'));
  assert.ok(!win.content.includes(';rm'));

  const linux = generateOptimizationScript({
    os: 'linux',
    interfaceName: 'usb0',
    mtu: 1380,
    enableBbrOrAutotuning: true,
    disablePowerSave: false,
    setFastDns: false,
    enableOffloads: true,
    clampMss: true,
    dnsPrimary: '1.1.1.1',
    dnsSecondary: '9.9.9.9',
  });
  assert.ok(linux.content.includes('tcp_congestion_control=bbr'));
  assert.ok(linux.content.includes('--set-mss 1340'));
  assert.ok(linux.content.includes('mtu 1380'));
});

test('sanitizeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(sanitizeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(sanitizeCsvCell('+100'), "'+100");
  assert.equal(sanitizeCsvCell('Wi-Fi, 5G'), '"Wi-Fi, 5G"');
});

test('computePercentile and evaluateSystemHealth diagnose window limits and bufferbloat', async () => {
  const { computePercentile, evaluateSystemHealth } = await import('./tetherMath');
  assert.equal(computePercentile([10, 20, 30, 40, 100], 95), 100);
  assert.equal(computePercentile([10, 20, 30, 40, 100], 50), 30);

  const healthy = evaluateSystemHealth({
    phone5gMbps: 500,
    downloadMbps: 470,
    singleStreamMbps: 410,
    idlePingMs: 25,
    loadedPingMs: 32,
    jitterMs: 3.1,
  });
  assert.equal(healthy.rating, 'Optimal');
  assert.equal(healthy.windowLimited, false);
  assert.equal(healthy.bufferbloatFlag, false);

  const choked = evaluateSystemHealth({
    phone5gMbps: 500,
    downloadMbps: 220,
    singleStreamMbps: 95,
    idlePingMs: 35,
    loadedPingMs: 120,
    jitterMs: 19.5,
  });
  assert.ok(choked.windowLimited);
  assert.ok(choked.bufferbloatFlag);
  assert.ok(choked.jitterFlag);
  assert.ok(choked.score < 60);
});

test('calculateGuidedProjection unlocks relays and boosts projected throughput', async () => {
  const { calculateGuidedProjection, generateWindowsBatLauncher, generateGithubReadme } = await import('./guidedFixes');
  const base = calculateGuidedProjection(DEFAULT_PROFILE, []);
  assert.equal(base.completedCount, 0);
  assert.equal(base.relaysUnlocked.rf_band, false);
  assert.equal(base.relaysUnlocked.eth_bypass, false);
  assert.ok(base.nextBestFix !== null);

  const wifiTuned = calculateGuidedProjection(DEFAULT_PROFILE, ['android_5ghz_band', 'win_wifi_power_roam', 'win_oneclick_bat']);
  assert.equal(wifiTuned.relaysUnlocked.rf_band, true);
  assert.equal(wifiTuned.relaysUnlocked.power_save, true);
  assert.equal(wifiTuned.relaysUnlocked.mtu_clamp, true);
  assert.ok(wifiTuned.projectedMbps > base.baseMbps);

  const ethUnlocked = calculateGuidedProjection(DEFAULT_PROFILE, ['hw_eth_1gbe', 'win_oneclick_bat']);
  assert.equal(ethUnlocked.relaysUnlocked.eth_bypass, true);
  assert.ok(ethUnlocked.projectedMbps >= wifiTuned.projectedMbps);

  const bat = generateWindowsBatLauncher('Write-Host "100% OK" & echo test', false);
  assert.equal(bat.filename, 'TetherLab-Boost-Windows.bat');
  assert.ok(bat.content.includes('net session'));
  assert.ok(bat.content.includes('100%% OK'));
  assert.ok(bat.content.includes('^&'));
  assert.ok(generateGithubReadme().includes('# TetherLab'));
});

test('sustained throughput helpers discard warmup, compute stability, and detect throttling', async () => {
  const { computeTrimmedMeanMbps, computeStabilityPct, detectThrottleDropPct } = await import('./tetherMath');

  // Slow-start warmup buckets (12, 40) + steady ~220 Mbps with one outlier spike (480)
  const samples = [12, 40, 205, 218, 222, 220, 225, 219, 221, 480];
  const trimmed = computeTrimmedMeanMbps(samples, 2);
  assert.ok(trimmed >= 210 && trimmed <= 230, `Expected trimmed mean ~220, got ${trimmed}`);

  const stable = computeStabilityPct([30, 80, 220, 218, 222, 221, 219, 220], 2);
  const erratic = computeStabilityPct([30, 80, 60, 260, 90, 280, 70, 240], 2);
  assert.ok(stable > 90, `Expected stable >= 90, got ${stable}`);
  assert.ok(erratic < stable, `Expected erratic (${erratic}) < stable (${stable})`);

  const throttledDrop = detectThrottleDropPct([40, 120, 250, 245, 240, 160, 155, 150], 2);
  assert.ok(throttledDrop > 30, `Expected throttle drop > 30%, got ${throttledDrop}`);

  const noDrop = detectThrottleDropPct([40, 120, 220, 222, 218, 221, 224, 219], 2);
  assert.ok(Math.abs(noDrop) < 5, `Expected near-zero drop, got ${noDrop}`);
});
