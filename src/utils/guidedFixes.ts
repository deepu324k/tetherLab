import type { LinkProfile } from './types';
import { analyzeWaterfall } from './tetherMath';

export type FixPlatform = 'android' | 'iphone' | 'windows';

export type RelayId =
  | 'rf_band'
  | 'power_save'
  | 'dns_fast'
  | 'mtu_clamp'
  | 'usb_cable'
  | 'eth_bypass';

export interface GuidedFixStep {
  id: string;
  platform: FixPlatform;
  title: string;
  whyItHelps: string;
  difficulty: 'Easy · 30s' | 'Easy · 1 min' | 'Hardware · Best';
  estimatedGainMbps: number;
  relayId: RelayId;
  requiresHardware?: boolean;
  steps: string[];
}

export interface GuidedProjection {
  baseMbps: number;
  projectedMbps: number;
  recoveredMbps: number;
  efficiencyPct: number;
  completedCount: number;
  totalCount: number;
  relaysUnlocked: Record<RelayId, boolean>;
  nextBestFix: GuidedFixStep | null;
  plainCulprit: {
    headline: string;
    explanation: string;
    firstMove: string;
  };
}

export interface EngineeringSuggestion {
  id: string;
  tag: string;
  title: string;
  impact: string;
  cost: string;
  detail: string;
}

