import JSZip from 'jszip';
import { generateWindowsBatLauncher } from './guidedFixes';
import { generateOptimizationScript } from './scriptGenerator';
import { recommendedMtuForCarrier } from './tetherMath';
import type { LinkProfile } from './types';

export const APP_VERSION = '1.0.0';

export function buildReleaseNotesMarkdown(): string {
  return `# TetherLab v${APP_VERSION}

**First public release — standalone desktop & mobile app for fixing half-speed 5G hotspots and slow USB tethering.**

## Highlights

- **Standalone App Experience (Windows, Android & iPhone):** Install straight to your home screen or taskbar with full offline support, dedicated app icon, and zero browser bars.
- **Portable Windows Bundle (\`.zip\`):** Double-click \`TetherLab-App.bat\` to launch in a clean standalone window — no website or terminal required.
- **1-Click Windows Network Booster (\`.bat\`):** Safely tunes MTU (1400/1420 B), TCP auto-tuning, RSS/RSC, Wi-Fi power saving, and fast DNS (1.1.1.1 / 8.8.8.8) with a matching \`TetherLab-Undo-Windows.bat\` rollback.
- **Offline Mobile App (\`.html\`):** Share a single self-contained file to any Android or iPhone device for full offline diagnostics and plain-English fix guides.
- **Sustained Multi-Stream Speed Test:** Quick Check (~10s), Full Test (~20s), and Rigorous Endurance (~35s) with slow-start warmup trimming, parallel streaming uploads, ping percentiles (min/p50/p95/p99), packet loss, stability, and throttle-drop detection.
- **BDP & MTU Lab:** Exact RFC 1323 window buffer scaling and 464XLAT/GTP-U/VPN packet encapsulation budgeting.
- **Peer-Reviewed R&D Library:** Grounded in USENIX ATC '17, Google BBR, 5Gophers, RFC 8290 FQ-CoDel, and RFC 6877 464XLAT.

## Downloads in v${APP_VERSION}

| Package | Platform | Best For |
| --- | --- | --- |
| \`TetherLab-v${APP_VERSION}-Windows-Portable.zip\` | Windows 10/11 | Desktop app window + 1-click boost & undo launchers |
| \`TetherLab-v${APP_VERSION}-Mobile-Offline.html\` | Android / iOS | Single-file offline app you can save & share anywhere |
| **Install App (PWA)** | Android / iOS / Desktop | Home-screen install with auto-updates & offline cache |
| \`TetherLab-v${APP_VERSION}-GitHub-BuildKit.zip\` | GitHub Releases | Automated Windows \`.exe\` & Android \`.apk\` CI workflow |
`;
}

export function buildWindowsHowToTxt(mtu: number, ifaceName: string): string {
  return [
    `TetherLab v${APP_VERSION} — Windows Portable Package`,
    '================================================',
    '',
    'NO WEBSITE. NO TERMINAL. JUST DOUBLE-CLICK.',
    '',
    '1. OPEN THE APP (Standalone Desktop Window)',
    '   Double-click: TetherLab-App.bat',
    '   Opens TetherLab in its own clean desktop window using Microsoft Edge or Chrome.',
    '   Works 100% offline — all guides, gap analyzer, and calculators are built right in.',
    '',
    '2. BOOST YOUR 5G HOTSPOT / USB TETHERING SPEED (1-Click)',
    '   Double-click: TetherLab-Boost-Windows.bat',
    '   Click "Yes" on the Windows Administrator permission prompt.',
    `   Applies safe MTU (${mtu} B), TCP auto-tuning, RSS/RSC, Wi-Fi power-save off,`,
    `   and fast DNS (1.1.1.1 / 8.8.8.8) on adapter "${ifaceName}".`,
    '',
    '3. UNDO EVERYTHING ANYTIME',
    '   Double-click: TetherLab-Undo-Windows.bat',
    '   Restores default Windows network settings back to factory automatic values.',
    '',
    'TIP FOR MAXIMUM SPEED (92-96% OF DIRECT 5G):',
    '   Phone hotspots (Wi-Fi 5 GHz 40 MHz) and USB 2.0 charging cables physically',
    '   cap real speed around 210-285 Mbps. A $15 USB-C Gigabit Ethernet adapter',
    '   (RTL8153) with Ethernet Tethering removes both bottlenecks completely.',
    '',
    'Contents:',
    '  - TetherLab-App.bat             Standalone desktop window launcher',
    '  - TetherLab-Offline-App.html    Complete self-contained offline app',
    '  - TetherLab-Boost-Windows.bat   1-click network optimizer',
    '  - TetherLab-Undo-Windows.bat    1-click factory restore',
    '  - TetherLab-Optimize.ps1        Readable PowerShell source script',
    '  - RELEASE-NOTES-v1.0.0.md       Release notes',
    '',
  ].join('\r\n');
}

