import { useState } from 'react';
import { Activity, AlertCircle } from 'lucide-react';
import { ENGINEERING_REFERENCE, HARDWARE_COMPARISON } from '../utils/referenceData';
import type { DiagnosisResponse, LinkProfile } from '../utils/types';

interface TriageViewProps {
  profile: LinkProfile;
  onChangeSymptoms: (text: string) => void;
}

const CHOICE_LABELS: Record<string, string> = {
  wifi_radio_ceiling: 'Wi-Fi radio / half-duplex ceiling',
  usb2_rndis_ceiling: 'USB 2.0 PHY & RNDIS overhead',
  mtu_fragmentation: 'MTU / 464XLAT fragmentation',
  tcp_window_bdp: 'TCP window / BDP buffer limit',
  carrier_hotspot_throttle: 'Carrier hotspot QCI / TTL throttle',
  switch_ethernet_tether: 'Switch to USB-C 1GbE/2.5GbE Ethernet tethering',
  upgrade_wifi6_80mhz: 'Enable Wi-Fi 6 / 5 GHz 80 MHz hotspot band',
  upgrade_usb3_ncm: 'Upgrade to USB 3.x cable + NCM driver',
  apply_os_mtu_tcp: 'Lower MTU to 1400–1420 B & tune TCP buffers',
  audit_carrier_plan: 'Test Ethernet vs phone to isolate carrier cap',
  other: 'Other / near-native throughput',
};