export const GUIDED_FIXES: GuidedFixStep[] = [
  // Android
  {
    id: 'android_5ghz_band',
    platform: 'android',
    title: 'Switch Hotspot from 2.4 GHz to 5 GHz (or Wi-Fi 6)',
    whyItHelps: 'Stops your phone from choking 5G into a slow, crowded radio lane.',
    difficulty: 'Easy · 30s',
    estimatedGainMbps: 85,
    relayId: 'rf_band',
    steps: [
      'Open Settings on your Android phone.',
      'Tap Connections (or Network & internet) → Mobile Hotspot and Tethering.',
      'Tap Mobile Hotspot → Configure → Band.',
      'Choose 5 GHz preferred (or turn on Wi-Fi 6 / 6 GHz if your phone shows it).',
      'Tap Save, then reconnect your laptop to the hotspot.',
    ],
  },
  {
    id: 'android_power_off',
    platform: 'android',
    title: 'Turn off Hotspot Power Saving & keep phone cool',
    whyItHelps: 'Prevents the phone from throttling 5G and Wi-Fi chips when sharing internet.',
    difficulty: 'Easy · 30s',
    estimatedGainMbps: 30,
    relayId: 'power_save',
    steps: [
      'In Mobile Hotspot settings, turn OFF Power saving mode and Auto turn-off.',
      'Remove thick cases while downloading big files or gaming.',
      'Keep the phone on a cool surface near a window for stronger 5G bars.',
    ],
  },
  {
    id: 'android_usb_cable',
    platform: 'android',
    title: 'Use a real USB 3 data cable (or try Ethernet Tethering)',
    whyItHelps: 'Most charging cables run at USB 2.0 speed (~200 Mbps real TCP cap).',
    difficulty: 'Hardware · Best',
    estimatedGainMbps: 130,
    relayId: 'usb_cable',
    requiresHardware: true,
    steps: [
      'Stop using thin phone-charging cables for USB tethering.',
      'Check if your phone supports USB 3.x (flagships like S22–S25 Ultra, Pixel 8/9, iPhone Pro).',
      'Even better: plug a USB-C Gigabit Ethernet adapter into your phone and tap Ethernet tethering.',
    ],
  },
  // iPhone
  {
    id: 'iphone_maximize_compat',
    platform: 'iphone',
    title: 'Turn OFF "Maximize Compatibility" on iPhone Hotspot',
    whyItHelps: 'When ON, iPhone forces slow 2.4 GHz Wi-Fi instead of fast 5 GHz.',
    difficulty: 'Easy · 30s',
    estimatedGainMbps: 95,
    relayId: 'rf_band',
    steps: [
      'Open Settings on your iPhone.',
      'Tap Personal Hotspot.',
      'Make sure "Maximize Compatibility" is switched OFF (gray).',
      'This switches your hotspot straight back to high-speed 5 GHz.',
    ],
  },
  {
    id: 'iphone_low_power',
    platform: 'iphone',
    title: 'Disable Low Power Mode & switch Cellular to 5G On',
    whyItHelps: 'Stops iOS from pausing 5G radios or lowering hotspot transmit power.',
    difficulty: 'Easy · 30s',
    estimatedGainMbps: 30,
    relayId: 'power_save',
    steps: [
      'Open Settings → Battery and turn OFF Low Power Mode.',
      'Open Settings → Cellular → Cellular Data Options → Voice & Data.',
      'Select 5G On (and switch Data Mode to Allow More Data on 5G).',
    ],
  },
  // Windows PC
  {
    id: 'win_wifi_power_roam',
    platform: 'windows',
    title: 'Turn off Windows Wi-Fi Power Saving & Roaming Lag',
    whyItHelps: 'Stops Windows from putting your laptop Wi-Fi card to sleep between 5G bursts.',
    difficulty: 'Easy · 1 min',
    estimatedGainMbps: 40,
    relayId: 'power_save',
    steps: [
      'Right-click the Windows Start button and click Device Manager.',
      'Expand Network adapters, then double-click your Wi-Fi card (e.g., Intel Wi-Fi 6 / Realtek).',
      'Open the Power Management tab → uncheck "Allow the computer to turn off this device to save power".',
      'Open the Advanced tab → set Roaming Aggressiveness to "1. Lowest" and Throughput Booster to "Enabled".',
      'Click OK to apply immediately (no restart needed).',
    ],
  },
  {
    id: 'win_fast_dns',
    platform: 'windows',
    title: 'Switch laptop DNS to 1.1.1.1 (bypass slow phone DNS)',
    whyItHelps: 'Cuts webpage startup delays caused by your phone forwarding DNS requests.',
    difficulty: 'Easy · 1 min',
    estimatedGainMbps: 18,
    relayId: 'dns_fast',
    steps: [
      'Open Settings → Network & internet → Wi-Fi (or Ethernet).',
      'Click Hardware properties → next to DNS server assignment click Edit.',
      'Switch from Automatic to Manual and turn on IPv4.',
      'Enter Preferred DNS: 1.1.1.1 and Alternate DNS: 8.8.8.8, then click Save.',
    ],
  },
  {
    id: 'win_oneclick_bat',
    platform: 'windows',
    title: 'Run the 1-Click TetherLab Windows Booster (.bat)',
    whyItHelps: 'Sets safe MTU (1400/1420), RSS, and TCP window scaling without typing a single command.',
    difficulty: 'Easy · 1 min',
    estimatedGainMbps: 45,
    relayId: 'mtu_clamp',
    steps: [
      'Open the "Windows & App" tab in TetherLab.',
      'Click "Download 1-Click Boost (.bat)".',
      'Double-click the downloaded file and click Yes on the Windows permission prompt.',
      'Press any key when it says Done — then re-run System Test to confirm the boost.',
    ],
  },
  {
    id: 'hw_eth_1gbe',
    platform: 'windows',
    title: 'Upgrade to a USB-C Gigabit Ethernet Adapter (~$15)',
    whyItHelps: 'Full-duplex wire delivers up to 92–96% of your phone’s direct speed with near-zero ping spikes.',
    difficulty: 'Hardware · Best',
    estimatedGainMbps: 185,
    relayId: 'eth_bypass',
    requiresHardware: true,
    steps: [
      'Get a USB-C to Gigabit Ethernet adapter using the Realtek RTL8153 chip (optional PD pass-through charges your phone too).',
      'Connect the adapter to your phone, and plug a Cat6 Ethernet cable into your laptop.',
      'On Android: toggle Settings → Hotspot → Ethernet tethering ON.',
      'No Wi-Fi half-duplex loss, no USB 2.0 RNDIS cap, rock-solid ping.',
    ],
  },
];

