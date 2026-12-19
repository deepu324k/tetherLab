export interface ResearchPaper {
  id: string;
  year: string;
  venue: string;
  title: string;
  authors: string[];
  topic: 'Congestion Control' | 'Bufferbloat & AQM' | 'Wi-Fi Airtime' | '5G Measurement' | 'IPv6 / 464XLAT';
  keyFinding: string;
  appliedInTetherLab: string;
  url: string;
  accent: 'cobalt' | 'lime' | 'sky' | 'blush';
}

export interface GitHubProject {
  id: string;
  repo: string;
  focus: string;
  maintainer: string;
  whatItSolves: string;
  url: string;
  platform: string;
}

export const RESEARCH_PAPERS: ResearchPaper[] = [
  {
    id: 'bbr-2016',
    year: '2016',
    venue: 'ACM Queue · Vol. 14, Issue 5',
    title: 'BBR: Congestion-Based Congestion Control',
    authors: [
      'Neal Cardwell',
      'Yuchung Cheng',
      'C. Stephen Gunn',
      'Soheil Hassas Yeganeh',
      'Van Jacobson',
    ],
    topic: 'Congestion Control',
    keyFinding:
      'Loss-based TCP (Reno/CUBIC) misinterprets wireless packet drops and fills buffers causing lag. BBR models bottleneck bandwidth and min-RTT directly to pace packets without inducing queue bloat.',
    appliedInTetherLab:
      'Linux tuning scripts enable tcp_congestion_control=bbr with fq qdisc and BDP-sized socket buffers.',
    url: 'https://github.com/google/bbr',
    accent: 'cobalt',
  },
  {
    id: 'rfc-8290',
    year: '2018',
    venue: 'IETF Standards Track · RFC 8290',
    title: 'The Flow Queue CoDel Packet Scheduler and AQM Algorithm',
    authors: [
      'Toke Høiland-Jørgensen',
      'Paul McKenney',
      'Dave Täht',
      'Jim Gettys',
      'Eric Dumazet',
    ],
    topic: 'Bufferbloat & AQM',
    keyFinding:
      'Separates competing flows and uses CoDel packet soak time rather than raw queue depth to stop heavy downloads from spiking interactive latency (bufferbloat).',
    appliedInTetherLab:
      'End-to-End System Test runs loaded-latency probes (RRUL-style) and grades bufferbloat delta from A to F.',
    url: 'https://www.rfc-editor.org/rfc/rfc8290',
    accent: 'lime',
  },
  {
    id: 'ending-anomaly',
    year: '2017',
    venue: 'USENIX ATC ’17',
    title: 'Ending the Anomaly: Achieving Low Latency and Airtime Fairness in WiFi',
    authors: [
      'Toke Høiland-Jørgensen',
      'Michał Kazior',
      'Dave Täht',
      'Per Hurtig',
      'Anna Brunstrom',
    ],
    topic: 'Wi-Fi Airtime',
    keyFinding:
      '802.11 half-duplex contention plus legacy throughput-fair MAC scheduling lets narrow/slow Wi-Fi links monopolize airtime and spike delay by an order of magnitude.',
    appliedInTetherLab:
      'Waterfall model isolates half-duplex Wi-Fi 40 MHz ceiling losses and recommends Wi-Fi 6 (80 MHz) or full-duplex 1GbE Ethernet.',
    url: 'https://www.usenix.org/conference/atc17/technical-sessions/presentation/hoiland-jorgensen',
    accent: 'sky',
  },
  {
    id: '5gophers-www20',
    year: '2020',
    venue: 'The Web Conference (WWW ’20)',
    title: 'A First Look at Commercial 5G Performance on Smartphones',
    authors: [
      'Arvind Narayanan',
      'Eman Ramadan',
      'Jason Carpenter',
      'Qingxu Liu',
      'Yu Liu',
      'Feng Qian',
      'Zhi-Li Zhang',
    ],
    topic: '5G Measurement',
    keyFinding:
      'Commercial 5G links exhibit extreme throughput variability and high RTT swings compared to wireline broadband, amplifying single-stream TCP window bottlenecks.',
    appliedInTetherLab:
      'System Test compares single-stream vs. multi-stream download throughput to detect TCP receive-window throttling.',
    url: 'https://5gophers.umn.edu/',
    accent: 'blush',
  },
  {
    id: 'rfc-6877',
    year: '2013',
    venue: 'IETF Informational · RFC 6877',
    title: '464XLAT: Combination of Stateful and Stateless Translation',
    authors: ['M. Mawatari', 'M. Kawashima', 'C. Byrne'],
    topic: 'IPv6 / 464XLAT',
    keyFinding:
      'IPv4-over-IPv6 cellular translation (clatd on Android) adds encapsulation header overhead, shrinking safe downstream MTU below standard 1500 bytes.',
    appliedInTetherLab:
      'BDP & MTU Lab sets safe target MTU to 1400 B (464XLAT), 1420 B (GTP-U), or 1360 B (VPN) with TCP MSS clamping.',
    url: 'https://www.rfc-editor.org/rfc/rfc6877',
    accent: 'sky',
  },
];

