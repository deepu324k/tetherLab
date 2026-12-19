import { ArrowRight, ArrowUpRight, RotateCcw, Wrench } from 'lucide-react';
import {
  DEFAULT_PROFILE,
  LINK_MODES,
  analyzeWaterfall,
  getLinkMode,
} from '../utils/tetherMath';
import type {
  BenchmarkRun,
  CableRating,
  CarrierType,
  LinkModeId,
  LinkProfile,
} from '../utils/types';

interface OverviewViewProps {
  profile: LinkProfile;
  latestRun: BenchmarkRun | null;
  completedFixCount: number;
  totalFixCount: number;
  projectedGuidedMbps: number;
  onChangeProfile: (next: LinkProfile) => void;
  onOpenEasyFix: () => void;
  onOpenAppPack: () => void;
  onOpenScripts: () => void;
  onOpenBenchmark: () => void;
  onOpenResearch: () => void;
  onOpenTriage: () => void;
}

const SEVERITY_TEXT = {
  nominal: 'text-[#355207]',
  warning: 'text-[#8A5A00]',
  critical: 'text-[#9F1239]',
};

const SEVERITY_BAR = {
  nominal: 'bg-[#84B816]',
  warning: 'bg-[#E59D10]',
  critical: 'bg-[#DC264A]',
};