export const ENGINEERING_SUGGESTIONS: EngineeringSuggestion[] = [
  {
    id: 'sug_pd_1gbe',
    tag: 'Hardware Fix · #1 Recommendation',
    title: 'USB-C PD Pass-Through + 1GbE (RTL8153) Bridge',
    impact: '92–96% of 5G speed',
    cost: '$15–$25',
    detail:
      'Phones run warm when tethering 5G. A USB-C hub with a 1GbE port and 60W PD input powers your phone and delivers full-duplex Ethernet straight to Windows simultaneously.',
  },
  {
    id: 'sug_wifi6e_dongle',
    tag: 'Best Wireless Option',
    title: 'Match Both Sides to Wi-Fi 6 / 6E (80 or 160 MHz)',
    impact: '400–550+ Mbps wireless',
    cost: '$20–$35',
    detail:
      'If your laptop only has an older Wi-Fi 5 (1x1) card, a compact USB 3.0 Wi-Fi 6E dongle immediately doubles hotspot link capacity when paired with a 5G phone on 5 GHz / 6 GHz.',
  },
  {
    id: 'sug_tauri_tray',
    tag: 'For Your GitHub Release',
    title: 'Wrap TetherLab in Tauri (Light ~6 MB Windows .exe)',
    impact: 'Zero terminal needed',
    cost: 'Free / Open Source',
    detail:
      'When publishing to GitHub, packaging this React UI inside Tauri v2 lets non-developers download a single signed Setup.exe that runs MTU, DNS, and BBR checks in a system-tray toggle.',
  },
  {
    id: 'sug_shizuku_ncm',
    tag: 'Android Power-User Idea',
    title: 'No-Root Shizuku Helper to Force USB NCM & Keep-Alive',
    impact: '+25–35% faster USB',
    cost: 'Free / Open Source',
    detail:
      'An Android companion using Shizuku (ADB privileges without root) can verify tether_offload_disabled=0, monitor phone modem temperature, and toggle Ethernet/NCM automatically.',
  },
];

export function calculateGuidedProjection(
  profile: LinkProfile,
  completedIds: string[]
): GuidedProjection {
  const analysis = analyzeWaterfall(profile);
  const completedSet = new Set(completedIds);

  const relaysUnlocked: Record<RelayId, boolean> = {
    rf_band: false,
    power_save: false,
    dns_fast: false,
    mtu_clamp: false,
    usb_cable: false,
    eth_bypass: false,
  };

  let rawGain = 0;
  let completedCount = 0;

  for (const fix of GUIDED_FIXES) {
    if (completedSet.has(fix.id)) {
      completedCount += 1;
      relaysUnlocked[fix.relayId] = true;
      rawGain += fix.estimatedGainMbps;
    }
  }

  // Cap gain realistically: without Ethernet/USB3 hardware relay, software tweaks stay within link ceiling
  const hasHardwareBypass = relaysUnlocked.eth_bypass || relaysUnlocked.usb_cable;
  const maxAchievableMbps = hasHardwareBypass
    ? Math.round(analysis.baselineMbps * 0.94)
    : relaysUnlocked.rf_band
    ? Math.round(analysis.baselineMbps * 0.84)
    : Math.min(Math.round(analysis.baselineMbps * 0.72), analysis.effectiveCeilingMbps + 40);

  // Diminishing curve when stacking fixes so projections stay honest
  const dampedGain = completedCount > 0 ? Math.round(rawGain * (relaysUnlocked.eth_bypass ? 0.92 : 0.72)) : 0;
  const projectedMbps = Math.min(
    Math.max(analysis.achievedMbps, maxAchievableMbps),
    analysis.achievedMbps + dampedGain
  );
  const recoveredMbps = Math.max(0, projectedMbps - analysis.achievedMbps);
  const efficiencyPct = Math.min(
    100,
    Number(((projectedMbps / Math.max(1, analysis.baselineMbps)) * 100).toFixed(1))
  );

  // Pick highest-impact uncompleted fix matching platform or hardware
  const remaining = GUIDED_FIXES.filter((f) => !completedSet.has(f.id));
  const nextBestFix =
    [...remaining].sort((a, b) => b.estimatedGainMbps - a.estimatedGainMbps)[0] ?? null;

  // Plain-English culprit summary tailored to link mode
  let headline = 'Your phone hotspot radio is cutting your 5G speed in half';
  let explanation =
    'Standard phone hotspots share one Wi-Fi lane for sending and receiving (half-duplex) and often default to narrow 2.4 GHz or 40 MHz channels. That typically cuts real laptop speeds by 35–55% compared to your phone.';
  let firstMove = 'Switch your phone hotspot to 5 GHz / Wi-Fi 6 and turn off Windows Wi-Fi power saving.';

  if (profile.linkMode.startsWith('usb2')) {
    headline = 'Your USB cable / RNDIS driver is choking faster than Wi-Fi';
    explanation =
      'USB 2.0 caps real network traffic around 210–285 Mbps after packet framing and single-threaded Windows RNDIS driver lag — making USB slower than a good 5 GHz hotspot.';
    firstMove = 'Switch to a USB-C Gigabit Ethernet adapter or a verified USB 3.x data cable.';
  } else if (profile.linkMode.startsWith('eth')) {
    headline = 'Your physical wire is fast — check MTU and carrier limits';
    explanation =
      'Ethernet tethering removes Wi-Fi and USB 2.0 bottlenecks. Any remaining drop usually comes from oversized 1500-byte packets splitting inside the 5G tunnel or carrier hotspot throttling.';
    firstMove = 'Run the 1-Click Windows Booster (.bat) to align MTU to 1400/1420 bytes.';
  } else if (analysis.efficiencyPct >= 88) {
    headline = 'Great link — your laptop is capturing almost full 5G speed';
    explanation =
      'Your setup is already delivering near-native throughput. Focus on keeping ping steady and phone temperatures cool during long downloads.';
    firstMove = 'Run System Test to verify low jitter and Grade A/B bufferbloat.';
  }

  return {
    baseMbps: analysis.achievedMbps,
    projectedMbps,
    recoveredMbps,
    efficiencyPct,
    completedCount,
    totalCount: GUIDED_FIXES.length,
    relaysUnlocked,
    nextBestFix,
    plainCulprit: { headline, explanation, firstMove },
  };
}

