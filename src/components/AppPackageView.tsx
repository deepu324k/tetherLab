import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Laptop,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  ENGINEERING_SUGGESTIONS,
  generateGithubReadme,
  generateWindowsBatLauncher,
} from '../utils/guidedFixes';
import { generateOptimizationScript } from '../utils/scriptGenerator';
import { recommendedMtuForCarrier } from '../utils/tetherMath';
import type { LinkProfile } from '../utils/types';

interface AppPackageViewProps {
  profile: LinkProfile;
}

function triggerDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AppPackageView({ profile }: AppPackageViewProps) {
  const [ifaceName, setIfaceName] = useState(
    profile.linkMode.startsWith('eth') || profile.linkMode.startsWith('usb')
      ? 'Ethernet 2'
      : 'Wi-Fi'
  );
  const [copiedReadme, setCopiedReadme] = useState(false);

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
      {/* 1-Click Windows App Booster */}
      <section className="surface-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E6EC] pb-5">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#3C4DE0] font-semibold">
              Windows 1-Click Launcher &amp; GitHub Release Kit
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F0F0F]">
              Easy App Pack for Non-Developers
            </h2>
            <p className="text-sm text-[#52525B] leading-relaxed">
              Regular users should never have to open PowerShell. Share these double-click
              Windows files and installable desktop/mobile instructions directly in your GitHub
              release.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#355207] bg-[#F5FCD8] border border-[#CFE37D] px-3 py-1.5 rounded-lg">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Plain-text · Reversible</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          <div className="lg:col-span-4">
            <label
              htmlFor="win-bat-iface"
              className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
            >
              Windows Adapter Name (auto-filled)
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
              Applies MTU {mtu} B, TCP auto-tuning, RSS/RSC &amp; DNS 1.1.1.1.
            </p>
          </div>

          <div className="lg:col-span-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => triggerDownload(boostBat.filename, boostBat.content)}
              className="btn-3d btn-3d-dark px-5 py-3 text-sm"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download 1-Click Boost (.bat)
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(undoBat.filename, undoBat.content)}
              className="btn-3d btn-3d-light px-4 py-3 text-sm"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Download Undo (.bat)
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(winScript.filename, winScript.content)}
              className="btn-3d btn-3d-lime px-4 py-3 text-xs"
            >
              Source .ps1
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-4 text-xs text-[#52525B] leading-relaxed">
          <span className="font-semibold text-[#0F0F0F]">How users run it:</span> Double-click{' '}
          <code className="font-mono text-[#0F0F0F] font-semibold">TetherLab-Boost-Windows.bat</code>{' '}
          → click <strong>Yes</strong> on the Windows permission popup → wait 3 seconds → done. To
          undo everything back to factory defaults, double-click{' '}
          <code className="font-mono text-[#0F0F0F] font-semibold">TetherLab-Undo-Windows.bat</code>.
        </div>
      </section>

      {/* Install as App */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#EEF0FF] border border-[#CFD6FF] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#2E3CC4]">
            <Laptop className="w-4 h-4" aria-hidden="true" />
            <span className="font-mono text-xs uppercase tracking-wider font-semibold">
              Windows App
            </span>
          </div>
          <h3 className="text-base font-bold text-[#0F0F0F]">Install on Edge or Chrome</h3>
          <p className="text-xs text-[#3C3E4A] leading-relaxed">
            Open TetherLab in Edge or Chrome and click the Install icon in the address bar. It
            launches in its own window like a native desktop app with saved test reports.
          </p>
        </div>

        <div className="rounded-2xl bg-[#F5FCD8] border border-[#CFE37D] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#355207]">
            <Smartphone className="w-4 h-4" aria-hidden="true" />
            <span className="font-mono text-xs uppercase tracking-wider font-semibold">
              Android App
            </span>
          </div>
          <h3 className="text-base font-bold text-[#0F0F0F]">Add to Home Screen</h3>
          <p className="text-xs text-[#3A4721] leading-relaxed">
            In Chrome on Android, tap the three-dot menu and choose Add to Home screen / Install
            app. Keep it handy right next to your Hotspot toggle.
          </p>
        </div>

        <div className="rounded-2xl bg-[#ECF6FF] border border-[#CFE4FA] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#174A7C]">
            <Smartphone className="w-4 h-4" aria-hidden="true" />
            <span className="font-mono text-xs uppercase tracking-wider font-semibold">
              iPhone App
            </span>
          </div>
          <h3 className="text-base font-bold text-[#0F0F0F]">Safari Web App</h3>
          <p className="text-xs text-[#2B4661] leading-relaxed">
            Open TetherLab in Safari, tap Share, then Add to Home Screen. It opens full-screen
            without browser bars so you can run speed tests anytime.
          </p>
        </div>
      </section>

      {/* Engineering Suggestions */}
      <section className="surface-card p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-[#E4E6EC] pb-4">
          <Lightbulb className="w-5 h-5 text-[#3C4DE0]" aria-hidden="true" />
          <div>
            <h3 className="font-display text-lg font-bold text-[#0F0F0F]">
              Engineering Suggestions (Fastest Speed &amp; GitHub Launch)
            </h3>
            <p className="text-xs text-[#52525B] mt-0.5">
              Practical hardware and product upgrades worth shipping next in your open-source repo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ENGINEERING_SUGGESTIONS.map((item) => (
            <article
              key={item.id}
              className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-[#3C4DE0] font-semibold">{item.tag}</span>
                <span className="text-[#6E6E78]">
                  {item.impact} · {item.cost}
                </span>
              </div>
              <h4 className="text-base font-bold text-[#0F0F0F]">{item.title}</h4>
              <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Ready-to-Post GitHub README */}
      <section className="surface-card overflow-hidden">
        <div className="px-6 py-4 bg-[#F8F9FB] border-b border-[#E4E6EC] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F0F0F] font-mono">
              README.md · Ready for GitHub
            </h3>
            <p className="text-xs text-[#52525B] mt-0.5">
              Already saved at the root of this project — copy or download for your GitHub repo.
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
              onClick={() => triggerDownload('README.md', readmeText, 'text/markdown;charset=utf-8')}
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
