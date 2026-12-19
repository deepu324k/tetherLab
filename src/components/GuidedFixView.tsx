import { useState } from 'react';
import { ArrowRight, Check, Laptop, RotateCcw, Smartphone } from 'lucide-react';
import {
  GUIDED_FIXES,
  calculateGuidedProjection,
  type FixPlatform,
  type RelayId,
} from '../utils/guidedFixes';
import type { LinkProfile } from '../utils/types';

interface GuidedFixViewProps {
  profile: LinkProfile;
  completedIds: string[];
  onToggleFix: (id: string, relayId: RelayId) => void;
  onResetFixes: () => void;
  onOpenAppPack: () => void;
  onOpenBenchmark: () => void;
}

const PLATFORM_TABS: { id: FixPlatform; label: string; icon: typeof Smartphone }[] = [
  { id: 'android', label: 'Android', icon: Smartphone },
  { id: 'iphone', label: 'iPhone', icon: Smartphone },
  { id: 'windows', label: 'Windows PC', icon: Laptop },
];

const CHECKPOINT_LABELS: { id: RelayId; code: string; name: string }[] = [
  { id: 'rf_band', code: '01', name: '5 GHz Band' },
  { id: 'power_save', code: '02', name: 'No Sleep' },
  { id: 'mtu_clamp', code: '03', name: 'MTU Align' },
  { id: 'dns_fast', code: '04', name: 'Fast DNS' },
  { id: 'usb_cable', code: '05', name: 'USB 3.x' },
  { id: 'eth_bypass', code: '06', name: '1GbE Wire' },
];

export function GuidedFixView({
  profile,
  completedIds,
  onToggleFix,
  onResetFixes,
  onOpenAppPack,
  onOpenBenchmark,
}: GuidedFixViewProps) {
  const [platform, setPlatform] = useState<FixPlatform>(
    profile.phonePlatform === 'ios' ? 'iphone' : 'android'
  );
  const [expandedId, setExpandedId] = useState<string | null>(
    profile.phonePlatform === 'ios' ? 'iphone_maximize_compat' : 'android_5ghz_band'
  );

  const projection = calculateGuidedProjection(profile, completedIds);
  const visibleFixes = GUIDED_FIXES.filter((f) => f.platform === platform);
  const progressPct = Math.round((projection.completedCount / projection.totalCount) * 100);

  return (
    <div className="space-y-6">
      {/* Summary & Optimization Progress Card */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E6EC] pb-5">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#3C4DE0] font-semibold">
              Easy Fix Wizard · Zero Terminal Required
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F0F0F]">
              {projection.plainCulprit.headline}
            </h2>
            <p className="text-sm text-[#52525B] leading-relaxed">
              {projection.plainCulprit.explanation}
            </p>
          </div>

          <button
            type="button"
            onClick={onResetFixes}
            className="btn-3d btn-3d-light px-3.5 py-2 text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Checklist
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-3.5">
              <p className="text-[11px] text-[#6E6E78]">Now</p>
              <p className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
                {projection.baseMbps}
              </p>
              <p className="text-[11px] font-mono text-[#6E6E78]">Mbps</p>
            </div>
            <div className="rounded-xl bg-[#F5FCD8] border border-[#CFE37D] p-3.5">
              <p className="text-[11px] text-[#355207]">Projected</p>
              <p className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
                {projection.projectedMbps}
              </p>
              <p className="text-[11px] font-mono text-[#355207]">
                +{projection.recoveredMbps} Mbps
              </p>
            </div>
            <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-3.5">
              <p className="text-[11px] text-[#6E6E78]">5G Capture</p>
              <p className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
                {projection.efficiencyPct}%
              </p>
              <p className="text-[11px] font-mono text-[#6E6E78]">of {profile.phone5gMbps}</p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-mono text-[#52525B]">Optimization Progress</span>
              <span className="font-mono tabular-nums font-semibold text-[#0F0F0F] whitespace-nowrap shrink-0">
                {projection.completedCount}/{projection.totalCount} steps ({progressPct}%)
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {CHECKPOINT_LABELS.map((r) => {
                const active = projection.relaysUnlocked[r.id];
                return (
                  <div
                    key={r.id}
                    className={`rounded-lg border px-2.5 py-2 transition-colors ${
                      active
                        ? 'bg-[#F5FCD8] border-[#CFE37D] text-[#355207]'
                        : 'bg-[#F8F9FB] border-[#E4E6EC] text-[#6E6E78]'
                    }`}
                  >
                    <p className="font-mono text-[10px] opacity-80">{r.code}</p>
                    <p className="text-xs font-semibold truncate">{r.name}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Platform Switcher & Plain-English Step Cards */}
      <section className="surface-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E6EC] pb-4">
          <div
            role="tablist"
            aria-label="Choose your device"
            className="flex flex-wrap items-center gap-2"
          >
            {PLATFORM_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = platform === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => {
                    setPlatform(tab.id);
                    const first = GUIDED_FIXES.find((f) => f.platform === tab.id);
                    setExpandedId(first?.id ?? null);
                  }}
                  className={`btn-3d px-4 py-2 text-xs ${
                    active ? 'btn-3d-dark' : 'btn-3d-light'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenAppPack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3C4DE0] hover:underline whitespace-nowrap"
          >
            Download 1-Click Windows .bat
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3">
          {visibleFixes.map((fix, idx) => {
            const done = completedIds.includes(fix.id);
            const isOpen = expandedId === fix.id;
            return (
              <div
                key={fix.id}
                className={`rounded-xl border transition-colors ${
                  done
                    ? 'bg-[#F5FCD8]/65 border-[#CFE37D]'
                    : 'bg-[#FFFFFF] border-[#E4E6EC] hover:border-[#C5CAD6]'
                }`}
              >
                <div className="p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : fix.id)}
                    className="flex items-start gap-3.5 text-left flex-1 min-w-0"
                  >
                    <span className="font-mono text-xs text-[#6E6E78] pt-0.5 shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-base font-bold text-[#0F0F0F] leading-snug">
                        {fix.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#52525B]">{fix.whyItHelps}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-mono">
                        <span className="text-[#355207] font-semibold">
                          up to +{fix.estimatedGainMbps} Mbps
                        </span>
                        <span className="text-[#6E6E78]">· {fix.difficulty}</span>
                        <span className="text-[#6E6E78]">
                          · {isOpen ? 'Hide steps' : 'Show steps'}
                        </span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFix(fix.id, fix.relayId)}
                    aria-pressed={done}
                    className={`btn-3d px-3.5 py-2 text-xs shrink-0 ${
                      done ? 'btn-3d-lime' : 'btn-3d-dark'
                    }`}
                  >
                    {done ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Done
                      </>
                    ) : (
                      'Mark Done'
                    )}
                  </button>
                </div>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-[#E4E6EC] ml-0 sm:ml-8">
                    <ol className="space-y-2.5 text-sm text-[#0F0F0F] list-decimal pl-5">
                      {fix.steps.map((step, sIdx) => (
                        <li key={sIdx} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-[#E4E6EC] flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-[#52525B]">
            {projection.nextBestFix ? (
              <>
                Biggest next win:{' '}
                <span className="font-semibold text-[#0F0F0F]">
                  {projection.nextBestFix.title}
                </span>
              </>
            ) : (
              <span className="text-[#355207] font-semibold">
                All fixes checked off — run System Test to verify your real speed gain.
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenBenchmark}
            className="btn-3d btn-3d-cobalt px-4 py-2 text-xs"
          >
            Test Boosted Speed
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