export function TriageView({ profile, onChangeSymptoms }: TriageViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResponse | null>(null);

  const runDecisionTriage = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) {
        setDiagnosis(null);
        setError(data?.error || `Diagnosis request failed (HTTP ${res.status}).`);
        return;
      }
      setDiagnosis(data as DiagnosisResponse);
    } catch (err: unknown) {
      setDiagnosis(null);
      setError(err instanceof Error ? err.message : 'Unable to reach /api/diagnose.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Decision 2 Triage Panel */}
      <section className="surface-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E6EC] pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#3C4DE0] font-semibold mb-1">
              Probabilistic Root-Cause Scan
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F0F0F]">
              Calibrated Bottleneck Triage
            </h2>
            <p className="text-sm text-[#52525B] mt-1">
              Score bottleneck probabilities, USB cable risk, carrier throttling likelihood, and
              severity from your link profile.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={runDecisionTriage}
            className="btn-3d btn-3d-dark px-5 py-2.5 text-sm"
          >
            <Activity className="w-4 h-4" aria-hidden="true" />
            {loading ? 'Scanning...' : 'Evaluate Setup'}
          </button>
        </div>

        <div>
          <label
            htmlFor="symptoms-input"
            className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
          >
            Observed Symptoms &amp; Hardware Notes
          </label>
          <textarea
            id="symptoms-input"
            rows={2}
            value={profile.symptoms}
            onChange={(e) => onChangeSymptoms(e.target.value)}
            placeholder="Describe what you see (e.g., laptop gets half my phone's speed on hotspot, or USB tethering feels slower than Wi-Fi)..."
            className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm text-[#0F0F0F] resize-none focus:bg-white focus:border-[#3C4DE0]"
          />
          <p className="text-xs font-mono text-[#6E6E78] mt-1.5">
            Snapshot: {profile.phone5gMbps} Mbps phone → {profile.laptopMeasuredMbps} Mbps laptop ·{' '}
            {profile.linkMode} · MTU {profile.currentMtu} B · {profile.rttMs} ms RTT
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-[#FFF8E6] border border-[#F2D58F] text-sm text-[#664200] flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#9A6500]" aria-hidden="true" />
            <div>
              <p className="font-semibold">Live evaluation unavailable</p>
              <p className="text-xs mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {diagnosis && (
          <div className="space-y-5 pt-2">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {diagnosis.answers.primary_bottleneck && (
                <div className="bg-[#F8F9FB] border border-[#E4E6EC] rounded-xl p-4 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#0F0F0F]">Primary Bottleneck</h3>
                    <span className="text-xs font-mono tabular-nums text-[#6E6E78]">
                      {(diagnosis.answers.primary_bottleneck.confidence * 100).toFixed(0)}% conf
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#9F1239]">
                    {CHOICE_LABELS[diagnosis.answers.primary_bottleneck.choice] ??
                      diagnosis.answers.primary_bottleneck.choice}
                  </p>
                  <div className="space-y-1.5 pt-1">
                    {Object.entries(diagnosis.answers.primary_bottleneck.probabilities)
                      .sort(([, a], [, b]) => b - a)
                      .slice(0, 4)
                      .map(([key, prob]) => (
                        <div key={key} className="grid grid-cols-12 items-center gap-2 text-xs">
                          <span className="col-span-7 truncate text-[#52525B]">
                            {CHOICE_LABELS[key] ?? key}
                          </span>
                          <div className="col-span-3 h-2 bg-[#ECEEF3] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#DC264A] rounded-full"
                              style={{ width: `${Math.round(prob * 100)}%` }}
                            />
                          </div>
                          <span className="col-span-2 text-right font-mono tabular-nums text-[#0F0F0F]">
                            {Math.round(prob * 100)}%
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {diagnosis.answers.recommended_next_path && (
                <div className="bg-[#F8F9FB] border border-[#E4E6EC] rounded-xl p-4 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#0F0F0F]">Recommended First Move</h3>
                    <span className="text-xs font-mono tabular-nums text-[#6E6E78]">
                      {(diagnosis.answers.recommended_next_path.confidence * 100).toFixed(0)}% conf
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#355207]">
                    {CHOICE_LABELS[diagnosis.answers.recommended_next_path.choice] ??
                      diagnosis.answers.recommended_next_path.choice}
                  </p>
                  <div className="space-y-1.5 pt-1">
                    {Object.entries(diagnosis.answers.recommended_next_path.probabilities)
                      .sort(([, a], [, b]) => b - a)
                      .slice(0, 4)
                      .map(([key, prob]) => (
                        <div key={key} className="grid grid-cols-12 items-center gap-2 text-xs">
                          <span className="col-span-7 truncate text-[#52525B]">
                            {CHOICE_LABELS[key] ?? key}
                          </span>
                          <div className="col-span-3 h-2 bg-[#ECEEF3] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#84B816] rounded-full"
                              style={{ width: `${Math.round(prob * 100)}%` }}
                            />
                          </div>
                          <span className="col-span-2 text-right font-mono tabular-nums text-[#0F0F0F]">
                            {Math.round(prob * 100)}%
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#F8F9FB] border border-[#E4E6EC] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E4E6EC]">
              {diagnosis.answers.usb_cable_suspect && (
                <div className="p-4">
                  <p className="text-xs text-[#6E6E78]">USB 2.0 / RNDIS Suspect</p>
                  <p className="text-xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
                    {Math.round(diagnosis.answers.usb_cable_suspect.noul * 100)}%
                  </p>
                </div>
              )}
              {diagnosis.answers.carrier_throttle_suspect && (
                <div className="p-4">
                  <p className="text-xs text-[#6E6E78]">Carrier Throttle Suspect</p>
                  <p className="text-xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
                    {Math.round(diagnosis.answers.carrier_throttle_suspect.noul * 100)}%
                  </p>
                </div>
              )}
              {diagnosis.answers.hardware_upgrade_needed && (
                <div className="p-4">
                  <p className="text-xs text-[#6E6E78]">1GbE Adapter Recommended</p>
                  <p className="text-xl font-mono tabular-nums font-bold text-[#355207] mt-1">
                    {Math.round(diagnosis.answers.hardware_upgrade_needed.noul * 100)}%
                  </p>
                </div>
              )}
              {diagnosis.answers.throughput_severity && (
                <div className="p-4">
                  <p className="text-xs text-[#6E6E78]">Loss Severity (0–3)</p>
                  <p className="text-xl font-mono tabular-nums font-bold text-[#9F1239] mt-1">
                    {diagnosis.answers.throughput_severity.score.toFixed(2)} / 3
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Engineering Root-Cause Reference */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F0F0F]">
            Engineering Root-Cause Reference
          </h2>
          <p className="text-sm text-[#52525B] mt-0.5">
            The exact physics and OS bottlenecks behind 5G hotspot and USB tethering loss.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ENGINEERING_REFERENCE.map((item) => (
            <article key={item.id} className="surface-card p-5 space-y-2.5">
              <div className="text-xs font-mono text-[#6E6E78]">
                <span className="text-[#3C4DE0] font-semibold">{item.category}</span>
                <span aria-hidden="true"> · </span>
                <span>{item.impact}</span>
              </div>
              <h3 className="text-base font-bold text-[#0F0F0F]">{item.title}</h3>
              <p className="text-sm text-[#52525B]">{item.mechanism}</p>
              <p className="text-sm text-[#0F0F0F] pt-2 border-t border-[#E4E6EC]">
                <span className="font-semibold text-[#355207]">Fix:</span> {item.action}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Hardware Bypass Table */}
      <section className="surface-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4E6EC]">
          <h3 className="font-display text-base font-bold text-[#0F0F0F]">
            Practical Paths to Reach Full 5G Speed
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#F8F9FB] border-b border-[#E4E6EC] text-xs text-[#52525B]">
                <th className="text-left font-semibold px-6 py-3">Connection Method</th>
                <th className="text-left font-semibold px-4 py-3">Duplex</th>
                <th className="text-right font-semibold px-4 py-3">Real Ceiling</th>
                <th className="text-right font-semibold px-4 py-3">Latency</th>
                <th className="text-left font-semibold px-4 py-3">Cost</th>
                <th className="text-left font-semibold px-6 py-3">Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF3]">
              {HARDWARE_COMPARISON.map((row) => (
                <tr key={row.method} className="hover:bg-[#F8F9FB]">
                  <td className="px-6 py-3 font-semibold text-[#0F0F0F] whitespace-nowrap">
                    {row.method}
                  </td>
                  <td className="px-4 py-3 text-[#52525B] whitespace-nowrap">{row.duplex}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#355207] whitespace-nowrap">
                    {row.realCeiling}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#52525B] whitespace-nowrap">
                    {row.latency}
                  </td>
                  <td className="px-4 py-3 text-[#52525B] whitespace-nowrap">{row.cost}</td>
                  <td className="px-6 py-3 text-[#0F0F0F]">{row.verdict}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
