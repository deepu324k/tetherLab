# TetherLab v1.0.0

**Standalone desktop & mobile app to fix half-speed 5G hotspots and slow USB tethering — no terminal required.**

When your laptop gets much slower speeds over Wi-Fi hotspot (or even less over USB tethering) than your phone gets directly, the culprit is almost always physics and OS defaults — not your cellular plan:

- **Wi-Fi half-duplex & 40 MHz channel cap:** Phone hotspots share one lane for sending and receiving, cutting real TCP speed nearly in half.
- **USB 2.0 + Windows RNDIS driver overhead:** Charging cables and legacy RNDIS framing cap around 210–285 Mbps.
- **MTU / 464XLAT packet fragmentation:** 1500-byte frames split inside 5G cellular tunnels, wasting bandwidth and spiking ping.
- **Laptop Wi-Fi power saving & small TCP buffers:** Windows throttles burst throughput between 5G packets.

## Downloads — Release v1.0.0

| Platform | Download | What You Get |
| --- | --- | --- |
| **Windows 10 / 11** | `TetherLab-v1.0.0-Windows-Portable.zip` | Standalone app window launcher (`TetherLab-App.bat`), offline app, 1-click Boost & Undo `.bat`, and PowerShell source |
| **Android & iPhone** | `TetherLab-v1.0.0-Mobile-Offline.html` | Complete self-contained offline app file — save once or share to any phone |
| **Installable App (PWA)** | Tap **Install App** inside TetherLab | Native home-screen / taskbar icon, full-screen standalone window, offline cache |
| **Auto-Build APK & EXE** | `TetherLab-v1.0.0-GitHub-BuildKit.zip` | GitHub Actions workflow to auto-compile Android `.apk` and Windows portable builds on every `v*` release tag |

## Fastest Way to Reach Full 5G Speed

| Method | Real TCP Ceiling | Latency | Cost |
| --- | --- | --- | --- |
| USB 2.0 RNDIS (default cable) | ~210 Mbps | +4.5 ms | Included |
| Wi-Fi 5 GHz (40 MHz hotspot) | ~255 Mbps | +6 ms | Included |
| Wi-Fi 6 / 5 GHz (80 MHz) | ~430–560 Mbps | +3.5 ms | Phone setting |
| **USB-C 1GbE (RTL8153) Ethernet Tethering** | **~935 Mbps** | **+0.7 ms** | **~$15** |

## What TetherLab v1.0.0 Includes

- **Easy Fix Wizard:** Plain-English, tap-through checklists for **Android**, **iPhone**, and **Windows PC**.
- **1-Click Windows Launcher (`.bat`):** Double-click `TetherLab-Boost-Windows.bat` to safely apply MTU, TCP auto-tuning, RSS/RSC, and fast DNS — with `TetherLab-Undo-Windows.bat` rollback.
- **Sustained End-to-End Speed Test:** Quick Check (~10s), Full Test (~20s), and Rigorous Endurance (~35s) with warmup trimming, parallel downloads/uploads, ping percentiles, packet loss, stability, and throttle-drop detection.
- **BDP & MTU Lab:** RFC 1323 window buffer scaling and 464XLAT/GTP-U/VPN packet encapsulation budgeting.
- **OS Script Generator:** Reversible tuning scripts for Windows (`.ps1`), macOS (`.sh`), Linux BBR (`.sh`), and Android ADB.
- **R&D Library:** Backed by USENIX ATC '17, Google BBR, 5Gophers, RFC 8290 FQ-CoDel, and RFC 6877 464XLAT.