function escapeBatchEchoLine(line: string): string {
  // Escape cmd.exe metacharacters safely so generated .bat writes exact PowerShell lines
  return line
    .replace(/\^/g, '^^')
    .replace(/&/g, '^&')
    .replace(/\|/g, '^|')
    .replace(/</g, '^<')
    .replace(/>/g, '^>')
    .replace(/%/g, '%%');
}

export function generateWindowsBatLauncher(
  ps1Content: string,
  isRollback = false
): { filename: string; content: string } {
  const filename = isRollback ? 'TetherLab-Undo-Windows.bat' : 'TetherLab-Boost-Windows.bat';
  const title = isRollback
    ? 'TetherLab - Restore Default Windows Network Settings'
    : 'TetherLab - 1-Click Windows 5G Tethering Booster';
  const ps1Lines = ps1Content
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => `>> "%PS1_FILE%" echo ${escapeBatchEchoLine(line)}`);

  const lines = [
    '@echo off',
    `title ${title}`,
    'setlocal EnableExtensions',
    '',
    ':: Check for Administrator rights and auto-prompt UAC if needed',
    'net session >nul 2>&1',
    'if %errorLevel% neq 0 (',
    '  echo Requesting Administrator permission so TetherLab can optimize your adapter...',
    '  powershell -NoProfile -Command "Start-Process -FilePath \'%~f0\' -Verb RunAs"',
    '  exit /b',
    ')',
    '',
    'echo.',
    `echo ============================================================`,
    `echo   ${title}`,
    `echo ============================================================`,
    'echo.',
    isRollback
      ? 'echo Restoring default MTU (1500), automatic DNS, and power settings...'
      : 'echo Applying safe MTU, TCP window tuning, and low-latency DNS...',
    'echo.',
    'set "PS1_FILE=%TEMP%\\tetherlab-run.ps1"',
    'if exist "%PS1_FILE%" del /f /q "%PS1_FILE%" >nul 2>&1',
    '',
    ...ps1Lines,
    '',
    'powershell -NoProfile -ExecutionPolicy Bypass -File "%PS1_FILE%"',
    'set "EXIT_CODE=%errorLevel%"',
    'if exist "%PS1_FILE%" del /f /q "%PS1_FILE%" >nul 2>&1',
    '',
    'echo.',
    'if "%EXIT_CODE%"=="0" (',
    isRollback
      ? '  echo [OK] Default Windows network settings restored.'
      : '  echo [OK] Done! Go back to TetherLab and run System Test to see your new speed.',
    ') else (',
    '  echo [NOTE] Completed with warnings (code %EXIT_CODE%). Make sure your adapter name matches.',
    ')',
    'echo.',
    'pause',
  ];

  return {
    filename,
    content: lines.join('\r\n'),
  };
}

