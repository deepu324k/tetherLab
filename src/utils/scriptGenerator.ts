import type { GeneratedScript, ScriptOptions } from './types';

function safeIfaceName(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/[^A-Za-z0-9 _.-]/g, '');
  return cleaned || fallback;
}

function safeIp(raw: string, fallback: string): string {
  const cleaned = raw.trim();
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(cleaned)) return cleaned;
  return fallback;
}

export function generateOptimizationScript(options: ScriptOptions): GeneratedScript {
  const mtu = Math.max(1280, Math.min(1500, Math.round(options.mtu)));
  const mssIpv4 = mtu - 40;
  const dns1 = safeIp(options.dnsPrimary, '1.1.1.1');
  const dns2 = safeIp(options.dnsSecondary, '8.8.8.8');

  if (options.os === 'windows') {
    const iface = safeIfaceName(options.interfaceName, 'Wi-Fi');
    const lines: string[] = [
      '# TetherLab — Windows 10/11 5G Tethering Optimizer',
      '# Run in PowerShell as Administrator',
      `$IfaceName = "${iface}"`,
      '',
      'Write-Host "Inspecting active network adapters..." -ForegroundColor Cyan',
      'Get-NetAdapter | Where-Object {$_.Status -eq "Up"} | Format-Table Name, InterfaceDescription, LinkSpeed',
      '',
      `# 1. Set MTU to ${mtu} bytes to prevent 5G GTP-U / 464XLAT fragmentation`,
      `netsh interface ipv4 set subinterface "$IfaceName" mtu=${mtu} store=persistent`,
      `netsh interface ipv6 set subinterface "$IfaceName" mtu=${mtu} store=persistent`,
    ];

    if (options.enableBbrOrAutotuning) {
      lines.push(
        '',
        '# 2. Raise TCP receive window auto-tuning & enable congestion control optimization',
        'netsh int tcp set global autotuninglevel=normal',
        'netsh int tcp set global rss=enabled',
        'netsh int tcp set global rsc=enabled',
        'netsh int tcp set global timestamps=enabled',
        'netsh int tcp set supplemental Template=Internet CongestionProvider=ctcp'
      );
    }

    if (options.enableOffloads) {
      lines.push(
        '',
        '# 3. Enable NIC hardware checksum & large send offloads for high-BDP bursts',
        'Enable-NetAdapterChecksumOffload -Name $IfaceName -ErrorAction SilentlyContinue',
        'Enable-NetAdapterRss -Name $IfaceName -ErrorAction SilentlyContinue'
      );
    }

    if (options.disablePowerSave) {
      lines.push(
        '',
        '# 4. Disable Wi-Fi / USB adapter power throttling & roaming aggressiveness',
        'Set-NetAdapterAdvancedProperty -Name $IfaceName -DisplayName "Roaming Aggressiveness" -DisplayValue "1. Lowest" -ErrorAction SilentlyContinue',
        'Set-NetAdapterAdvancedProperty -Name $IfaceName -DisplayName "Throughput Booster" -DisplayValue "Enabled" -ErrorAction SilentlyContinue',
        'Disable-NetAdapterPowerManagement -Name $IfaceName -ErrorAction SilentlyContinue'
      );
    }

    if (options.setFastDns) {
      lines.push(
        '',
        `# 5. Pin low-latency resolvers (${dns1}, ${dns2}) to avoid slow carrier hotspot DNS proxy`,
        `Set-DnsClientServerAddress -InterfaceAlias "$IfaceName" -ServerAddresses ("${dns1}","${dns2}")`
      );
    }

    lines.push(
      '',
      '# Verify applied interface MTU and TCP state',
      'netsh interface ipv4 show subinterfaces',
      'netsh int tcp show global',
      'Write-Host "Optimization complete. Re-run the TetherLab Speed Benchmark to compare." -ForegroundColor Green'
    );

    const rollback = [
      '# TetherLab — Windows Rollback Script',
      `$IfaceName = "${iface}"`,
      'netsh interface ipv4 set subinterface "$IfaceName" mtu=1500 store=persistent',
      'netsh interface ipv6 set subinterface "$IfaceName" mtu=1500 store=persistent',
      'Set-DnsClientServerAddress -InterfaceAlias "$IfaceName" -ResetServerAddresses',
      'netsh int tcp set global autotuninglevel=normal',
      'Enable-NetAdapterPowerManagement -Name $IfaceName -ErrorAction SilentlyContinue',
    ].join('\n');

    return {
      filename: 'tetherlab-optimize-windows.ps1',
      language: 'powershell',
      title: 'Windows 10 / 11 PowerShell Tuning Script',
      requiresElevation: 'Run as Administrator',
      content: lines.join('\n'),
      rollbackContent: rollback,
      steps: [
        'Find your active adapter name via Get-NetAdapter (e.g., Wi-Fi or Ethernet 2 for USB/1GbE).',
        'Right-click Start → Terminal (Admin) and paste or run the downloaded .ps1 script.',
        'For Android USB tethering, install the USB NCM driver or switch to a USB-C 1GbE adapter.',
      ],
    };
  }

  if (options.os === 'macos') {
    const iface = safeIfaceName(options.interfaceName, 'Wi-Fi');
    const lines: string[] = [
      '#!/usr/bin/env bash',
      '# TetherLab — macOS 5G Tethering Optimizer',
      'set -euo pipefail',
      `SERVICE="${iface}"`,
      '',
      '# Inspect active network services',
      'networksetup -listallnetworkservices',
      '',
      `# 1. Match MTU (${mtu} B) to 5G carrier encapsulation`,
      `sudo networksetup -setMTU "$SERVICE" ${mtu}`,
    ];

    if (options.enableBbrOrAutotuning) {
      lines.push(
        '',
        '# 2. Expand TCP receive/send socket buffers for high-speed 5G / LTE links',
        'sudo sysctl -w net.inet.tcp.autorcvbufmax=16777216',
        'sudo sysctl -w net.inet.tcp.autosndbufmax=16777216',
        'sudo sysctl -w net.inet.tcp.win_scale_factor=8',
        'sudo sysctl -w net.inet.tcp.delayed_ack=0'
      );
    }

    if (options.setFastDns) {
      lines.push(
        '',
        `# 3. Use direct resolvers (${dns1}, ${dns2}) instead of phone hotspot DNS relay`,
        `sudo networksetup -setdnsservers "$SERVICE" ${dns1} ${dns2}`
      );
    }

    lines.push(
      '',
      '# Check current MTU and sysctl values',
      'networksetup -getMTU "$SERVICE"',
      'sysctl net.inet.tcp.autorcvbufmax net.inet.tcp.autosndbufmax'
    );

    const rollback = [
      '#!/usr/bin/env bash',
      `SERVICE="${iface}"`,
      'sudo networksetup -setMTU "$SERVICE" 1500',
      'sudo networksetup -setdnsservers "$SERVICE" Empty',
      'sudo sysctl -w net.inet.tcp.delayed_ack=3',
    ].join('\n');

    return {
      filename: 'tetherlab-optimize-macos.sh',
      language: 'bash',
      title: 'macOS Network & TCP Tuning Script',
      requiresElevation: 'Requires sudo password',
      content: lines.join('\n'),
      rollbackContent: rollback,
      steps: [
        'Run `networksetup -listallnetworkservices` to verify the exact service name (e.g., "Wi-Fi" or "USB 10/100/1000 LAN").',
        'Execute `bash tetherlab-optimize-macos.sh` in Terminal.',
        'Note: sysctl values reset after reboot; MTU and DNS persist.',
      ],
    };
  }

  if (options.os === 'linux') {
    const iface = safeIfaceName(options.interfaceName, 'wlan0');
    const lines: string[] = [
      '#!/usr/bin/env bash',
      '# TetherLab — Linux 5G Tethering Optimizer (BBR + MTU + Buffer Sizing)',
      'set -euo pipefail',
      `IFACE="${iface}"`,
      '',
      `# 1. Set MTU to ${mtu} bytes on the tether interface`,
      `sudo ip link set dev "$IFACE" mtu ${mtu}`,
    ];

    if (options.enableBbrOrAutotuning) {
      lines.push(
        '',
        '# 2. Enable TCP BBR congestion control and raise socket buffer ceiling (16 MiB)',
        'sudo modprobe tcp_bbr || true',
        'sudo sysctl -w net.core.default_qdisc=fq',
        'sudo sysctl -w net.ipv4.tcp_congestion_control=bbr',
        'sudo sysctl -w net.core.rmem_max=16777216',
        'sudo sysctl -w net.core.wmem_max=16777216',
        'sudo sysctl -w net.ipv4.tcp_rmem="4096 131072 16777216"',
        'sudo sysctl -w net.ipv4.tcp_wmem="4096 65536 16777216"',
        'sudo sysctl -w net.ipv4.tcp_mtu_probing=1'
      );
    }

    if (options.clampMss) {
      lines.push(
        '',
        `# 3. Clamp outbound TCP MSS to ${mssIpv4} bytes to eliminate black-hole drops`,
        `sudo iptables -t mangle -A POSTROUTING -o "$IFACE" -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --set-mss ${mssIpv4}`
      );
    }

    if (options.disablePowerSave) {
      lines.push(
        '',
        '# 4. Disable Wi-Fi power saving if using wireless hotspot',
        'command -v iw >/dev/null 2>&1 && sudo iw dev "$IFACE" set power_save off || true'
      );
    }

    if (options.enableOffloads) {
      lines.push(
        '',
        '# 5. Enable GRO/GSO packet coalescing on Ethernet/USB NCM interfaces',
        'command -v ethtool >/dev/null 2>&1 && sudo ethtool -K "$IFACE" gro on gso on tso on || true'
      );
    }

    lines.push(
      '',
      'echo "Applied MTU and congestion control:"',
      'ip link show "$IFACE" | grep mtu',
      'sysctl net.ipv4.tcp_congestion_control'
    );

    const rollback = [
      '#!/usr/bin/env bash',
      `IFACE="${iface}"`,
      'sudo ip link set dev "$IFACE" mtu 1500',
      'sudo sysctl -w net.ipv4.tcp_congestion_control=cubic',
      `sudo iptables -t mangle -D POSTROUTING -o "$IFACE" -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --set-mss ${mssIpv4} 2>/dev/null || true`,
    ].join('\n');

    return {
      filename: 'tetherlab-optimize-linux.sh',
      language: 'bash',
      title: 'Linux sysctl, BBR & MTU Tuning Script',
      requiresElevation: 'Requires sudo',
      content: lines.join('\n'),
      rollbackContent: rollback,
      steps: [
        'Run `ip route | grep default` to confirm your tether interface name (e.g., `usb0`, `enp0s20f0u1`, or `wlan0`).',
        'Run `chmod +x tetherlab-optimize-linux.sh && ./tetherlab-optimize-linux.sh`.',
        'Persist sysctl rules in `/etc/sysctl.d/99-tetherlab.conf` once benchmarked.',
      ],
    };
  }

  // Android / Phone-side diagnostics & hardware script
  const lines = [
    '#!/usr/bin/env bash',
    '# TetherLab — Android Phone-Side Diagnostics (via ADB over USB)',
    '# Enable Developer Options → USB Debugging on phone first',
    '',
    '# 1. Check current USB speed and tethering interface (rndis0 vs ncm0 vs eth0)',
    'adb shell "ip addr show | grep -E \'rndis|ncm|eth|wlan|ap\'"',
    'adb shell "cat /sys/class/udc/*/current_speed 2>/dev/null || echo \'USB speed path restricted\'"',
    '',
    '# 2. Check active 5G upstream MTU vs tethered downstream MTU',
    'adb shell "ip link show | grep mtu"',
    '',
    '# 3. Check if hardware tethering offload is enabled',
    'adb shell "settings get global tether_offload_disabled"',
    '# Value 0 means hardware offload is ON (fastest). To ensure it is ON:',
    'adb shell "settings put global tether_offload_disabled 0"',
    '',
    '# 4. Keep phone 5G/Wi-Fi hotspot from entering low-power mode while plugged in',
    'adb shell "dumpsys battery | grep -E \'temperature|level\'"',
    '',
    '# Hardware recommendation for near-native phone speed:',
    '# Plug a USB-C 1GbE (RTL8153) or 2.5GbE (RTL8156B) adapter into the phone,',
    '# connect Cat6 Ethernet to your laptop, and toggle Settings → Hotspot → Ethernet tethering.',
  ];

  const rollback = [
    '#!/usr/bin/env bash',
    '# Reset Android tethering offload flag to system default',
    'adb shell "settings delete global tether_offload_disabled"',
  ].join('\n');

  return {
    filename: 'tetherlab-android-check.sh',
    language: 'bash',
    title: 'Android Phone Diagnostics & Offload Script',
    requiresElevation: 'ADB + USB Debugging',
    content: lines.join('\n'),
    rollbackContent: rollback,
    steps: [
      'On Android: Settings → Hotspot & tethering → AP Band → select 5 GHz (or Wi-Fi 6 / 6 GHz if available).',
      'Disable "Power Saving" / "Turn off hotspot automatically" and keep the phone out of direct sun while tethering.',
      'To bypass both Wi-Fi half-duplex and USB 2.0 caps, enable Ethernet Tethering via a USB-C Gigabit Ethernet adapter.',
    ],
  };
}
