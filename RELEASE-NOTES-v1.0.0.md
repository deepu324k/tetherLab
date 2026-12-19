# TetherLab v1.0.0

**First public release — standalone desktop & mobile app for fixing half-speed 5G hotspots and slow USB tethering.**

## Highlights

- **Installable Desktop & Mobile App (PWA):** Dedicated home-screen and taskbar icon, full-screen standalone window, offline cache, and auto-updates.
- **Windows Portable Bundle (`TetherLab-v1.0.0-Windows-Portable.zip`):** Double-click `TetherLab-App.bat` to launch in a clean standalone window — no website, no terminal, and no developer tools required.
- **1-Click Windows Booster & Undo (`.bat`):** Safely applies MTU (1400/1420 B), TCP auto-tuning, RSS/RSC, Wi-Fi power-save off, and fast DNS (1.1.1.1 / 8.8.8.8) with a matching rollback launcher.
- **Offline Mobile App (`TetherLab-v1.0.0-Mobile-Offline.html`):** Single self-contained file you can save or share to any Android or iPhone device for full offline diagnostics.
- **Sustained Multi-Stream Speed Test:** Quick Check (~10s), Full Test (~20s), and Rigorous Endurance (~35s) with warmup trimming, parallel streaming downloads/uploads, ping percentiles, packet loss, stability, and throttle-drop detection.
- **GitHub Actions CI Workflow:** Automated Android `.apk` and Windows portable build template on every `v*` release tag.