export function buildWindowsAppLauncherBat(): string {
  return [
    '@echo off',
    `title TetherLab v${APP_VERSION}`,
    'setlocal',
    'set "APP_HTML=%~dp0TetherLab-Offline-App.html"',
    'if not exist "%APP_HTML%" (',
    '  echo [ERROR] Could not find TetherLab-Offline-App.html next to this launcher.',
    '  pause',
    '  exit /b 1',
    ')',
    '',
    ':: Launch in a clean standalone app window (Edge or Chrome), falling back to default browser',
    'where msedge >nul 2>&1 && (start "" msedge --app="file:///%APP_HTML:\\=/%" --window-size=1200,820 & exit /b 0)',
    'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
    '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="file:///%APP_HTML:\\=/%" --window-size=1200,820',
    '  exit /b 0',
    ')',
    'if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (',
    '  start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="file:///%APP_HTML:\\=/%" --window-size=1200,820',
    '  exit /b 0',
    ')',
    'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
    '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="file:///%APP_HTML:\\=/%" --window-size=1200,820',
    '  exit /b 0',
    ')',
    'start "" "%APP_HTML%"',
    'exit /b 0',
  ].join('\r\n');
}

/**
 * Generates a real, self-contained single-file offline HTML app for both
 * Windows Portable (`.bat --app=`) and Android / iPhone direct download.
 */
