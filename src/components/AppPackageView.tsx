import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Laptop,
  Lightbulb,
  Package,
  RotateCcw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  ENGINEERING_SUGGESTIONS,
  generateGithubReadme,
  generateWindowsBatLauncher,
} from '../utils/guidedFixes';
import {
  APP_VERSION,
  buildReleaseNotesMarkdown,
  buildStandaloneOfflineAppHtml,
  generateGitHubBuildKitZip,
  generateWindowsPortableZip,
} from '../utils/releasePackager';
import { generateOptimizationScript } from '../utils/scriptGenerator';
import { recommendedMtuForCarrier } from '../utils/tetherMath';
import type { LinkProfile } from '../utils/types';
import { PWAInstallButton } from './PWAInstallButton';

interface AppPackageViewProps {
  profile: LinkProfile;
}

function triggerBlobDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function triggerTextDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  triggerBlobDownload(filename, new Blob([content], { type: mime }));
}

export function AppPackageView({ profile }: AppPackageViewProps) {
  const [ifaceName, setIfaceName] = useState(
    profile.linkMode.startsWith('eth') || profile.linkMode.startsWith('usb')
      ? 'Ethernet 2'
      : 'Wi-Fi'
  );
  const [copiedReadme, setCopiedReadme] = useState(false);
  const [buildingWinZip, setBuildingWinZip] = useState(false);
  const [buildingGhZip, setBuildingGhZip] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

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
  const readmeText = generateGithubReadme();
  const releaseNotes = buildReleaseNotesMarkdown();

  const handleDownloadWindowsZip = async () => {
    setBuildingWinZip(true);
    setDownloadStatus(null);
    try {
      const { filename, blob } = await generateWindowsPortableZip(profile, ifaceName || 'Wi-Fi');
      triggerBlobDownload(filename, blob);
      setDownloadStatus(`Downloaded ${filename} — extract and double-click TetherLab-App.bat.`);
    } finally {
      setBuildingWinZip(false);
    }
  };

  const handleDownloadMobileOffline = () => {
    const html = buildStandaloneOfflineAppHtml(profile);
    const filename = `TetherLab-v${APP_VERSION}-Mobile-Offline.html`;
    triggerTextDownload(filename, html, 'text/html;charset=utf-8');
    setDownloadStatus(`Downloaded ${filename} — open it directly on Android or iPhone, no internet needed.`);
  };

  const handleDownloadGitHubKit = async () => {
    setBuildingGhZip(true);
    setDownloadStatus(null);
    try {
      const { filename, blob } = await generateGitHubBuildKitZip(readmeText);
      triggerBlobDownload(filename, blob);
      setDownloadStatus(`Downloaded ${filename} — includes GitHub Actions workflow for APK & Windows builds.`);
    } finally {
      setBuildingGhZip(false);
    }
  };

  const handleCopyReadme = async () => {
    try {
      await navigator.clipboard.writeText(readmeText);
      setCopiedReadme(true);
      setTimeout(() => setCopiedReadme(false), 1800);
    } catch {
      setCopiedReadme(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Release v1.0.0 Official Download Hub */}
      <section className="surface-card p-6 sm:p-8 space-y-6 bg-tech-grid">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E6EC] pb-5">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#0F0F0F] text-[#E4F78B]">
                Release v{APP_VERSION}
              </span>
              <span className="font-mono text-xs text-[#52525B]">
                Standalone Desktop &amp; Mobile Packages
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F0F0F]">
              Download TetherLab v{APP_VERSION}
            </h2>
            <p className="text-sm text-[#52525B] leading-relaxed">
              No website, no terminal, and no developer setup needed. Grab the self-contained
              Windows portable bundle, save the single-file mobile app, or install directly to your
              home screen with offline caching.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#355207] bg-[#F5FCD8] border border-[#CFE37D] px-3 py-1.5 rounded-lg">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Offline-ready · Reversible</span>
          </div>
        </div>

        {/* 3 Primary Download Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Card 1: Windows Portable ZIP */}
          <div className="rounded-2xl bg-white border border-[#E4E6EC] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="inline-flex items-center gap-1.5 text-[#2E3CC4] font-semibold">
                  <Laptop className="w-4 h-4" aria-hidden="true" />
                  Windows 10 / 11
                </span>
                <span className="text-[#6E6E78]">.ZIP Bundle</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F0F0F]">
                Windows Portable App
              </h3>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Packs everything in one folder: <strong>TetherLab-App.bat</strong> (standalone
                window, no browser bar), offline app, 1-click Boost &amp; Undo launchers, PowerShell
                source, and plain-English guide.
              </p>
            </div>
            <button
              type="button"
              disabled={buildingWinZip}
              onClick={handleDownloadWindowsZip}
              className="btn-3d btn-3d-dark w-full py-2.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {buildingWinZip ? 'Packing ZIP...' : 'Download Windows (.zip)'}
            </button>
          </div>

          {/* Card 2: Mobile Offline Single-File App */}
          <div className="rounded-2xl bg-[#F5FCD8] border border-[#CFE37D] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="inline-flex items-center gap-1.5 text-[#355207] font-semibold">
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  Android &amp; iPhone
                </span>
                <span className="text-[#4C6D10]">Single File</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F0F0F]">
                Mobile Offline App
              </h3>
              <p className="text-xs text-[#3A4721] leading-relaxed">
                Download one self-contained app file you can save on your phone or share via
                WhatsApp, AirDrop, or Quick Share. Opens instantly with Gap Analyzer, Easy Fix
                checklists, and BDP/MTU tools offline.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadMobileOffline}
              className="btn-3d btn-3d-dark w-full py-2.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download Mobile App (.html)
            </button>
          </div>

          {/* Card 3: Direct Install (PWA) */}
          <div className="rounded-2xl bg-[#EEF0FF] border border-[#CFD6FF] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="inline-flex items-center gap-1.5 text-[#2E3CC4] font-semibold">
                  <Package className="w-4 h-4" aria-hidden="true" />
                  Installable App
                </span>
                <span className="text-[#2E3CC4]">v{APP_VERSION}</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F0F0F]">
                Install to Home Screen
              </h3>
              <p className="text-xs text-[#3C3E4A] leading-relaxed">
                Install TetherLab right onto your Android home screen, iPhone dock, or Windows
                taskbar with its own app icon, full-screen standalone window, and automatic offline
                caching.
              </p>
            </div>
            <PWAInstallButton variant="card" />
          </div>
        </div>

        {downloadStatus && (
          <div
            role="status"
            className="rounded-xl bg-white border border-[#CFE37D] px-4 py-3 text-xs text-[#2F4706] flex items-center gap-2 font-medium"
          >
            <Check className="w-4 h-4 text-[#355207] shrink-0" aria-hidden="true" />
            <span>{downloadStatus}</span>
          </div>
        )}
      </section>

      {/* Standalone 1-Click Windows Network Booster */}
      <section className="surface-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E6EC] pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0F0F0F]">
              Standalone Windows Adapter Booster (.bat)
            </h3>
            <p className="text-xs sm:text-sm text-[#52525B] mt-1">
              Already included inside the Portable ZIP above, or grab just the quick 1-click boost
              and undo files matched to your adapter.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          <div className="lg:col-span-4">
            <label
              htmlFor="win-bat-iface"
              className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
            >
              Windows Adapter Name
            </label>
            <input
              id="win-bat-iface"
              type="text"
              value={ifaceName}
              onChange={(e) => setIfaceName(e.target.value)}
              placeholder="Wi-Fi or Ethernet 2"
              className="w-full px-3 py-2.5 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
            />
            <p className="text-xs text-[#6E6E78] mt-1.5">
              Tunes MTU {mtu} B, TCP auto-tuning, RSS/RSC &amp; DNS 1.1.1.1.
            </p>
          </div>

          <div className="lg:col-span-8 flex flex-wrap items-center gap-3 lg:pb-6">
            <button
              type="button"
              onClick={() => triggerTextDownload(boostBat.filename, boostBat.content)}
              className="btn-3d btn-3d-dark px-5 py-2.5 text-xs sm:text-sm"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              1-Click Boost (.bat)
            </button>
            <button
              type="button"
              onClick={() => triggerTextDownload(undoBat.filename, undoBat.content)}
              className="btn-3d btn-3d-light px-4 py-2.5 text-xs sm:text-sm"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Undo Restore (.bat)
            </button>
            <button
              type="button"
              onClick={() => triggerTextDownload(winScript.filename, winScript.content)}
              className="btn-3d btn-3d-lime px-4 py-2.5 text-xs sm:text-sm"
            >
              Source .ps1
            </button>
          </div>
        </div>
      </section>

      {/* GitHub Release Kit & Auto-Build APK/EXE Workflow */}
      <section className="surface-card p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E6EC] pb-4">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#3C4DE0] font-semibold">
              Publish to GitHub Releases
            </p>
            <h3 className="font-display text-lg font-bold text-[#0F0F0F] mt-0.5">
              Auto-Build Android APK &amp; Windows Bundle
            </h3>
            <p className="text-xs sm:text-sm text-[#52525B] mt-1 leading-relaxed">
              Includes a ready-to-run GitHub Actions workflow (<code>.github/workflows/release-v1.0.yml</code>)
              that automatically compiles a downloadable Android <strong>.apk</strong> and Windows
              bundle whenever you push a <code>v1.0.0</code> tag.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={buildingGhZip}
              onClick={handleDownloadGitHubKit}
              className="btn-3d btn-3d-cobalt px-4 py-2.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {buildingGhZip ? 'Packing...' : 'Download GitHub Build Kit (.zip)'}
            </button>
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  `RELEASE-NOTES-v${APP_VERSION}.md`,
                  releaseNotes,
                  'text/markdown;charset=utf-8'
                )
              }
              className="btn-3d btn-3d-light px-3.5 py-2.5 text-xs"
            >
              Release Notes (.md)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {ENGINEERING_SUGGESTIONS.map((item) => (
            <article
              key={item.id}
              className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-4 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-[#3C4DE0] font-semibold inline-flex items-center gap-1">
                  <Lightbulb className="w-3 h-3" aria-hidden="true" />
                  {item.tag}
                </span>
                <span className="text-[#6E6E78]">
                  {item.impact} · {item.cost}
                </span>
              </div>
              <h4 className="text-sm font-bold text-[#0F0F0F]">{item.title}</h4>
              <p className="text-xs text-[#52525B] leading-relaxed">{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Clean README.md Preview */}
      <section className="surface-card overflow-hidden">
        <div className="px-6 py-4 bg-[#F8F9FB] border-b border-[#E4E6EC] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F0F0F] font-mono">
              README.md · Release v{APP_VERSION}
            </h3>
            <p className="text-xs text-[#52525B] mt-0.5">
              Clean product page for your GitHub repository — no dev-server clutter.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyReadme}
              className="btn-3d btn-3d-light text-xs px-3 py-1.5"
            >
              {copiedReadme ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#355207]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy README
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => triggerTextDownload('README.md', readmeText, 'text/markdown;charset=utf-8')}
              className="btn-3d btn-3d-dark text-xs px-3 py-1.5"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download
            </button>
          </div>
        </div>
        <pre className="p-5 text-xs leading-relaxed font-mono text-[#E5E9F0] whitespace-pre-wrap break-words max-h-80 overflow-y-auto bg-[#111114]">
          <code>{readmeText}</code>
        </pre>
      </section>
    </div>
  );
}
