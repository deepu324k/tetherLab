# TetherLab

**Fix half-speed 5G Wi-Fi hotspots and slow USB tethering — without touching the terminal.**

When your laptop gets **much slower speeds over Wi-Fi hotspot** (or even less over USB tethering) than your phone gets directly, the culprit is almost always physics and OS defaults — not your cellular plan:

- **Wi-Fi half-duplex & 40 MHz channel cap:** Phone hotspots share one lane for sending and receiving, cutting real TCP speed in half.
- **USB 2.0 + Windows RNDIS driver overhead:** Charging cables and legacy RNDIS framing cap around 210–285 Mbps.
- **MTU / 464XLAT packet fragmentation:** 1500-byte frames split inside 5G cellular tunnels, wasting bandwidth and spiking ping.
- **Laptop Wi-Fi power saving & small TCP buffers:** Windows throttles burst throughput between 5G packets.

## What TetherLab Includes

- **Easy Fix Wizard (No Terminal):** Plain-English, tap-through checklists for **Android**, **iPhone**, and **Windows PC** settings.
- **1-Click Windows Launcher (`.bat`):** Double-click `TetherLab-Boost-Windows.bat` to safely apply MTU, TCP auto-tuning, RSS/RSC, and fast DNS — with a matching `TetherLab-Undo-Windows.bat` rollback.
- **End-to-End 6-Stage System Test:** Measures handshake warmup, idle/p95 ping, jitter, single-stream vs. multi-stream TCP scaling, loaded bufferbloat (RRUL), and upload speed.
- **BDP & MTU Calculator:** Computes exact RFC 1323 window scaling and safe MTU for 464XLAT, GTP-U, and VPN tunnels.
- **OS Script Generator:** Generates reversible scripts for **Windows (.ps1)**, **macOS (.sh)**, **Linux BBR (.sh)**, and **Android ADB**.
- **R&D Library:** Backed by peer-reviewed work (USENIX ATC '17, Google BBR, 5Gophers, RFC 8290 FQ-CoDel, RFC 6877 464XLAT).

## Fastest Way to Reach Full 5G Speed

| Method | Real TCP Ceiling | Latency | Cost |
| --- | --- | --- | --- |
| USB 2.0 RNDIS (default cable) | ~210 Mbps | +4.5 ms | Included |
| Wi-Fi 5 GHz (40 MHz hotspot) | ~255 Mbps | +6 ms | Included |
| Wi-Fi 6 / 5 GHz (80 MHz) | ~430–560 Mbps | +3.5 ms | Phone setting |
| **USB-C 1GbE (RTL8153) Ethernet Tethering** | **~935 Mbps** | **+0.7 ms** | **~$15** |

## Install as a Desktop or Mobile App (PWA)

- **Windows (Edge / Chrome):** Open TetherLab → click the **Install app** icon in the address bar.
- **Android (Chrome):** Tap **⋮ Menu → Add to Home screen / Install app**.
- **iPhone (Safari):** Tap **Share → Add to Home Screen**.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
