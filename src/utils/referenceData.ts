export interface EngineeringArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  impact: string;
  mechanism: string;
  action: string;
}

export const ENGINEERING_REFERENCE: EngineeringArticle[] = [
  {
    id: 'wifi-half-duplex',
    category: 'Radio Physics',
    title: 'Why your laptop gets ~half your phone’s speed over Wi-Fi Hotspot',
    summary:
      'Phone hotspots default to narrow 5 GHz 40 MHz channels or 1x1 SISO streams with half-duplex airtime sharing.',
    impact: '40–52% throughput drop',
    mechanism:
      'Unlike full-duplex 5G cellular bands, Wi-Fi shares one channel for send, receive, and TCP ACK frames. Combined with phone thermal limits, single-antenna AP mode, and beacon overhead, a 433 Mbps Wi-Fi PHY link delivers only 210–260 Mbps of real TCP payload.',
    action:
      'Switch Hotspot AP band to 5 GHz 80 MHz / Wi-Fi 6 (or 6 GHz 160 MHz), move within 1 m of the laptop, and disable laptop Wi-Fi power saving.',
  },
  {
    id: 'usb2-rndis',
    category: 'USB Protocol',
    title: 'Why USB tethering is often slower than Wi-Fi Hotspot',
    summary:
      'USB-C shape does not mean USB 3 speed. Many phones and charging cables run at USB 2.0 with single-threaded RNDIS.',
    impact: 'Hard cap at 180–240 Mbps',
    mechanism:
      'USB 2.0 High-Speed signals at 480 Mbps raw, but half-duplex bulk polling plus Windows RNDIS driver encapsulation leaves only 190–250 Mbps of usable TCP throughput — frequently slower than a clean 5 GHz Wi-Fi hotspot.',
    action:
      'Verify both the phone port and cable support USB 3.x (5–10 Gbps) and switch from RNDIS to NCM, or bypass USB device mode using a USB-C Gigabit Ethernet adapter.',
  },
  {
    id: 'ethernet-tethering',
    category: 'Hardware Bypass',
    title: 'Fastest way to reach ~95% of your phone’s direct speed',
    summary:
      'Android Ethernet Tethering over a USB-C 1GbE / 2.5GbE adapter eliminates both Wi-Fi contention and RNDIS overhead.',
    impact: 'Only 5–7% overhead (full-duplex)',
    mechanism:
      'A class-compliant RTL8153 (1GbE) or RTL8156B (2.5GbE) adapter uses standard CDC/ECM host Ethernet drivers at full duplex with hardware checksum offload and < 1 ms local hop latency.',
    action:
      'Connect USB-C 1GbE adapter → Cat6 cable → Laptop (with power pass-through PD hub so the phone stays charged and cool).',
  },
  {
    id: 'mtu-464xlat',
    category: 'Packet Encapsulation',
    title: 'MTU mismatch & 464XLAT fragmentation across 5G carriers',
    summary:
      '5G SA/NSA networks wrap traffic inside GTP-U and IPv6 CLAT headers, shrinking usable MTU to 1400–1420 bytes.',
    impact: '6–18% burst loss & high jitter',
    mechanism:
      'When your laptop sends 1500-byte packets over a 1400-byte cellular tunnel and ICMP "Fragmentation Needed" packets are blocked by NAT, TCP retransmits or drops full-size frames repeatedly.',
    action:
      'Lower the laptop tether interface MTU to 1400 (or 1420 for native IPv4/IPv6, 1360 if running a VPN) and enable TCP MSS clamping on Linux.',
  },
  {
    id: 'tcp-bdp',
    category: 'Transport Tuning',
    title: 'TCP Bandwidth-Delay Product (BDP) & Receive Window sizing',
    summary:
      'High-speed cellular links with 35–45 ms latency need megabytes of data in flight — exceeding un-tuned default buffers.',
    impact: 'Limits single-stream speed',
    mechanism:
      'Throughput ≤ Window Size / RTT. If a laptop’s receive buffer or single-thread tether driver caps inflight bytes below 2.5 MB, speed stalls even when the radio link is completely idle.',
    action:
      'Enable TCP BBR (Linux), keep Windows Receive Window Auto-Tuning at normal with RSS/RSC enabled, and raise macOS autorcvbufmax to 16 MiB.',
  },
  {
    id: 'carrier-qci',
    category: 'Carrier Policy',
    title: 'Carrier hotspot QCI throttling & TTL detection',
    summary:
      'Some mobile plans meter hotspot traffic on a lower-priority queue even when on-device 5G is uncapped.',
    impact: 'Plan-dependent cap',
    mechanism:
      'Carriers distinguish direct phone traffic from tethered traffic using separate hotspot APNs (dun) or by observing the decremented IP TTL/Hop Limit as packets cross the phone router.',
    action:
      'Verify with two tests: if a USB-C 1GbE adapter still caps identically across both Wi-Fi and Ethernet (e.g., exactly 50 Mbps or 100 Mbps), the limit is your carrier plan queue rather than your local tether.',
  },
];

export const HARDWARE_COMPARISON = [
  {
    method: 'Wi-Fi Hotspot (2.4 GHz)',
    duplex: 'Half-duplex',
    realCeiling: '50–90 Mbps',
    latency: '+14 ms',
    cost: 'Built-in',
    verdict: 'Too slow for 5G',
  },
  {
    method: 'USB 2.0 Tethering (RNDIS)',
    duplex: 'Half-duplex',
    realCeiling: '180–220 Mbps',
    latency: '+4–5 ms',
    cost: 'Bundled cable',
    verdict: 'Hits USB 2.0 wall',
  },
  {
    method: 'Wi-Fi Hotspot (5 GHz 40 MHz)',
    duplex: 'Half-duplex',
    realCeiling: '220–265 Mbps',
    latency: '+6 ms',
    cost: 'Built-in',
    verdict: 'Often cuts speed in half',
  },
  {
    method: 'Wi-Fi 6 Hotspot (5 GHz 80 MHz)',
    duplex: 'Half-duplex',
    realCeiling: '420–560 Mbps',
    latency: '+3–4 ms',
    cost: 'Phone setting',
    verdict: 'Best wireless option',
  },
  {
    method: 'USB-C 1GbE Ethernet Tethering',
    duplex: 'Full-duplex',
    realCeiling: '900–940 Mbps',
    latency: '+0.7 ms',
    cost: '$15–25 adapter',
    verdict: 'Most reliable (~95% of 5G)',
  },
];