export const GITHUB_REPOS: GitHubProject[] = [
  {
    id: 'google-bbr',
    repo: 'google/bbr',
    focus: 'TCP Congestion Control',
    maintainer: 'Google TCP Team',
    whatItSolves: 'Official Linux kernel BBR documentation, pacing guidance, and rollout benchmarks for high-BDP cellular links.',
    url: 'https://github.com/google/bbr',
    platform: 'Linux / Kernel',
  },
  {
    id: 'tohojo-flent',
    repo: 'tohojo/flent',
    focus: 'RRUL Bufferbloat Tester',
    maintainer: 'Toke Høiland-Jørgensen',
    whatItSolves: 'Canonical Flexible Network Tester measuring latency under load (RRUL) across Wi-Fi and cellular links.',
    url: 'https://github.com/tohojo/flent',
    platform: 'Cross-platform CLI',
  },
  {
    id: 'worstperson-usbtether',
    repo: 'worstperson/USBTether',
    focus: 'Android USB Tethering & 464XLAT',
    maintainer: 'worstperson',
    whatItSolves: 'Open-source Android utility handling split CLAT (v4-) interfaces, DHCP/SLAAC, and TTL/HL management.',
    url: 'https://github.com/worstperson/USBTether',
    platform: 'Android (Root)',
  },
  {
    id: 'tether-ncm',
    repo: 'wxxsfxyzm/TetherNCM',
    focus: 'RNDIS → CDC-NCM Switching',
    maintainer: 'wxxsfxyzm',
    whatItSolves: 'Demonstrates toggling Android tether_force_usb_functions from legacy RNDIS to NTB-aggregating CDC-NCM.',
    url: 'https://github.com/wxxsfxyzm/TetherNCM',
    platform: 'Android',
  },
  {
    id: 'c2usb',
    repo: 'IntergatedCircuits/c2usb',
    focus: 'User-space USB Tethering Driver',
    maintainer: 'IntergatedCircuits',
    whatItSolves: 'Modern Rust/C mobile USB tethering stack replacing deprecated legacy kernel extensions.',
    url: 'https://github.com/IntergatedCircuits/c2usb',
    platform: 'macOS / Linux',
  },
  {
    id: 'aosp-offload',
    repo: 'AOSP Connectivity / offload.c',
    focus: 'eBPF Hardware Tethering Offload',
    maintainer: 'Android Open Source Project',
    whatItSolves: 'Kernel-level eBPF packet forwarding and checksum handling between upstream cellular/CLAT and USB/Wi-Fi tethers.',
    url: 'https://android.googlesource.com/platform/packages/modules/Connectivity/',
    platform: 'Android OS',
  },
];

export const RND_PROTOCOL_COMPARISONS = [
  {
    layer: 'USB Framing',
    legacy: 'RNDIS (per-packet overhead, high IRQ)',
    modern: 'CDC-NCM (NTB frame aggregation)',
    source: 'USB-IF / Pixel 6+ AOSP shift',
  },
  {
    layer: 'TCP Congestion',
    legacy: 'CUBIC (loss-based, halves on RF jitter)',
    modern: 'BBR + fq qdisc (model-based pacing)',
    source: 'Cardwell & Jacobson (ACM Queue 2016)',
  },
  {
    layer: 'Queue Management',
    legacy: 'Drop-tail FIFO (high bufferbloat)',
    modern: 'FQ-CoDel (soak-time AQM, per-flow)',
    source: 'RFC 8290 (IETF 2018)',
  },
  {
    layer: 'Cellular Translation',
    legacy: 'Static 1500 B MTU (black-hole drops)',
    modern: '1400–1420 B MTU + TCP MSS clamp',
    source: 'RFC 6877 / AOSP clatd',
  },
  {
    layer: 'Physical Hop',
    legacy: '5 GHz 40 MHz Wi-Fi (half-duplex)',
    modern: 'USB-C 1GbE / Wi-Fi 6 80 MHz',
    source: 'USENIX ATC ’17 airtime study',
  },
];