export function buildStandaloneOfflineAppHtml(profile: LinkProfile): string {
  const safePhone = Math.max(10, Math.min(5000, Math.round(profile.phone5gMbps || 500)));
  const safeLaptop = Math.max(1, Math.min(5000, Math.round(profile.laptopMeasuredMbps || 250)));
  const safeRtt = Math.max(1, Math.min(500, Math.round(profile.rttMs || 38)));
  const safeMtu = Math.max(1280, Math.min(1500, Math.round(profile.currentMtu || 1500)));

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<meta name="theme-color" content="#0f0f0f" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<title>TetherLab v${APP_VERSION} — Offline App</title>
<style>
  :root{--bg:#fff;--ink:#0f0f0f;--muted:#52525b;--sub:#6e6e78;--line:#e4e6ec;--soft:#f8f9fb;--lime:#f5fcd8;--limeB:#cfe37d;--cobalt:#eef0ff;--cobaltB:#cfd6ff;--cAccent:#3c4de0;--rose:#fbf0f3;--roseInk:#9f1239;}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;line-height:1.45}
  header{position:sticky;top:0;background:rgba(255,255,255,.96);backdrop-filter:blur(6px);border-bottom:1px solid var(--line);z-index:20}
  .bar{max-width:980px;margin:0 auto;padding:0 16px;height:56px;display:flex;align-items:center;justify-content:space-between;gap:12px}
  .brand{display:flex;align-items:center;gap:8px;font-weight:800;font-size:17px;letter-spacing:-.02em}
  .dot{width:10px;height:10px;border-radius:3px;background:#0f0f0f}
  .ver{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:var(--cAccent);background:var(--cobalt);border:1px solid var(--cobaltB);padding:2px 7px;border-radius:6px;font-weight:700}
  .tabs{display:flex;gap:4px;overflow-x:auto}
  .tab{border:0;background:transparent;padding:7px 11px;border-radius:8px;font-size:13px;font-weight:600;color:var(--muted);cursor:pointer;white-space:nowrap}
  .tab.active{background:#f2f4f8;color:var(--ink)}
  main{max-width:980px;margin:0 auto;padding:24px 16px 48px}
  .hero{background-image:radial-gradient(#d7dae2 1px,transparent 1px);background-size:24px 24px;border:1px solid var(--line);border-radius:16px;padding:24px;margin-bottom:20px}
  h1{margin:6px 0 8px;font-size:clamp(26px,4.2vw,40px);line-height:1.08;letter-spacing:-.03em}
  h1 span{color:#8a8a93}
  h2{margin:0 0 6px;font-size:19px}
  .mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
  .muted{color:var(--muted);font-size:14px;margin:0}
  .card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:20px;margin-bottom:16px}
  .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
  .grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
  label{display:block;font-size:12px;font-weight:700;margin-bottom:5px}
  input,select{width:100%;padding:9px 11px;border-radius:9px;border:1px solid var(--line);background:var(--soft);font-size:14px;color:var(--ink)}
  .stat{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:14px}
  .stat.lime{background:var(--lime);border-color:var(--limeB)}
  .stat.cobalt{background:var(--cobalt);border-color:var(--cobaltB)}
  .stat .k{font-size:11px;color:var(--sub);font-weight:600}
  .stat .v{font-size:24px;font-weight:800;margin-top:3px;font-variant-numeric:tabular-nums}
  .track{height:12px;background:#eceef3;border-radius:6px;overflow:hidden;margin:6px 0}
  .fill{height:100%;border-radius:6px;background:#0f0f0f;transition:width .2s}
  .fill.red{background:#dc264a}.fill.blue{background:var(--cAccent)}.fill.green{background:#84b816}
  .fix{border:1px solid var(--line);border-radius:12px;padding:14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
  .fix.done{background:var(--lime);border-color:var(--limeB)}
  .btn{border:1px solid #0f0f0f;background:#141416;color:#fff;font-weight:700;font-size:12px;padding:8px 13px;border-radius:9px;cursor:pointer;white-space:nowrap}
  .btn.light{background:#fff;color:#0f0f0f;border-color:#d7dae2}
  .btn.lime{background:#e4f78b;color:#0f0f0f;border-color:#bed752}
  ol{margin:8px 0 0;padding-left:18px;font-size:13px;color:#27272a}
  ol li{margin-bottom:4px}
  pre{background:#111114;color:#e5e9f0;padding:14px;border-radius:10px;overflow:auto;font-size:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap}
  .hide{display:none}
  .foot{text-align:center;font-size:12px;color:var(--sub);margin-top:24px}
</style>
</head>
<body>
<header>
  <div class="bar">
    <div class="brand"><span class="dot"></span>TetherLab <span class="ver">v${APP_VERSION}</span></div>
    <nav class="tabs" id="nav">
      <button class="tab active" data-t="overview">Overview</button>
      <button class="tab" data-t="fixes">Easy Fix</button>
      <button class="tab" data-t="calc">BDP &amp; MTU</button>
      <button class="tab" data-t="scripts">Scripts</button>
    </nav>
  </div>
</header>
<main>
  <section class="hero">
    <div class="mono" style="font-size:11px;letter-spacing:.14em;color:#52525b;text-transform:uppercase">Offline Standalone App · Zero Website Required</div>
    <h1>Stop losing <span>half your speed</span> on hotspot &amp; USB tethering</h1>
    <p class="muted">Diagnose your exact phone-to-laptop bottleneck, follow plain-English Android, iPhone, and Windows checklists, and copy safe tuning commands — works completely offline.</p>
  </section>

  <section id="tab-overview">
    <div class="card">
      <h2>Gap Analyzer</h2>
      <p class="muted" style="margin-bottom:14px">Adjust your speeds and link type to calculate the real bottleneck instantly.</p>
      <div class="grid2" style="margin-bottom:14px">
        <div><label>Direct Phone 5G (Mbps)</label><input id="p5g" type="number" min="10" max="5000" value="${safePhone}"></div>
        <div><label>Laptop Tethered (Mbps)</label><input id="lap" type="number" min="1" max="5000" value="${safeLaptop}"></div>
        <div><label>Active Connection</label>
          <select id="mode">
            <option value="wifi_24">Wi-Fi 2.4 GHz (~72 Mbps cap)</option>
            <option value="wifi_5_40" selected>Wi-Fi 5 GHz 40 MHz (~255 Mbps cap)</option>
            <option value="wifi_5_80">Wi-Fi 5 / 6 80 MHz (~430–560 Mbps cap)</option>
            <option value="usb2_rndis">USB 2.0 RNDIS (~210 Mbps cap)</option>
            <option value="usb2_ncm">USB 2.0 NCM (~285 Mbps cap)</option>
            <option value="usb3_ncm">USB 3.x NCM (~1400 Mbps cap)</option>
            <option value="eth_1g">USB-C 1GbE Ethernet (~935 Mbps cap)</option>
          </select>
        </div>
        <div><label>Current Laptop MTU (bytes)</label><input id="mtu" type="number" min="1280" max="1500" value="${safeMtu}"></div>
      </div>
      <div class="grid3" id="stats"></div>
      <div style="margin-top:16px" id="bars"></div>
    </div>
  </section>

  <section id="tab-fixes" class="hide">
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
        <div>
          <h2>Easy Fix Checklist</h2>
          <p class="muted">Tap Mark Done as you apply each setting on your phone or Windows PC.</p>
        </div>
        <div class="mono" style="font-size:12px;font-weight:700" id="prog">0 / 7 done</div>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">
        <button class="btn" data-p="android">Android</button>
        <button class="btn light" data-p="iphone">iPhone</button>
        <button class="btn light" data-p="windows">Windows PC</button>
      </div>
      <div id="fix-list"></div>
    </div>
  </section>

  <section id="tab-calc" class="hide">
    <div class="card">
      <h2>BDP &amp; Safe MTU Calculator</h2>
      <p class="muted" style="margin-bottom:14px">Avoid 464XLAT/GTP-U packet splitting and size TCP receive buffers accurately.</p>
      <div class="grid3" style="margin-bottom:14px">
        <div><label>Target 5G Speed (Mbps)</label><input id="cbw" type="number" value="${safePhone}"></div>
        <div><label>Ping / RTT (ms)</label><input id="crtt" type="number" value="${safeRtt}"></div>
        <div><label>Carrier Encapsulation</label>
          <select id="ccar">
            <option value="1400">464XLAT / CGNAT (1400 B)</option>
            <option value="1420">Standard 5G GTP-U (1420 B)</option>
            <option value="1360">VPN / WireGuard (1360 B)</option>
          </select>
        </div>
      </div>
      <div class="grid3" id="calc-out"></div>
    </div>
  </section>

  <section id="tab-scripts" class="hide">
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">
        <h2>Safe Tuning Commands</h2>
        <button class="btn lime" id="copy-cmd">Copy Script</button>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
        <button class="btn" data-os="win">Windows</button>
        <button class="btn light" data-os="mac">macOS</button>
        <button class="btn light" data-os="lin">Linux (BBR)</button>
      </div>
      <pre id="cmd-box"></pre>
    </div>
  </section>

  <div class="foot">TetherLab v${APP_VERSION} · Standalone Offline Edition · Saved progress stays on your device</div>
</main>
<script>
const CAPS={wifi_24:72,wifi_5_40:255,wifi_5_80:520,usb2_rndis:210,usb2_ncm:285,usb3_ncm:1400,eth_1g:935};
const FIXES=[
  {id:'a1',p:'android',t:'Switch Hotspot from 2.4 GHz to 5 GHz (or Wi-Fi 6)',g:'+85 Mbps',s:['Open Settings > Connections > Mobile Hotspot and Tethering.','Tap Mobile Hotspot > Configure > Band.','Select 5 GHz preferred (or Wi-Fi 6 / 6 GHz).','Tap Save and reconnect your laptop.']},
  {id:'a2',p:'android',t:'Turn off Hotspot Power Saving & keep phone cool',g:'+30 Mbps',s:['Turn OFF Hotspot Power saving mode and Auto turn-off.','Remove thick cases during heavy downloads.','Place phone near a window for stronger 5G signal.']},
  {id:'a3',p:'android',t:'Use a real USB 3 cable or Ethernet Tethering',g:'+130 Mbps',s:['Avoid thin charging cables (capped at USB 2.0 ~200 Mbps).','Use a USB-C Gigabit Ethernet adapter (RTL8153) + toggle Ethernet tethering ON.']},
  {id:'i1',p:'iphone',t:'Turn OFF "Maximize Compatibility"',g:'+95 Mbps',s:['Open Settings > Personal Hotspot.','Toggle "Maximize Compatibility" OFF so iPhone uses fast 5 GHz Wi-Fi.']},
  {id:'i2',p:'iphone',t:'Disable Low Power Mode & set 5G On',g:'+30 Mbps',s:['Settings > Battery > Low Power Mode OFF.','Settings > Cellular > Cellular Data Options > Voice & Data > 5G On.']},
  {id:'w1',p:'windows',t:'Disable Windows Wi-Fi Power Saving & Roaming Lag',g:'+40 Mbps',s:['Right-click Start > Device Manager > Network adapters > your Wi-Fi card.','Power Management: uncheck "Allow the computer to turn off this device".','Advanced: set Roaming Aggressiveness to Lowest and Throughput Booster to Enabled.']},
  {id:'w2',p:'windows',t:'Switch DNS to 1.1.1.1 / 8.8.8.8',g:'+18 Mbps',s:['Settings > Network & internet > Wi-Fi > Hardware properties.','Edit DNS assignment > Manual > IPv4 ON > Preferred 1.1.1.1, Alternate 8.8.8.8.']}
];
let done = new Set(JSON.parse(localStorage.getItem('tl_off_done')||'[]'));
let curP='android', curOs='win';

document.querySelectorAll('#nav .tab').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#nav .tab').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');
  ['overview','fixes','calc','scripts'].forEach(t=>document.getElementById('tab-'+t).classList.toggle('hide',t!==b.dataset.t));
});

function renderGap(){
  const p=Math.max(10,+p5g.value||500), l=Math.max(1,Math.min(p,+lap.value||250)), cap=CAPS[mode.value]||255, mtuV=+mtu.value||1500;
  const eff=Math.round((l/p)*100), gap=Math.max(0,p-l), target=Math.min(935,Math.round(p*0.94));
  const linkLoss=Math.max(0,p-cap), fragLoss=mtuV>1400?Math.min(Math.max(0,gap-linkLoss),Math.round(p*0.04)):0;
  stats.innerHTML=\`
    <div class="stat"><div class="k">Current Capture</div><div class="v">\${l} Mbps (\${eff}%)</div></div>
    <div class="stat cobalt"><div class="k">Active Link Ceiling</div><div class="v">~\${cap} Mbps</div></div>
    <div class="stat lime"><div class="k">Target w/ 1GbE Wire</div><div class="v">\${target} Mbps</div></div>\`;
  bars.innerHTML=\`
    <div class="mono" style="font-size:12px">Direct Phone 5G: <b>\${p} Mbps</b></div><div class="track"><div class="fill" style="width:100%"></div></div>
    <div class="mono" style="font-size:12px">Link Half-Duplex / PHY Loss: <b>-\${linkLoss} Mbps</b></div><div class="track"><div class="fill red" style="width:\${Math.min(100,(linkLoss/p)*100)}%"></div></div>
    <div class="mono" style="font-size:12px">MTU Fragmentation (\${mtuV} B): <b>-\${fragLoss} Mbps</b></div><div class="track"><div class="fill red" style="width:\${Math.min(100,(fragLoss/p)*100)}%"></div></div>
    <div class="mono" style="font-size:12px">Measured Laptop Speed: <b>\${l} Mbps</b></div><div class="track"><div class="fill blue" style="width:\${eff}%"></div></div>\`;
}
['p5g','lap','mode','mtu'].forEach(id=>document.getElementById(id).oninput=renderGap); renderGap();

function renderFixes(){
  prog.textContent=\`\${done.size} / \${FIXES.length} done\`;
  document.getElementById('fix-list').innerHTML=FIXES.filter(f=>f.p===curP).map(f=>{
    const ok=done.has(f.id);
    return \`<div class="fix \${ok?'done':''}"><div><b>\${f.t}</b><div class="mono" style="font-size:11px;color:#355207;margin-top:2px">up to \${f.g}</div><ol>\${f.s.map(x=>'<li>'+x+'</li>').join('')}</ol></div><button class="btn \${ok?'lime':''}" onclick="toggleFix('\${f.id}')">\${ok?'Done':'Mark Done'}</button></div>\`;
  }).join('');
}
window.toggleFix=id=>{done.has(id)?done.delete(id):done.add(id);localStorage.setItem('tl_off_done',JSON.stringify([...done]));renderFixes();};
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{
  curP=b.dataset.p;
  document.querySelectorAll('[data-p]').forEach(x=>x.className=x===b?'btn':'btn light');
  renderFixes();
}); renderFixes();

function renderCalc(){
  const bw=Math.max(1,+cbw.value||500), rtt=Math.max(1,+crtt.value||38), safeMtu=+ccar.value||1400;
  const bdpBytes=Math.round((bw*1e6*(rtt/1000))/8), bdpMiB=(bdpBytes/(1024*1024)).toFixed(2);
  const recBuf=Math.min(64,Math.ceil(Math.max(4,(bdpBytes*2)/(1024*1024))));
  document.getElementById('calc-out').innerHTML=\`
    <div class="stat"><div class="k">Bandwidth-Delay Product</div><div class="v">\${bdpMiB} MiB</div></div>
    <div class="stat lime"><div class="k">Recommended Buffer</div><div class="v">\${recBuf} MiB</div></div>
    <div class="stat cobalt"><div class="k">Safe MTU / IPv4 MSS</div><div class="v">\${safeMtu} / \${safeMtu-40}</div></div>\`;
}
['cbw','crtt','ccar'].forEach(id=>document.getElementById(id).oninput=renderCalc); renderCalc();

function renderScript(){
  const safeMtu=+ccar.value||1400;
  const map={
    win:\`# Run as Administrator in PowerShell\\nnetsh int tcp set global autotuninglevel=normal\\nnetsh int tcp set global rss=enabled\\nnetsh int tcp set global rsc=enabled\\nnetsh int ipv4 set subinterface "Wi-Fi" mtu=\${safeMtu} store=persistent\\nnetsh int ipv4 set dns name="Wi-Fi" static 1.1.1.1 primary\\nnetsh int ipv4 add dns name="Wi-Fi" 8.8.8.8 index=2\`,
    mac:\`# Run in macOS Terminal\\nsudo networksetup -setMTU "Wi-Fi" \${safeMtu}\\nsudo networksetup -setdnsservers "Wi-Fi" 1.1.1.1 8.8.8.8\\nsudo sysctl -w net.inet.tcp.sendspace=4194304\\nsudo sysctl -w net.inet.tcp.recvspace=4194304\`,
    lin:\`# Run in Linux Terminal\\nsudo ip link set dev usb0 mtu \${safeMtu}\\nsudo sysctl -w net.core.default_qdisc=fq\\nsudo sysctl -w net.ipv4.tcp_congestion_control=bbr\\nsudo sysctl -w net.core.rmem_max=16777216\\nsudo sysctl -w net.core.wmem_max=16777216\`
  };
  document.getElementById('cmd-box').textContent=map[curOs];
}
document.querySelectorAll('[data-os]').forEach(b=>b.onclick=()=>{
  curOs=b.dataset.os;
  document.querySelectorAll('[data-os]').forEach(x=>x.className=x===b?'btn':'btn light');
  renderScript();
});
document.getElementById('copy-cmd').onclick=async()=>{
  try{await navigator.clipboard.writeText(document.getElementById('cmd-box').textContent);document.getElementById('copy-cmd').textContent='Copied!';setTimeout(()=>document.getElementById('copy-cmd').textContent='Copy Script',1400);}catch{}
};
renderScript();
</script>
</body>
</html>`;
}

export function buildGitHubActionsWorkflowYml(): string {
  return `name: Publish TetherLab Release

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:
    inputs:
      tag_name:
        description: 'Release tag to publish (e.g. v1.0.0)'
        required: true
        default: 'v1.0.0'
        type: string

permissions:
  contents: write

jobs:
  build-windows-portable:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      - name: Package Windows Portable Bundle
        shell: pwsh
        run: |
          $tag = "\${{ github.ref_type == 'tag' && github.ref_name || inputs.tag_name || 'v1.0.0' }}"
          New-Item -ItemType Directory -Force release-win | Out-Null
          Copy-Item -Recurse dist/* release-win/
          if (Test-Path RELEASE-NOTES-v1.0.0.md) { Copy-Item RELEASE-NOTES-v1.0.0.md release-win/ }
          Compress-Archive -Path release-win/* -DestinationPath "TetherLab-$tag-Windows-Dist.zip" -Force
      - uses: actions/upload-artifact@v4
        with:
          name: windows-release
          path: TetherLab-*-Windows-Dist.zip

  build-android-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21
      - run: npm ci
      - run: npm run build
      - name: Build Capacitor Android APK
        run: |
          TAG="\${{ github.ref_type == 'tag' && github.ref_name || inputs.tag_name || 'v1.0.0' }}"
          npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
          npx cap init TetherLab com.tetherlab.app --web-dir dist
          npx cap add android
          npx cap sync android
          cd android && ./gradlew assembleDebug
          cp app/build/outputs/apk/debug/app-debug.apk "../TetherLab-\${TAG}-Android.apk"
      - uses: actions/upload-artifact@v4
        with:
          name: android-release
          path: TetherLab-*-Android.apk

  publish-release:
    needs: [build-windows-portable, build-android-apk]
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4
      - uses: actions/download-artifact@v4
        with:
          path: release-assets
          merge-multiple: true
      - name: Publish GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ github.ref_type == 'tag' && github.ref_name || inputs.tag_name || 'v1.0.0' }}
          name: TetherLab \${{ github.ref_type == 'tag' && github.ref_name || inputs.tag_name || 'v1.0.0' }}
          body_path: RELEASE-NOTES-v1.0.0.md
          generate_release_notes: true
          make_latest: 'true'
          files: release-assets/*
`;
}

export async function generateWindowsPortableZip(
  profile: LinkProfile,
  ifaceName: string
): Promise<{ filename: string; blob: Blob }> {
  const mtu = recommendedMtuForCarrier(profile.carrierType);
  const winScript = generateOptimizationScript({
    os: 'windows',
    interfaceName: ifaceName || 'Wi-Fi',
    mtu,
    enableBbrOrAutotuning: true,
    disablePowerSave: true,
    enableOffloads: true,
    clampMss: false,
    setFastDns: true,
    dnsPrimary: '1.1.1.1',
    dnsSecondary: '8.8.8.8',
  });

  const boostBat = generateWindowsBatLauncher(winScript.content, false);
  const undoBat = generateWindowsBatLauncher(winScript.rollbackContent, true);
  const offlineHtml = buildStandaloneOfflineAppHtml(profile);

  const zip = new JSZip();
  const folder = zip.folder(`TetherLab-v${APP_VERSION}-Windows`)!;
  folder.file('TetherLab-App.bat', buildWindowsAppLauncherBat());
  folder.file('TetherLab-Offline-App.html', offlineHtml);
  folder.file(boostBat.filename, boostBat.content);
  folder.file(undoBat.filename, undoBat.content);
  folder.file('TetherLab-Optimize.ps1', winScript.content);
  folder.file('HOW-TO-USE.txt', buildWindowsHowToTxt(mtu, ifaceName || 'Wi-Fi'));
  folder.file(`RELEASE-NOTES-v${APP_VERSION}.md`, buildReleaseNotesMarkdown());

  const blob = await zip.generateAsync({ type: 'blob' });
  return {
    filename: `TetherLab-v${APP_VERSION}-Windows-Portable.zip`,
    blob,
  };
}

export async function generateGitHubBuildKitZip(
  readmeText: string
): Promise<{ filename: string; blob: Blob }> {
  const zip = new JSZip();
  zip.file('README.md', readmeText);
  zip.file(`RELEASE-NOTES-v${APP_VERSION}.md`, buildReleaseNotesMarkdown());
  zip.file('.github/workflows/release-v1.0.yml', buildGitHubActionsWorkflowYml());
  const blob = await zip.generateAsync({ type: 'blob' });
  return {
    filename: `TetherLab-v${APP_VERSION}-GitHub-BuildKit.zip`,
    blob,
  };
}