export function OverviewView({
  profile,
  latestRun,
  completedFixCount,
  totalFixCount,
  projectedGuidedMbps,
  onChangeProfile,
  onOpenEasyFix,
  onOpenAppPack,
  onOpenScripts,
  onOpenBenchmark,
  onOpenResearch,
  onOpenTriage,
}: OverviewViewProps) {
  const analysis = analyzeWaterfall(profile);
  const currentMode = getLinkMode(profile.linkMode);

  const update = <K extends keyof LinkProfile>(key: K, value: LinkProfile[K]) => {
    onChangeProfile({ ...profile, [key]: value });
  };

  const maxScale = Math.max(analysis.baselineMbps, 100);
  let cursorMbps = analysis.baselineMbps;

  return (
    <div className="space-y-10">
      {/* Invisible Tech-Inspired Editorial Dot-Grid Hero */}
      <section className="bg-tech-grid-fade border border-[#E4E6EC] rounded-2xl p-6 sm:p-10 lg:p-14 relative overflow-hidden">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-center">
          <div className="xl:col-span-8 space-y-6">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#52525B]">
              TetherLab v1.0.0 · 5G Hotspot &amp; USB Optimizer
            </p>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] leading-[1.06] text-[#0F0F0F]">
              Stop losing <span className="text-[#8A8A93]">half your speed</span> on hotspot &amp;
              USB tethering
            </h1>
            <p className="text-base sm:text-lg text-[#52525B] max-w-2xl leading-relaxed">
              Pinpoint the exact reason your laptop falls behind your phone’s direct 5G speed —
              whether you use Wi-Fi hotspot or USB — then apply plain-English fixes and run a
              sustained speed test to verify.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenBenchmark}
                className="btn-3d btn-3d-dark px-5 py-3 text-sm"
              >
                Run Full Speed Test
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenEasyFix}
                className="btn-3d btn-3d-lime px-5 py-3 text-sm"
              >
                <Wrench className="w-4 h-4" aria-hidden="true" />
                Easy Fix Guide
              </button>
              <button
                type="button"
                onClick={onOpenAppPack}
                className="btn-3d btn-3d-light px-4 py-3 text-sm"
              >
                Download v1.0 App
              </button>
            </div>
          </div>

          {/* Crisp Editorial Live Summary Card */}
          <div className="xl:col-span-4 surface-card p-6 space-y-5 bg-white/95">
            <div className="flex items-center justify-between border-b border-[#E4E6EC] pb-3">
              <span className="font-mono text-xs text-[#6E6E78]">Active Path</span>
              <span className="font-mono text-xs font-semibold text-[#0F0F0F]">
                {currentMode.shortLabel}
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <span className="block text-xs text-[#6E6E78]">Current Efficiency</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="font-display tabular-nums text-3xl font-bold text-[#0F0F0F]">
                    {analysis.achievedMbps}{' '}
                    <span className="text-sm font-normal text-[#6E6E78]">Mbps</span>
                  </span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#9F1239]">
                    {analysis.efficiencyPct}% of {analysis.baselineMbps}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#ECEEF3] overflow-hidden mt-2">
                  <div
                    className="h-full rounded-full bg-[#0F0F0F] transition-all duration-300"
                    style={{ width: `${analysis.efficiencyPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#F5FCD8] border border-[#CFE37D] p-3.5 flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#355207]">
                  {completedFixCount > 0 ? 'With Your Fixes' : 'Target w/ 1GbE'}
                </span>
                <span className="font-display tabular-nums text-xl font-bold text-[#0F0F0F]">
                  {completedFixCount > 0
                    ? projectedGuidedMbps
                    : analysis.projectedWithEthernetMbps}{' '}
                  Mbps
                </span>
              </div>

              {latestRun && (
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E4E6EC]">
                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-[#6E6E78]">
                      Last Download
                    </span>
                    <span className="font-mono tabular-nums text-sm font-bold text-[#2E3CC4]">
                      {latestRun.downloadMbps} Mbps
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-[#6E6E78]">
                      Last Upload
                    </span>
                    <span className="font-mono tabular-nums text-sm font-bold text-[#355207]">
                      {latestRun.uploadMbps} Mbps
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#E4E6EC] flex items-center justify-between text-xs">
              <span className="font-mono text-[#6E6E78]">
                Fixes: {completedFixCount}/{totalFixCount}
              </span>
              <button
                type="button"
                onClick={onOpenTriage}
                className="font-semibold text-[#3C4DE0] hover:underline"
              >
                Run Triage →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Interactive Gap Analyzer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: User Tethering Inputs */}
        <section
          aria-label="Tethering link configuration"
          className="xl:col-span-5 surface-card p-6 flex flex-col justify-between"
        >
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E6EC] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F0F0F]">
                  Your Tethering Setup
                </h2>
                <p className="text-xs sm:text-sm text-[#52525B] mt-1">
                  Enter phone and laptop speeds to isolate where throughput drops.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChangeProfile(DEFAULT_PROFILE)}
                className="btn-3d btn-3d-light text-xs px-3 py-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="phone-5g-mbps"
                  className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
                >
                  Direct Phone 5G (Mbps)
                </label>
                <input
                  id="phone-5g-mbps"
                  type="number"
                  min={10}
                  max={5000}
                  step={10}
                  value={profile.phone5gMbps}
                  onChange={(e) => update('phone5gMbps', Math.max(10, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono tabular-nums text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
                />
              </div>

              <div>
                <label
                  htmlFor="laptop-mbps"
                  className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
                >
                  Laptop Tethered (Mbps)
                </label>
                <input
                  id="laptop-mbps"
                  type="number"
                  min={1}
                  max={5000}
                  step={5}
                  value={profile.laptopMeasuredMbps}
                  onChange={(e) =>
                    update('laptopMeasuredMbps', Math.max(1, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono tabular-nums text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="link-mode"
                className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
              >
                Active Phone-to-Laptop Link
              </label>
              <select
                id="link-mode"
                value={profile.linkMode}
                onChange={(e) => update('linkMode', e.target.value as LinkModeId)}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
              >
                {LINK_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[#6E6E78] mt-1.5 font-mono">
                {currentMode.duplexType === 'half' ? 'Half-duplex' : 'Full-duplex'} · Cap ~
                {currentMode.realTcpCeilingMbps} Mbps · +{currentMode.addedLatencyMs} ms hop
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="min-w-0">
                <label
                  htmlFor="cable-rating"
                  className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
                >
                  USB / Cable Type
                </label>
                <select
                  id="cable-rating"
                  value={profile.cableRating}
                  onChange={(e) => update('cableRating', e.target.value as CableRating)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
                >
                  <option value="usb2_charge">USB 2.0 / Charge</option>
                  <option value="unknown">Unknown cable</option>
                  <option value="usb3_5g">USB 3.x (5 Gbps)</option>
                  <option value="usb3_10g">USB 3.2 (10 Gbps)</option>
                  <option value="cat6_eth">Cat6 + 1GbE</option>
                </select>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="carrier-type"
                  className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
                >
                  5G Encapsulation
                </label>
                <select
                  id="carrier-type"
                  value={profile.carrierType}
                  onChange={(e) => update('carrierType', e.target.value as CarrierType)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
                >
                  <option value="cgnat_464xlat">464XLAT (1400 B)</option>
                  <option value="standard_5g">5G GTP-U (1420 B)</option>
                  <option value="vpn_wrapped">VPN Tunnel (1360 B)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="current-mtu"
                  className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
                >
                  Laptop MTU (bytes)
                </label>
                <input
                  id="current-mtu"
                  type="number"
                  min={1280}
                  max={1500}
                  step={10}
                  value={profile.currentMtu}
                  onChange={(e) =>
                    update(
                      'currentMtu',
                      Math.max(1280, Math.min(1500, Number(e.target.value) || 1500))
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono tabular-nums text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
                />
              </div>

              <div>
                <label
                  htmlFor="rtt-ms"
                  className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
                >
                  5G Ping (ms)
                </label>
                <input
                  id="rtt-ms"
                  type="number"
                  min={5}
                  max={300}
                  step={1}
                  value={profile.rttMs}
                  onChange={(e) =>
                    update('rttMs', Math.max(5, Math.min(300, Number(e.target.value) || 38)))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono tabular-nums text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#0F0F0F] select-none pt-1">
              <input
                type="checkbox"
                checked={profile.wifiPowerSave}
                onChange={(e) => update('wifiPowerSave', e.target.checked)}
                className="w-4 h-4 rounded border-[#C5CAD6] accent-[#3C4DE0]"
              />
              Laptop Wi-Fi power saving enabled
            </label>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E4E6EC] flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenTriage}
              className="btn-3d btn-3d-cobalt px-4 py-2.5 text-xs"
            >
              Evaluate Bottleneck
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenScripts}
              className="btn-3d btn-3d-light px-4 py-2.5 text-xs"
            >
              OS Scripts
            </button>
          </div>
        </section>

        {/* Right: Loss Waterfall */}
        <section
          aria-label="Throughput loss waterfall"
          className="xl:col-span-7 surface-card p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E4E6EC] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F0F0F]">
                  Where the Missing {analysis.totalGapMbps} Mbps Goes
                </h2>
                <p className="text-xs sm:text-sm text-[#52525B] mt-1">
                  Primary culprit:{' '}
                  <span
                    className={`font-semibold ${SEVERITY_TEXT[analysis.primaryBottleneck.severity]}`}
                  >
                    {analysis.primaryBottleneck.title}
                  </span>
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#6E6E78]">
                {analysis.achievedMbps} / {analysis.baselineMbps} Mbps ({analysis.efficiencyPct}%)
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold text-[#0F0F0F]">Direct phone 5G</span>
                  <span className="font-mono tabular-nums font-semibold text-[#0F0F0F]">
                    {analysis.baselineMbps} Mbps
                  </span>
                </div>
                <div className="h-3.5 bg-[#ECEEF3] rounded-md overflow-hidden">
                  <div className="h-full bg-[#0F0F0F] rounded-md w-full" />
                </div>
              </div>

              {analysis.stages.map((stage) => {
                const startPct = Math.max(0, ((cursorMbps - stage.lossMbps) / maxScale) * 100);
                const widthPct = Math.max(0, (stage.lossMbps / maxScale) * 100);
                cursorMbps = Math.max(0, cursorMbps - stage.lossMbps);

                return (
                  <div key={stage.id} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="text-[#0F0F0F] font-medium">{stage.label}</span>
                      <span
                        className={`font-mono tabular-nums whitespace-nowrap shrink-0 font-semibold ${
                          stage.lossMbps > 0 ? SEVERITY_TEXT[stage.severity] : 'text-[#6E6E78]'
                        }`}
                      >
                        {stage.lossMbps > 0 ? `−${stage.lossMbps} Mbps` : '0 Mbps'}
                      </span>
                    </div>
                    <div className="h-3.5 bg-[#F2F4F8] rounded-md overflow-hidden relative">
                      {stage.lossMbps > 0 ? (
                        <div
                          className={`h-full rounded-md absolute top-0 transition-all duration-200 ${SEVERITY_BAR[stage.severity]}`}
                          style={{
                            left: `${startPct}%`,
                            width: `${Math.max(widthPct, 1.5)}%`,
                          }}
                        />
                      ) : (
                        <div className="h-full flex items-center px-2 text-[10px] font-mono text-[#6E6E78]">
                          Clear
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-[#6E6E78]">{stage.explanation}</p>
                  </div>
                );
              })}

              <div className="space-y-1 pt-3 border-t border-[#E4E6EC]">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold text-[#0F0F0F]">Measured laptop speed</span>
                  <span className="font-mono tabular-nums font-bold text-[#2E3CC4]">
                    {analysis.achievedMbps} Mbps
                  </span>
                </div>
                <div className="h-3.5 bg-[#ECEEF3] rounded-md overflow-hidden">
                  <div
                    className="h-full bg-[#3C4DE0] rounded-md transition-all duration-200"
                    style={{ width: `${(analysis.achievedMbps / maxScale) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E4E6EC] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#F8F9FB] border border-[#E4E6EC] rounded-xl p-4">
              <p className="text-xs text-[#52525B]">After OS + MTU tuning (current link)</p>
              <p className="text-2xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
                {analysis.projectedAfterTuningMbps} Mbps
              </p>
              <p className="text-xs text-[#6E6E78] mt-0.5">
                Capped by {currentMode.shortLabel} ({currentMode.realTcpCeilingMbps} Mbps)
              </p>
            </div>
            <div className="bg-[#F5FCD8] border border-[#CFE37D] rounded-xl p-4">
              <p className="text-xs text-[#355207]">
                With {analysis.recommendedMode.shortLabel} Ethernet tethering
              </p>
              <p className="text-2xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
                {analysis.projectedWithEthernetMbps} Mbps
              </p>
              <p className="text-xs text-[#4C6D10] mt-0.5">
                Full-duplex bypasses Wi-Fi &amp; USB 2.0 RNDIS
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Link Ceiling Comparison Matrix */}
      <section aria-label="Tethering method comparison" className="surface-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E4E6EC] flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F0F0F]">
              Link Ceiling Comparison (Real TCP Throughput)
            </h2>
            <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
              Click any connection row to model it above and see why USB 2.0 trails 5 GHz Wi-Fi.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenResearch}
            className="text-xs font-semibold text-[#3C4DE0] hover:underline"
          >
            See R&amp;D Papers →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#F8F9FB] border-b border-[#E4E6EC] text-xs text-[#52525B]">
                <th className="text-left font-semibold px-6 py-3">Tethering Method</th>
                <th className="text-left font-semibold px-4 py-3">Duplex</th>
                <th className="text-right font-semibold px-4 py-3">Raw PHY</th>
                <th className="text-right font-semibold px-4 py-3">Real TCP Cap</th>
                <th className="text-left font-semibold px-4 py-3 w-48">
                  vs. {analysis.baselineMbps} Mbps
                </th>
                <th className="text-right font-semibold px-6 py-3">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF3]">
              {LINK_MODES.map((m) => {
                const isActive = m.id === profile.linkMode;
                const fillPct = Math.min(100, (m.realTcpCeilingMbps / analysis.baselineMbps) * 100);
                const clearsBaseline = m.realTcpCeilingMbps >= analysis.baselineMbps;

                return (
                  <tr
                    key={m.id}
                    onClick={() => update('linkMode', m.id)}
                    className={`cursor-pointer transition-colors ${
                      isActive ? 'bg-[#EEF0FF]' : 'hover:bg-[#F8F9FB]'
                    }`}
                  >
                    <td className="px-6 py-3.5 font-semibold text-[#0F0F0F] whitespace-nowrap">
                      {m.shortLabel}
                      {isActive && (
                        <span className="ml-2 text-[10px] font-mono text-[#2E3CC4] uppercase">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-[#52525B] whitespace-nowrap">
                      {m.duplexType === 'full' ? 'Full-duplex' : 'Half-duplex'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#6E6E78]">
                      {m.phyRateMbps} Mbps
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[#0F0F0F]">
                      {m.realTcpCeilingMbps} Mbps
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-[#ECEEF3] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              clearsBaseline ? 'bg-[#84B816]' : 'bg-[#E59D10]'
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <span
                          className={`text-xs font-mono tabular-nums w-10 text-right ${
                            clearsBaseline ? 'text-[#355207] font-semibold' : 'text-[#8A5A00]'
                          }`}
                        >
                          {Math.round(fillPct)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#52525B]">
                      +{m.addedLatencyMs} ms
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