export function generateGithubReadme(): string {
  return `# TetherLab v1.0.0

**Standalone desktop & mobile app to fix half-speed 5G hotspots and slow USB tethering — no terminal required.**

When your laptop gets much slower speeds over Wi-Fi hotspot (or even less over USB tethering) than your phone gets directly, the culprit is almost always physics and OS defaults — not your cellular plan:

- **Wi-Fi half-duplex & 40 MHz channel cap:** Phone hotspots share one lane for sending and receiving, cutting real TCP speed nearly in half.
- **USB 2.0 + Windows RNDIS driver overhead:** Charging cables and legacy RNDIS framing cap around 210–285 Mbps.
- **MTU / 464XLAT packet fragmentation:** 1500-byte frames split inside 5G cellular tunnels, wasting bandwidth and spiking ping.
- **Laptop Wi-Fi power saving & small TCP buffers:** Windows throttles burst throughput between 5G packets.

## Downloads — Release v1.0.0

| Platform | Download | What You Get |
| --- | --- | --- |
| **Windows 10 / 11** | \`TetherLab-v1.0.0-Windows-Portable.zip\` | Standalone app window launcher (\`TetherLab-App.bat\`), offline app, 1-click Boost & Undo \`.bat\`, and PowerShell source |
| **Android & iPhone** | \`TetherLab-v1.0.0-Mobile-Offline.html\` | Complete self-contained offline app file — save once or share to any phone |
| **Installable App (PWA)** | Tap **Install App** inside TetherLab | Native home-screen / taskbar icon, full-screen standalone window, offline cache |
| **Auto-Build APK & EXE** | \`TetherLab-v1.0.0-GitHub-BuildKit.zip\` | GitHub Actions workflow to auto-compile Android \`.apk\` and Windows portable builds on every \`v*\` release tag |

## Fastest Way to Reach Full 5G Speed

| Method | Real TCP Ceiling | Latency | Cost |
| --- | --- | --- | --- |
| USB 2.0 RNDIS (default cable) | ~210 Mbps | +4.5 ms | Included |
| Wi-Fi 5 GHz (40 MHz hotspot) | ~255 Mbps | +6 ms | Included |
| Wi-Fi 6 / 5 GHz (80 MHz) | ~430–560 Mbps | +3.5 ms | Phone setting |
| **USB-C 1GbE (RTL8153) Ethernet Tethering** | **~935 Mbps** | **+0.7 ms** | **~$15** |

## What TetherLab v1.0.0 Includes

- **Easy Fix Wizard:** Plain-English, tap-through checklists for **Android**, **iPhone**, and **Windows PC**.
- **1-Click Windows Launcher (\`.bat\`):** Double-click \`TetherLab-Boost-Windows.bat\` to safely apply MTU, TCP auto-tuning, RSS/RSC, and fast DNS — with \`TetherLab-Undo-Windows.bat\` rollback.
- **Sustained End-to-End Speed Test:** Quick Check (~10s), Full Test (~20s), and Rigorous Endurance (~35s) with warmup trimming, parallel downloads/uploads, ping percentiles, packet loss, stability, and throttle-drop detection.
- **BDP & MTU Lab:** RFC 1323 window buffer scaling and 464XLAT/GTP-U/VPN packet encapsulation budgeting.
- **OS Script Generator:** Reversible tuning scripts for Windows (\`.ps1\`), macOS (\`.sh\`), Linux BBR (\`.sh\`), and Android ADB.
- **R&D Library:** Backed by USENIX ATC '17, Google BBR, 5Gophers, RFC 8290 FQ-CoDel, and RFC 6877 464XLAT.
`;
}
