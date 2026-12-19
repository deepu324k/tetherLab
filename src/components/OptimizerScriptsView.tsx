import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { generateOptimizationScript } from '../utils/scriptGenerator';
import { recommendedMtuForCarrier } from '../utils/tetherMath';
import type { LaptopOS, LinkProfile, ScriptOptions } from '../utils/types';

interface OptimizerScriptsViewProps {
  profile: LinkProfile;
  onChangeOs: (os: LaptopOS) => void;
}

const OS_TABS: { id: LaptopOS; label: string; defaultIface: string }[] = [
  { id: 'windows', label: 'Windows', defaultIface: 'Wi-Fi' },
  { id: 'macos', label: 'macOS', defaultIface: 'Wi-Fi' },
  { id: 'linux', label: 'Linux', defaultIface: 'usb0' },
  { id: 'android', label: 'Android ADB', defaultIface: 'rndis0' },
];

export function OptimizerScriptsView({ profile, onChangeOs }: OptimizerScriptsViewProps) {
  const recommendedMtu = recommendedMtuForCarrier(profile.carrierType);
  const [ifaceByOs, setIfaceByOs] = useState<Record<LaptopOS, string>>({
    windows:
      profile.linkMode.startsWith('eth') || profile.linkMode.startsWith('usb')
        ? 'Ethernet 2'
        : 'Wi-Fi',
    macos: profile.linkMode.startsWith('eth') ? 'USB 10/100/1000 LAN' : 'Wi-Fi',
    linux: profile.linkMode.startsWith('wifi') ? 'wlan0' : 'usb0',
    android: 'rndis0',
  });
  const [mtu, setMtu] = useState<number>(recommendedMtu);
  const [enableBbrOrAutotuning, setEnableBbrOrAutotuning] = useState(true);
  const [disablePowerSave, setDisablePowerSave] = useState(true);
  const [enableOffloads, setEnableOffloads] = useState(true);
  const [clampMss, setClampMss] = useState(true);
  const [setFastDns, setSetFastDns] = useState(true);
  const [showRollback, setShowRollback] = useState(false);
  const [copied, setCopied] = useState(false);

  const options: ScriptOptions = {
    os: profile.laptopOs,
    interfaceName: ifaceByOs[profile.laptopOs] || 'Wi-Fi',
    mtu,
    enableBbrOrAutotuning,
    disablePowerSave,
    enableOffloads,
    clampMss,
    setFastDns,
    dnsPrimary: '1.1.1.1',
    dnsSecondary: '8.8.8.8',
  };

  const script = generateOptimizationScript(options);
  const activeCode = showRollback ? script.rollbackContent : script.content;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const filename = showRollback ? `rollback-${script.filename}` : script.filename;
    const blob = new Blob([activeCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="surface-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E6EC] pb-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F0F0F]">
            OS-Level Tuning Script Generator
          </h2>
          <p className="text-sm text-[#52525B] mt-1">
            Reversible command scripts for power users matched to your MTU and TCP settings.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Target operating system"
          className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F8] border border-[#E4E6EC] rounded-lg"
        >
          {OS_TABS.map((tab) => {
            const active = profile.laptopOs === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onChangeOs(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'bg-[#0F0F0F] text-white' : 'text-[#52525B] hover:text-[#0F0F0F]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-5">
          {profile.laptopOs !== 'android' && (
            <div>
              <label
                htmlFor="iface-name"
                className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
              >
                Interface / Service Name
              </label>
              <input
                id="iface-name"
                type="text"
                value={ifaceByOs[profile.laptopOs]}
                onChange={(e) =>
                  setIfaceByOs({ ...ifaceByOs, [profile.laptopOs]: e.target.value })
                }
                placeholder="e.g. Wi-Fi, Ethernet 2, usb0"
                className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
              />
            </div>
          )}

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="script-mtu" className="text-xs font-semibold text-[#0F0F0F]">
                Target MTU (bytes)
              </label>
              <span className="text-xs font-mono tabular-nums text-[#3C4DE0] font-semibold">
                Rec: {recommendedMtu}
              </span>
            </div>
            <input
              id="script-mtu"
              type="number"
              min={1280}
              max={1500}
              step={10}
              value={mtu}
              onChange={(e) =>
                setMtu(Math.max(1280, Math.min(1500, Number(e.target.value) || recommendedMtu)))
              }
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono tabular-nums text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
            />
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {[1360, 1400, 1420, 1500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setMtu(preset)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                    mtu === preset
                      ? 'border-[#3C4DE0] bg-[#EEF0FF] text-[#2E3CC4] font-semibold'
                      : 'border-[#E4E6EC] text-[#52525B] hover:bg-[#F8F9FB]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {profile.laptopOs !== 'android' && (
            <div className="space-y-3 pt-2 border-t border-[#E4E6EC]">
              <p className="text-xs font-semibold text-[#0F0F0F]">Included Optimizations</p>
              <label className="flex items-start gap-2.5 text-sm text-[#0F0F0F]">
                <input
                  type="checkbox"
                  checked={enableBbrOrAutotuning}
                  onChange={(e) => setEnableBbrOrAutotuning(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-[#C5CAD6] accent-[#3C4DE0]"
                />
                <span>
                  {profile.laptopOs === 'linux'
                    ? 'Enable TCP BBR & 16 MiB socket buffers'
                    : profile.laptopOs === 'windows'
                    ? 'TCP Auto-Tuning, RSS & RSC burst scaling'
                    : 'Expand macOS TCP send/receive buffers (16 MiB)'}
                </span>
              </label>

              {(profile.laptopOs === 'windows' || profile.laptopOs === 'linux') && (
                <>
                  <label className="flex items-start gap-2.5 text-sm text-[#0F0F0F]">
                    <input
                      type="checkbox"
                      checked={disablePowerSave}
                      onChange={(e) => setDisablePowerSave(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded border-[#C5CAD6] accent-[#3C4DE0]"
                    />
                    <span>Disable NIC power saving &amp; roaming lag</span>
                  </label>
                  <label className="flex items-start gap-2.5 text-sm text-[#0F0F0F]">
                    <input
                      type="checkbox"
                      checked={enableOffloads}
                      onChange={(e) => setEnableOffloads(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded border-[#C5CAD6] accent-[#3C4DE0]"
                    />
                    <span>Enable checksum &amp; packet coalescing offloads</span>
                  </label>
                </>
              )}

              {profile.laptopOs === 'linux' && (
                <label className="flex items-start gap-2.5 text-sm text-[#0F0F0F]">
                  <input
                    type="checkbox"
                    checked={clampMss}
                    onChange={(e) => setClampMss(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-[#C5CAD6] accent-[#3C4DE0]"
                  />
                  <span>Clamp TCP MSS to {mtu - 40} bytes via iptables</span>
                </label>
              )}

              {profile.laptopOs !== 'linux' && (
                <label className="flex items-start gap-2.5 text-sm text-[#0F0F0F]">
                  <input
                    type="checkbox"
                    checked={setFastDns}
                    onChange={(e) => setSetFastDns(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-[#C5CAD6] accent-[#3C4DE0]"
                  />
                  <span>Pin fast direct DNS (1.1.1.1 / 8.8.8.8)</span>
                </label>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-[#E4E6EC] space-y-2">
            <p className="text-xs font-semibold text-[#0F0F0F]">How to run</p>
            <ol className="space-y-2 text-xs text-[#52525B] list-decimal pl-4">
              {script.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        </div>

        {/* High-contrast Dark Code Output Box */}
        <div className="lg:col-span-8 flex flex-col border border-[#23242A] rounded-xl overflow-hidden bg-[#111114] text-[#E5E9F0]">
          <div className="px-4 py-3 bg-[#191A1F] border-b border-[#2A2C34] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono text-white font-semibold">
                {showRollback ? `rollback-${script.filename}` : script.filename}
              </span>
              <span className="text-[#6E7685]">·</span>
              <span className="text-[#A0A8B8]">{script.requiresElevation}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRollback((prev) => !prev)}
                className="btn-3d btn-3d-light text-xs px-2.5 py-1.5"
              >
                {showRollback ? 'View Optimizer' : 'View Rollback'}
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="btn-3d btn-3d-light text-xs px-2.5 py-1.5"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#355207]" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="btn-3d btn-3d-lime text-xs px-3 py-1.5"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download
              </button>
            </div>
          </div>

          <pre className="p-5 overflow-x-auto text-xs leading-relaxed font-mono flex-1 text-[#DCE2EC] whitespace-pre-wrap break-words">
            <code>{activeCode}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
