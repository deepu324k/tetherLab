import { calculateBdp } from '../utils/tetherMath';
import type { CarrierType, LinkProfile } from '../utils/types';

interface CalculatorViewProps {
  profile: LinkProfile;
  onChangeProfile: (next: LinkProfile) => void;
}

export function CalculatorView({ profile, onChangeProfile }: CalculatorViewProps) {
  const bdp = calculateBdp(
    profile.phone5gMbps,
    profile.rttMs,
    profile.currentMtu,
    profile.carrierType
  );

  const overheadBytes = 1500 - bdp.recommendedMtu;
  const overheadPct = (overheadBytes / 1500) * 100;
  const payloadPct = 100 - overheadPct;

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 sm:p-8">
        <div className="border-b border-[#E4E6EC] pb-4">
          <h2 className="font-display text-xl font-bold text-[#0F0F0F]">
            BDP &amp; MTU Engineering Calculator
          </h2>
          <p className="text-sm text-[#52525B] mt-1">
            Calculate the exact TCP window buffer needed to keep your 5G pipe full and eliminate
            464XLAT/GTP-U packet fragmentation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-5">
          <div>
            <label htmlFor="calc-bw" className="block text-xs font-semibold text-[#0F0F0F] mb-1.5">
              Target 5G Speed (Mbps)
            </label>
            <input
              id="calc-bw"
              type="number"
              min={10}
              max={5000}
              step={10}
              value={profile.phone5gMbps}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  phone5gMbps: Math.max(10, Number(e.target.value) || 500),
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono tabular-nums text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
            />
          </div>

          <div>
            <label htmlFor="calc-rtt" className="block text-xs font-semibold text-[#0F0F0F] mb-1.5">
              Round-Trip Time (ms)
            </label>
            <input
              id="calc-rtt"
              type="number"
              min={1}
              max={500}
              step={1}
              value={profile.rttMs}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  rttMs: Math.max(1, Number(e.target.value) || 38),
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono tabular-nums text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
            />
          </div>

          <div>
            <label htmlFor="calc-mtu" className="block text-xs font-semibold text-[#0F0F0F] mb-1.5">
              Current Laptop MTU (B)
            </label>
            <input
              id="calc-mtu"
              type="number"
              min={1280}
              max={1500}
              step={10}
              value={profile.currentMtu}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  currentMtu: Math.max(1280, Math.min(1500, Number(e.target.value) || 1500)),
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm font-mono tabular-nums text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
            />
          </div>

          <div>
            <label
              htmlFor="calc-carrier"
              className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
            >
              Carrier Tunnel Type
            </label>
            <select
              id="calc-carrier"
              value={profile.carrierType}
              onChange={(e) =>
                onChangeProfile({ ...profile, carrierType: e.target.value as CarrierType })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E4E6EC] text-sm text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
            >
              <option value="cgnat_464xlat">464XLAT / CGNAT (1400 B)</option>
              <option value="standard_5g">Standard 5G GTP-U (1420 B)</option>
              <option value="vpn_wrapped">VPN / WireGuard (1360 B)</option>
            </select>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 bg-[#F8F9FB] border border-[#E4E6EC] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E4E6EC] overflow-hidden">
          <div className="p-4">
            <p className="text-xs text-[#6E6E78]">Bandwidth-Delay Product</p>
            <p className="text-2xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
              {bdp.bdpMiB} <span className="text-xs font-normal text-[#6E6E78]">MiB</span>
            </p>
            <p className="text-xs font-mono tabular-nums text-[#6E6E78] mt-0.5">
              {bdp.bdpBytes.toLocaleString()} bytes in flight
            </p>
          </div>
          <div className="p-4 bg-[#F5FCD8]/65">
            <p className="text-xs text-[#355207]">Recommended Buffer</p>
            <p className="text-2xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
              {bdp.recommendedSocketBufferBytes / (1024 * 1024)}{' '}
              <span className="text-xs font-normal text-[#355207]">MiB</span>
            </p>
            <p className="text-xs font-mono tabular-nums text-[#4C6D10] mt-0.5">
              RFC 1323 scale: 2^{bdp.windowScaleShift}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#6E6E78]">Safe MTU / TCP MSS</p>
            <p className="text-2xl font-mono tabular-nums font-bold text-[#0F0F0F] mt-1">
              {bdp.recommendedMtu} <span className="text-xs font-normal text-[#6E6E78]">B</span>
            </p>
            <p className="text-xs font-mono tabular-nums text-[#6E6E78] mt-0.5">
              v4 MSS {bdp.recommendedMssIpv4} · v6 {bdp.recommendedMssIpv6}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#6E6E78]">Est. Frag Penalty</p>
            <p
              className={`text-2xl font-mono tabular-nums font-bold mt-1 ${
                bdp.fragmentationLossPct > 0 ? 'text-[#9F1239]' : 'text-[#355207]'
              }`}
            >
              {bdp.fragmentationLossPct}%
            </p>
            <p className="text-xs font-mono tabular-nums text-[#6E6E78] mt-0.5">
              ~{bdp.packetsPerSecond.toLocaleString()} pps
            </p>
          </div>
        </div>
      </div>

      <section className="surface-card p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-[#0F0F0F]">
            5G Packet Encapsulation Budget (1500-Byte Standard Frame)
          </h3>
          <p className="text-sm text-[#52525B] mt-1">
            When your laptop emits 1500-byte frames into a {bdp.recommendedMtu}-byte cellular
            tunnel, the extra {overheadBytes} bytes force packet splitting or silent drops.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex h-12 w-full rounded-lg overflow-hidden border border-[#E4E6EC] text-xs font-mono font-semibold">
            <div
              className="bg-[#E4F78B] text-[#0F0F0F] flex items-center justify-center px-2 truncate"
              style={{ width: `${payloadPct}%` }}
            >
              Usable Payload + IP/TCP ({bdp.recommendedMtu} B)
            </div>
            <div
              className="bg-[#DC264A] text-white flex items-center justify-center px-1 whitespace-nowrap"
              style={{ width: `${Math.max(overheadPct, 10)}%` }}
            >
              +{overheadBytes} B
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#52525B] pt-1">
            <div>
              <span className="font-semibold text-[#0F0F0F]">Target MTU:</span>{' '}
              <span className="font-mono tabular-nums">{bdp.recommendedMtu} bytes</span>
            </div>
            <div>
              <span className="font-semibold text-[#0F0F0F]">Tunnel Overhead:</span>{' '}
              <span className="font-mono tabular-nums">{overheadBytes} bytes</span>
            </div>
            <div>
              <span className="font-semibold text-[#0F0F0F]">Current Mismatch:</span>{' '}
              <span
                className={`font-mono tabular-nums font-semibold ${
                  profile.currentMtu > bdp.recommendedMtu ? 'text-[#9F1239]' : 'text-[#355207]'
                }`}
              >
                {profile.currentMtu > bdp.recommendedMtu
                  ? `+${profile.currentMtu - bdp.recommendedMtu} bytes over limit`
                  : 'Fits cleanly'}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
