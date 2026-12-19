import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Gauge,
  Play,
  SlidersHorizontal,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  computeJitterMs,
  computePercentile,
  computeStabilityPct,
  computeTrimmedMeanMbps,
  detectThrottleDropPct,
  evaluateSystemHealth,
  getLinkMode,
  gradeBufferbloat,
  sanitizeCsvCell,
} from '../utils/tetherMath';
import type {
  BenchmarkRun,
  LinkModeId,
  SpeedTestMode,
  ThroughputPoint,
} from '../utils/types';

interface BenchmarkViewProps {
  activeLinkMode: LinkModeId;
  phone5gMbps: number;
  runs: BenchmarkRun[];
  onAddRun: (run: BenchmarkRun) => void;
  onDeleteRun: (id: string) => void;
  onClearRuns: () => void;
  onApplyMeasuredMbps: (mbps: number, rttMs: number) => void;
}

type TestStage =
  | 'idle'
  | 'ping'
  | 'single'
  | 'multi'
  | 'upload'
  | 'done'
  | 'cancelled';

interface ModePreset {
  id: SpeedTestMode;
  label: string;
  subtitle: string;
  idlePings: number;
  singleSec: number;
  multiSec: number;
  uploadSec: number;
  streams: number;
  uploadStreams: number;
  chunkMiB: number;
  uploadChunkMiB: number;
}

const MODE_PRESETS: ModePreset[] = [
  {
    id: 'quick',
    label: 'Quick Check',
    subtitle: '~10s · 4 streams',
    idlePings: 10,
    singleSec: 2.5,
    multiSec: 4,
    uploadSec: 3.5,
    streams: 4,
    uploadStreams: 3,
    chunkMiB: 8,
    uploadChunkMiB: 6,
  },
  {
    id: 'full',
    label: 'Full Test',
    subtitle: '~20s · 6 streams (Recommended)',
    idlePings: 16,
    singleSec: 3.5,
    multiSec: 8,
    uploadSec: 6,
    streams: 6,
    uploadStreams: 4,
    chunkMiB: 16,
    uploadChunkMiB: 8,
  },
  {
    id: 'rigorous',
    label: 'Rigorous Endurance',
    subtitle: '~35s · 8 streams · throttle',
    idlePings: 24,
    singleSec: 5,
    multiSec: 14,
    uploadSec: 10,
    streams: 8,
    uploadStreams: 4,
    chunkMiB: 32,
    uploadChunkMiB: 12,
  },
];

const STAGE_STEPS: { id: TestStage; label: string }[] = [
  { id: 'ping', label: 'Ping & Loss' },
  { id: 'single', label: 'Single TCP' },
  { id: 'multi', label: 'Multi Download' },
  { id: 'upload', label: 'Multi Upload' },
  { id: 'done', label: 'Verdict' },
];

const GRADE_STYLE: Record<'A' | 'B' | 'C' | 'D' | 'F', string> = {
  A: 'bg-[#F5FCD8] text-[#355207] border-[#CFE37D]',
  B: 'bg-[#ECF6FF] text-[#174A7C] border-[#CFE4FA]',
  C: 'bg-[#FFF8E6] text-[#7A4F01] border-[#F2D58F]',
  D: 'bg-[#FBF0F3] text-[#8F1D32] border-[#F3CED8]',
  F: 'bg-[#FBF0F3] text-[#8F1D32] border-[#E7AAB9]',
};

/** Builds an incompressible N MiB buffer using a 64 KiB random seed tiled cleanly. */
function makeUploadBuffer(sizeMiB: number): ArrayBuffer {
  const totalBytes = Math.max(1, sizeMiB) * 1024 * 1024;
  const buf = new Uint8Array(totalBytes);
  const seed = new Uint8Array(65536);
  crypto.getRandomValues(seed);
  for (let offset = 0; offset < totalBytes; offset += seed.length) {
    const end = Math.min(seed.length, totalBytes - offset);
    buf.set(seed.subarray(0, end), offset);
  }
  return buf.buffer;
}

function formatMiB(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1);
}

function ThroughputChart({
  series,
  steadyDownloadMbps,
  steadyUploadMbps,
}: {
  series: ThroughputPoint[];
  steadyDownloadMbps: number;
  steadyUploadMbps: number;
}) {
  const width = 760;
  const height = 210;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxMbps = Math.max(
    50,
    steadyDownloadMbps * 1.25,
    steadyUploadMbps * 1.25,
    ...series.map((p) => p.mbps * 1.15)
  );
  const maxTime = Math.max(4, series.length > 0 ? series[series.length - 1].tSec : 10);

  const xOf = (t: number) => padL + (t / maxTime) * innerW;
  const yOf = (mbps: number) => padT + innerH - (Math.min(mbps, maxMbps) / maxMbps) * innerH;

  const buildPath = (phase: ThroughputPoint['phase']) => {
    const pts = series.filter((p) => p.phase === phase);
    if (pts.length === 0) return '';
    return pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.tSec).toFixed(1)} ${yOf(p.mbps).toFixed(1)}`)
      .join(' ');
  };

  const singlePath = buildPath('single');
  const multiPath = buildPath('multi');
  const uploadPath = buildPath('upload');

  const buildArea = (phase: ThroughputPoint['phase']) => {
    const pts = series.filter((p) => p.phase === phase);
    if (pts.length < 2) return '';
    const line = buildPath(phase);
    const first = pts[0];
    const last = pts[pts.length - 1];
    return `${line} L ${xOf(last.tSec).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${xOf(
      first.tSec
    ).toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxMbps * f));

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        role="img"
        aria-label="Live throughput timeline chart showing single-stream, multi-stream download, and upload Mbps over time"
      >
        {/* Horizontal gridlines */}
        {yTicks.map((val) => {
          const y = yOf(val);
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#E4E6EC"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#6E6E78"
                fontFamily="JetBrains Mono, monospace"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Steady-state download reference line */}
        {steadyDownloadMbps > 0 && (
          <g>
            <line
              x1={padL}
              y1={yOf(steadyDownloadMbps)}
              x2={width - padR}
              y2={yOf(steadyDownloadMbps)}
              stroke="#3C4DE0"
              strokeWidth="1"
              strokeDasharray="4 4"
              opacity="0.55"
            />
          </g>
        )}

        {/* Phase areas */}
        {multiPath && (
          <path d={buildArea('multi')} fill="#3C4DE0" fillOpacity="0.09" />
        )}
        {uploadPath && (
          <path d={buildArea('upload')} fill="#8AB81B" fillOpacity="0.16" />
        )}

        {/* Curves */}
        {singlePath && (
          <path
            d={singlePath}
            fill="none"
            stroke="#6E6E78"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {multiPath && (
          <path
            d={multiPath}
            fill="none"
            stroke="#3C4DE0"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {uploadPath && (
          <path
            d={uploadPath}
            fill="none"
            stroke="#5D8408"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Empty state prompt */}
        {series.length === 0 && (
          <text
            x={padL + innerW / 2}
            y={padT + innerH / 2 + 4}
            textAnchor="middle"
            fontSize="12"
            fill="#6E6E78"
            fontFamily="Public Sans, sans-serif"
          >
            Throughput curve plots live at 250 ms intervals during the test
          </text>
        )}

        {/* Bottom axis labels */}
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const t = maxTime * frac;
          return (
            <text
              key={frac}
              x={xOf(t)}
              y={height - 8}
              textAnchor={frac === 0 ? 'start' : frac === 1 ? 'end' : 'middle'}
              fontSize="10"
              fill="#6E6E78"
              fontFamily="JetBrains Mono, monospace"
            >
              {t.toFixed(1)}s
            </text>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#52525B] px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#6E6E78] inline-block" />
          Single-stream TCP
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#3C4DE0] inline-block" />
          Multi-stream Download
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#5D8408] inline-block" />
          Multi-stream Upload
        </span>
      </div>
    </div>
  );
}

export function BenchmarkView({
  activeLinkMode,
  phone5gMbps,
  runs,
  onAddRun,
  onDeleteRun,
  onClearRuns,
  onApplyMeasuredMbps,
}: BenchmarkViewProps) {
  const [testMode, setTestMode] = useState<SpeedTestMode>('full');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customStreams, setCustomStreams] = useState<number>(6);
  const [customChunkMiB, setCustomChunkMiB] = useState<number>(16);
  const [customDownloadSec, setCustomDownloadSec] = useState<number>(8);

  const [label, setLabel] = useState(getLinkMode(activeLinkMode).shortLabel);
  const [stage, setStage] = useState<TestStage>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Live metrics displayed during & right after a run
  const [liveDownloadMbps, setLiveDownloadMbps] = useState(0);
  const [liveUploadMbps, setLiveUploadMbps] = useState(0);
  const [livePingMs, setLivePingMs] = useState(0);
  const [liveBytes, setLiveBytes] = useState(0);
  const [series, setSeries] = useState<ThroughputPoint[]>([]);
  const [latestCompleted, setLatestCompleted] = useState<BenchmarkRun | null>(runs[0] ?? null);

  const abortRef = useRef<AbortController | null>(null);
  const xhrsRef = useRef<XMLHttpRequest[]>([]);

  useEffect(() => {
    setLabel(getLinkMode(activeLinkMode).shortLabel);
  }, [activeLinkMode]);

  useEffect(() => {
    const preset = MODE_PRESETS.find((p) => p.id === testMode) ?? MODE_PRESETS[1];
    setCustomStreams(preset.streams);
    setCustomChunkMiB(preset.chunkMiB);
    setCustomDownloadSec(preset.multiSec);
  }, [testMode]);

  // Cleanup any in-flight streams on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      for (const xhr of xhrsRef.current) {
        try {
          xhr.abort();
        } catch {
          // Ignore abort errors
        }
      }
      xhrsRef.current = [];
    };
  }, []);

  const cancelTest = () => {
    abortRef.current?.abort();
    for (const xhr of xhrsRef.current) {
      try {
        xhr.abort();
      } catch {
        // Ignore abort errors
      }
    }
    xhrsRef.current = [];
    setStage('cancelled');
    setStatusMessage('Test cancelled.');
  };

  const measureSinglePing = async (parentSignal: AbortSignal): Promise<number | null> => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 2500);
    const onParentAbort = () => ctrl.abort();
    parentSignal.addEventListener('abort', onParentAbort, { once: true });
    try {
      const t0 = performance.now();
      const res = await fetch(`/api/speedtest/ping?t=${Date.now()}-${Math.random()}`, {
        cache: 'no-store',
        signal: ctrl.signal,
      });
      if (!res.ok) return null;
      await res.text();
      return performance.now() - t0;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
      parentSignal.removeEventListener('abort', onParentAbort);
    }
  };

  const runSustainedBenchmark = async () => {
    const preset = MODE_PRESETS.find((p) => p.id === testMode) ?? MODE_PRESETS[1];
    const activeStreams = showAdvanced ? customStreams : preset.streams;
    const activeChunkBytes = (showAdvanced ? customChunkMiB : preset.chunkMiB) * 1024 * 1024;
    const activeMultiSec = showAdvanced ? customDownloadSec : preset.multiSec;
    const activeSingleSec = preset.singleSec;
    const activeUploadSec = preset.uploadSec;

    const controller = new AbortController();
    abortRef.current = controller;
    xhrsRef.current = [];

    setError(null);
    setProgressPct(2);
    setLiveDownloadMbps(0);
    setLiveUploadMbps(0);
    setLivePingMs(0);
    setLiveBytes(0);
    setSeries([]);
    setLatestCompleted(null);

    const testStart = performance.now();
    const elapsedSec = () => (performance.now() - testStart) / 1000;
    let totalBytesAll = 0;

    try {
      // ── STAGE 1: Idle Latency, Jitter, Percentiles & Packet Loss ──
      setStage('ping');
      setStatusMessage(`Measuring idle ping (${preset.idlePings} probes)...`);
      const idleSamples: number[] = [];
      let lostPings = 0;
      let handshakeMs = 0;

      for (let i = 0; i < preset.idlePings; i += 1) {
        if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const rtt = await measureSinglePing(controller.signal);
        if (rtt === null) {
          lostPings += 1;
        } else {
          if (i === 0) handshakeMs = Number(rtt.toFixed(1));
          idleSamples.push(rtt);
          setLivePingMs(Number(rtt.toFixed(1)));
        }
        setProgressPct(Math.round(((i + 1) / preset.idlePings) * 14));
      }

      if (idleSamples.length === 0) {
        throw new Error('Speed test endpoint is temporarily unreachable. Check your connection and try again.');
      }

      const trimmedIdle = idleSamples.length > 2 ? idleSamples.slice(1) : idleSamples;
      const idlePingMs = Number(
        (trimmedIdle.reduce((a, b) => a + b, 0) / trimmedIdle.length).toFixed(1)
      );
      const minPingMs = Number(Math.min(...trimmedIdle).toFixed(1));
      const p95PingMs = computePercentile(trimmedIdle, 95);
      const p99PingMs = computePercentile(trimmedIdle, 99);
      const jitterMs = computeJitterMs(trimmedIdle);
      const packetLossPct = Number(((lostPings / preset.idlePings) * 100).toFixed(1));

      // Helper for streaming download workers with 250ms rolling bucket sampling
      const runDownloadPhase = async (
        phase: 'single' | 'multi',
        streamCount: number,
        durationSec: number,
        progressStart: number,
        progressSpan: number,
        alsoMeasureLoadedPing: boolean
      ) => {
        const phaseCtrl = new AbortController();
        const onAbort = () => phaseCtrl.abort();
        controller.signal.addEventListener('abort', onAbort, { once: true });

        let phaseBytes = 0;
        let lastBytes = 0;
        let lastSampleTime = performance.now();
        const bucketSamplesMbps: number[] = [];
        const loadedSamples: number[] = [];
        const deadline = performance.now() + durationSec * 1000;

        const sampler = window.setInterval(() => {
          const now = performance.now();
          const dtSec = Math.max(0.05, (now - lastSampleTime) / 1000);
          const deltaBytes = phaseBytes - lastBytes;
          lastBytes = phaseBytes;
          lastSampleTime = now;

          const instantMbps = (deltaBytes * 8) / (dtSec * 1_000_000);
          if (instantMbps > 0) {
            bucketSamplesMbps.push(instantMbps);
            setLiveDownloadMbps(Number(instantMbps.toFixed(1)));
            setSeries((prev) => [
              ...prev,
              { tSec: Number(elapsedSec().toFixed(2)), mbps: Number(instantMbps.toFixed(1)), phase },
            ]);
          }
          setLiveBytes(totalBytesAll + phaseBytes);
          const pctDone = Math.min(1, 1 - Math.max(0, deadline - now) / (durationSec * 1000));
          setProgressPct(Math.round(progressStart + pctDone * progressSpan));
        }, 250);

        const worker = async (id: number) => {
          let seq = 0;
          while (performance.now() < deadline && !phaseCtrl.signal.aborted) {
            seq += 1;
            try {
              const res = await fetch(
                `/api/speedtest/payload?bytes=${activeChunkBytes}&s=${id}-${seq}&t=${Date.now()}`,
                { cache: 'no-store', signal: phaseCtrl.signal }
              );
              if (!res.ok || !res.body) break;
              const reader = res.body.getReader();
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value) phaseBytes += value.byteLength;
                if (performance.now() >= deadline) {
                  phaseCtrl.abort();
                  break;
                }
              }
            } catch {
              break;
            }
          }
        };

        const loadedPingLoop = async () => {
          if (!alsoMeasureLoadedPing) return;
          while (performance.now() < deadline && !phaseCtrl.signal.aborted) {
            const rtt = await measureSinglePing(phaseCtrl.signal);
            if (rtt !== null) {
              loadedSamples.push(rtt);
              setLivePingMs(Number(rtt.toFixed(1)));
            }
            await new Promise((r) => window.setTimeout(r, 180));
          }
        };

        const killer = window.setTimeout(() => phaseCtrl.abort(), durationSec * 1000 + 200);
        try {
          await Promise.all([
            ...Array.from({ length: streamCount }, (_, idx) => worker(idx)),
            loadedPingLoop(),
          ]);
        } finally {
          window.clearInterval(sampler);
          window.clearTimeout(killer);
          controller.signal.removeEventListener('abort', onAbort);
        }

        if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
        totalBytesAll += phaseBytes;
        setLiveBytes(totalBytesAll);

        const peak = bucketSamplesMbps.length > 0 ? Math.max(...bucketSamplesMbps) : 0;
        const steady = computeTrimmedMeanMbps(bucketSamplesMbps, 3);
        // Fallback average if stream finished cleanly in very few ticks
        const rawAvg = (phaseBytes * 8) / (Math.max(0.25, durationSec) * 1_000_000);
        return {
          steadyMbps: steady > 0 ? steady : Number(rawAvg.toFixed(1)),
          peakMbps: Number(Math.max(peak, rawAvg).toFixed(1)),
          samplesMbps: bucketSamplesMbps,
          loadedSamples,
        };
      };

      // ── STAGE 2: Single-Stream Sustained Download ──
      setStage('single');
      setStatusMessage(`Testing single-stream TCP scaling (${activeSingleSec}s)...`);
      const singleRes = await runDownloadPhase('single', 1, activeSingleSec, 14, 16, false);

      // ── STAGE 3: Multi-Stream Sustained Download + RRUL Loaded Ping ──
      setStage('multi');
      setStatusMessage(
        `Running ${activeStreams}-stream sustained download (${activeMultiSec}s) with loaded ping...`
      );
      const multiRes = await runDownloadPhase(
        'multi',
        activeStreams,
        activeMultiSec,
        30,
        42,
        true
      );
      setLiveDownloadMbps(multiRes.steadyMbps);

      const loadedPingMs =
        multiRes.loadedSamples.length > 0
          ? Number(
              (
                multiRes.loadedSamples.reduce((a, b) => a + b, 0) /
                multiRes.loadedSamples.length
              ).toFixed(1)
            )
          : idlePingMs;
      const bufferbloatDeltaMs = Number(Math.max(0, loadedPingMs - idlePingMs).toFixed(1));
      const stabilityPct = computeStabilityPct(multiRes.samplesMbps, 3);
      const throttleDropPct = detectThrottleDropPct(multiRes.samplesMbps, 3);

      // ── STAGE 4: Parallel Streaming Upload via XMLHttpRequest upload.onprogress ──
      setStage('upload');
      setStatusMessage(
        `Running ${preset.uploadStreams}-stream sustained upload (${activeUploadSec}s)...`
      );
      const uploadBuf = makeUploadBuffer(preset.uploadChunkMiB);
      let uploadedBytesCompleted = 0;
      const inFlightProgress = new Map<number, number>();
      const uploadBuckets: number[] = [];
      let lastUploadTotal = 0;
      let lastUploadSampleTime = performance.now();
      const uploadDeadline = performance.now() + activeUploadSec * 1000;

      const currentUploadTotal = () => {
        let extra = 0;
        for (const v of inFlightProgress.values()) extra += v;
        return uploadedBytesCompleted + extra;
      };

      const uploadSampler = window.setInterval(() => {
        const now = performance.now();
        const dtSec = Math.max(0.05, (now - lastUploadSampleTime) / 1000);
        const tot = currentUploadTotal();
        const delta = Math.max(0, tot - lastUploadTotal);
        lastUploadTotal = tot;
        lastUploadSampleTime = now;

        const instantMbps = (delta * 8) / (dtSec * 1_000_000);
        if (instantMbps > 0) {
          uploadBuckets.push(instantMbps);
          setLiveUploadMbps(Number(instantMbps.toFixed(1)));
          setSeries((prev) => [
            ...prev,
            {
              tSec: Number(elapsedSec().toFixed(2)),
              mbps: Number(instantMbps.toFixed(1)),
              phase: 'upload',
            },
          ]);
        }
        setLiveBytes(totalBytesAll + tot);
        const pctDone = Math.min(1, 1 - Math.max(0, uploadDeadline - now) / (activeUploadSec * 1000));
        setProgressPct(Math.round(72 + pctDone * 26));
      }, 250);

      let reqSeq = 0;
      const uploadOne = (workerId: number): Promise<void> =>
        new Promise((resolve) => {
          const reqId = workerId * 10000 + ++reqSeq;
          const xhr = new XMLHttpRequest();
          xhrsRef.current.push(xhr);
          xhr.open('POST', `/api/speedtest/upload?s=${reqId}&t=${Date.now()}`, true);
          xhr.setRequestHeader('Content-Type', 'application/octet-stream');

          xhr.upload.onprogress = (evt) => {
            if (evt.lengthComputable || evt.loaded > 0) {
              inFlightProgress.set(reqId, evt.loaded);
            }
          };

          const cleanup = () => {
            inFlightProgress.delete(reqId);
            xhrsRef.current = xhrsRef.current.filter((x) => x !== xhr);
          };

          xhr.onload = () => {
            const sent = inFlightProgress.get(reqId) ?? uploadBuf.byteLength;
            if (xhr.status >= 200 && xhr.status < 300) {
              uploadedBytesCompleted += sent;
            }
            cleanup();
            resolve();
          };
          xhr.onerror = () => {
            cleanup();
            resolve();
          };
          xhr.onabort = () => {
            cleanup();
            resolve();
          };
          xhr.send(uploadBuf);
        });

      const uploadWorker = async (workerId: number) => {
        while (performance.now() < uploadDeadline && !controller.signal.aborted) {
          await uploadOne(workerId);
        }
      };

      const uploadKiller = window.setTimeout(() => {
        for (const xhr of [...xhrsRef.current]) {
          try {
            xhr.abort();
          } catch {
            // Ignore
          }
        }
      }, activeUploadSec * 1000 + 250);

      try {
        await Promise.all(
          Array.from({ length: preset.uploadStreams }, (_, idx) => uploadWorker(idx))
        );
      } finally {
        window.clearInterval(uploadSampler);
        window.clearTimeout(uploadKiller);
      }

      if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');

      const finalUploadBytes = currentUploadTotal();
      totalBytesAll += finalUploadBytes;
      setLiveBytes(totalBytesAll);

      const uploadSteady = computeTrimmedMeanMbps(uploadBuckets, 2);
      const rawUploadAvg = (finalUploadBytes * 8) / (Math.max(0.25, activeUploadSec) * 1_000_000);
      const uploadMbps = uploadSteady > 0 ? uploadSteady : Number(rawUploadAvg.toFixed(1));
      const peakUploadMbps = Number(
        Math.max(uploadMbps, ...uploadBuckets, rawUploadAvg).toFixed(1)
      );
      setLiveUploadMbps(uploadMbps);

      const totalDurationSec = Number(elapsedSec().toFixed(1));
      const health = evaluateSystemHealth({
        phone5gMbps,
        downloadMbps: multiRes.steadyMbps,
        singleStreamMbps: singleRes.steadyMbps,
        idlePingMs,
        loadedPingMs,
        jitterMs,
      });

      const finalRun: BenchmarkRun = {
        id: `${Date.now()}`,
        timestamp: new Date().toISOString(),
        label: label.trim() || getLinkMode(activeLinkMode).shortLabel,
        linkMode: activeLinkMode,
        testMode,
        downloadMbps: multiRes.steadyMbps,
        peakDownloadMbps: multiRes.peakMbps,
        singleStreamMbps: singleRes.steadyMbps,
        uploadMbps,
        peakUploadMbps,
        idlePingMs,
        minPingMs,
        p95PingMs,
        p99PingMs,
        loadedPingMs,
        jitterMs,
        packetLossPct,
        handshakeMs,
        bufferbloatDeltaMs,
        bufferbloatGrade: gradeBufferbloat(bufferbloatDeltaMs),
        bytesTransferred: totalBytesAll,
        streams: activeStreams,
        durationSec: totalDurationSec,
        stabilityPct,
        throttleDropPct,
        overallScore: health.score,
        verdictTitle: health.verdictTitle,
      };

      setProgressPct(100);
      setStage('done');
      setStatusMessage(
        `Complete in ${totalDurationSec}s · ${formatMiB(totalBytesAll)} MiB transferred.`
      );
      setLatestCompleted(finalRun);
      onAddRun(finalRun);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setStage('cancelled');
        setStatusMessage('Test cancelled.');
      } else {
        setStage('idle');
        setError(err instanceof Error ? err.message : 'Speed test failed.');
      }
    } finally {
      abortRef.current = null;
      xhrsRef.current = [];
    }
  };

  const exportCsv = () => {
    const header = [
      'Timestamp',
      'Label',
      'Mode',
      'Download_Mbps',
      'Peak_DL_Mbps',
      'Single_TCP_Mbps',
      'Upload_Mbps',
      'Peak_UL_Mbps',
      'Idle_Ping_ms',
      'Min_Ping_ms',
      'P95_Ping_ms',
      'P99_Ping_ms',
      'Loaded_Ping_ms',
      'Jitter_ms',
      'Packet_Loss_Pct',
      'Bufferbloat_Delta_ms',
      'Grade',
      'Stability_Pct',
      'Throttle_Drop_Pct',
      'Streams',
      'Duration_Sec',
      'Data_MiB',
      'Health_Score',
    ].join(',');
    const rows = runs.map((r) =>
      [
        r.timestamp,
        r.label,
        r.testMode ?? 'full',
        r.downloadMbps,
        r.peakDownloadMbps ?? '',
        r.singleStreamMbps ?? '',
        r.uploadMbps,
        r.peakUploadMbps ?? '',
        r.idlePingMs,
        r.minPingMs ?? '',
        r.p95PingMs ?? '',
        r.p99PingMs ?? '',
        r.loadedPingMs,
        r.jitterMs,
        r.packetLossPct ?? 0,
        r.bufferbloatDeltaMs,
        r.bufferbloatGrade,
        r.stabilityPct ?? '',
        r.throttleDropPct ?? '',
        r.streams,
        r.durationSec ?? '',
        formatMiB(r.bytesTransferred),
        r.overallScore ?? '',
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tetherlab-benchmarks.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(runs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tetherlab-benchmarks.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const isRunning = stage === 'ping' || stage === 'single' || stage === 'multi' || stage === 'upload';
  const displayRun = latestCompleted;
  const liveHealth = displayRun
    ? evaluateSystemHealth({
        phone5gMbps,
        downloadMbps: displayRun.downloadMbps,
        singleStreamMbps: displayRun.singleStreamMbps ?? displayRun.downloadMbps,
        idlePingMs: displayRun.idlePingMs,
        loadedPingMs: displayRun.loadedPingMs,
        jitterMs: displayRun.jitterMs,
      })
    : null;

  const activeStageIndex = STAGE_STEPS.findIndex((s) => s.id === stage);

  return (
    <div className="space-y-6">
      {/* Main Sustained Speed Test Card */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        {/* Header & Mode Selector */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E6EC] pb-5">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#3C4DE0] font-semibold">
              Sustained Multi-Stream Engine
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F0F0F] mt-1">
              End-to-End Speed &amp; Stress Test
            </h2>
            <p className="text-sm text-[#52525B] mt-1 leading-relaxed">
              Streams continuous parallel chunks for 4–14 seconds, discards TCP slow-start warmup,
              and calculates a trimmed steady-state speed — fixing the low readings caused by short
              burst tests.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="btn-3d btn-3d-light text-xs px-3.5 py-2.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Advanced
            </button>
            {isRunning ? (
              <button
                type="button"
                onClick={cancelTest}
                className="btn-3d btn-3d-light text-sm px-5 py-2.5 text-[#9F1239] border-[#E7AAB9]"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Stop Test
              </button>
            ) : (
              <button
                type="button"
                onClick={runSustainedBenchmark}
                className="btn-3d btn-3d-dark text-sm px-5 py-2.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Start {MODE_PRESETS.find((p) => p.id === testMode)?.label}
              </button>
            )}
          </div>
        </div>

        {/* Test Depth Selector + Run Label */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-8">
            <span className="block text-xs font-semibold text-[#0F0F0F] mb-2">
              Test Depth Profile
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {MODE_PRESETS.map((preset) => {
                const active = testMode === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isRunning}
                    onClick={() => setTestMode(preset.id)}
                    className={`text-left px-4 py-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-[#EEF0FF] border-[#3C4DE0] text-[#0F0F0F]'
                        : 'bg-[#F8F9FB] border-[#E4E6EC] text-[#52525B] hover:border-[#C5CAD6]'
                    } disabled:opacity-60`}
                  >
                    <p className="text-sm font-bold text-[#0F0F0F]">{preset.label}</p>
                    <p className="text-[11px] font-mono text-[#52525B] mt-0.5">{preset.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4">
            <label htmlFor="run-label" className="block text-xs font-semibold text-[#0F0F0F] mb-2">
              Save Run Label
            </label>
            <input
              id="run-label"
              type="text"
              value={label}
              disabled={isRunning}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Wi-Fi 5 GHz after tuning"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] text-sm text-[#0F0F0F] focus:bg-white focus:border-[#3C4DE0]"
            />
          </div>
        </div>

        {/* Advanced Controls Drawer */}
        {showAdvanced && (
          <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="adv-streams"
                className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
              >
                Parallel TCP Streams ({customStreams})
              </label>
              <select
                id="adv-streams"
                disabled={isRunning}
                value={customStreams}
                onChange={(e) => setCustomStreams(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E6EC] text-sm font-mono text-[#0F0F0F]"
              >
                <option value={2}>2 streams (light)</option>
                <option value={4}>4 streams (standard)</option>
                <option value={6}>6 streams (recommended)</option>
                <option value={8}>8 streams (heavy saturation)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="adv-chunk"
                className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
              >
                Payload Chunk Size
              </label>
              <select
                id="adv-chunk"
                disabled={isRunning}
                value={customChunkMiB}
                onChange={(e) => setCustomChunkMiB(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E6EC] text-sm font-mono text-[#0F0F0F]"
              >
                <option value={8}>8 MiB chunks</option>
                <option value={16}>16 MiB chunks</option>
                <option value={32}>32 MiB chunks (gigabit)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="adv-duration"
                className="block text-xs font-semibold text-[#0F0F0F] mb-1.5"
              >
                Download Duration (sec)
              </label>
              <input
                id="adv-duration"
                type="number"
                min={3}
                max={30}
                disabled={isRunning}
                value={customDownloadSec}
                onChange={(e) =>
                  setCustomDownloadSec(Math.max(3, Math.min(30, Number(e.target.value) || 8)))
                }
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E6EC] text-sm font-mono tabular-nums text-[#0F0F0F]"
              />
            </div>
          </div>
        )}

        {/* Prominent Side-by-Side Download / Upload / Ping Readouts */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl bg-[#EEF0FF] border border-[#CFD6FF] p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#2E3CC4]">
              <span className="inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download Speed
              </span>
              {displayRun?.peakDownloadMbps ? (
                <span className="font-mono tabular-nums text-[#52525B]">
                  Peak {displayRun.peakDownloadMbps}
                </span>
              ) : null}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display tabular-nums text-4xl sm:text-5xl font-bold tracking-tight text-[#0F0F0F]">
                {isRunning
                  ? liveDownloadMbps.toFixed(1)
                  : displayRun
                  ? displayRun.downloadMbps.toFixed(1)
                  : '—'}
              </span>
              <span className="text-sm font-mono text-[#52525B]">Mbps</span>
            </div>
            <p className="text-xs text-[#52525B]">
              {displayRun?.singleStreamMbps
                ? `Single TCP: ${displayRun.singleStreamMbps} Mbps · ${displayRun.streams} streams`
                : 'Trimmed steady-state mean (warmup dropped)'}
            </p>
          </div>

          <div className="rounded-xl bg-[#F5FCD8] border border-[#CFE37D] p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#3C570A]">
              <span className="inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload Speed
              </span>
              {displayRun?.peakUploadMbps ? (
                <span className="font-mono tabular-nums text-[#52525B]">
                  Peak {displayRun.peakUploadMbps}
                </span>
              ) : null}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display tabular-nums text-4xl sm:text-5xl font-bold tracking-tight text-[#0F0F0F]">
                {isRunning
                  ? liveUploadMbps.toFixed(1)
                  : displayRun
                  ? displayRun.uploadMbps.toFixed(1)
                  : '—'}
              </span>
              <span className="text-sm font-mono text-[#52525B]">Mbps</span>
            </div>
            <p className="text-xs text-[#52525B]">
              Parallel XHR upload with live byte tracking
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0F0F0F]">
              <span className="inline-flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
                Ping &amp; Bufferbloat
              </span>
              {displayRun && (
                <span
                  className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border ${
                    GRADE_STYLE[displayRun.bufferbloatGrade]
                  }`}
                >
                  Grade {displayRun.bufferbloatGrade}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display tabular-nums text-4xl sm:text-5xl font-bold tracking-tight text-[#0F0F0F]">
                {isRunning
                  ? livePingMs.toFixed(1)
                  : displayRun
                  ? displayRun.idlePingMs.toFixed(1)
                  : '—'}
              </span>
              <span className="text-sm font-mono text-[#52525B]">ms</span>
            </div>
            <p className="text-xs text-[#52525B] font-mono tabular-nums">
              {displayRun
                ? `Jitter ±${displayRun.jitterMs} ms · +${displayRun.bufferbloatDeltaMs} ms load`
                : 'Idle RTT + loaded RRUL delta'}
            </p>
          </div>
        </div>

        {/* Live 5-Stage Progress Stepper + Bar */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-[#52525B]">
              {statusMessage ||
                'Ready. Streams uncompressed data across parallel connections to measure true line speed.'}
            </span>
            <span className="font-mono tabular-nums text-[#0F0F0F] font-semibold">
              {progressPct}% · {formatMiB(isRunning ? liveBytes : displayRun?.bytesTransferred ?? 0)}{' '}
              MiB
            </span>
          </div>

          <div className="h-2 rounded-full bg-[#ECEEF3] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#3C4DE0] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="grid grid-cols-5 gap-2">
            {STAGE_STEPS.map((step, idx) => {
              const isCompleted =
                stage === 'done' || (activeStageIndex !== -1 && idx < activeStageIndex);
              const isCurrent = stage !== 'done' && stage === step.id;
              return (
                <div
                  key={step.id}
                  className={`text-center py-1.5 px-1 rounded-lg border text-[11px] font-semibold truncate ${
                    isCurrent
                      ? 'bg-[#EEF0FF] border-[#3C4DE0] text-[#2E3CC4]'
                      : isCompleted
                      ? 'bg-[#F5FCD8] border-[#CFE37D] text-[#355207]'
                      : 'bg-[#F8F9FB] border-[#E4E6EC] text-[#6E6E78]'
                  }`}
                >
                  {step.label}
                </div>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#FBF0F3] border border-[#E7AAB9] p-4 text-sm text-[#8F1D32]"
          >
            {error}
          </div>
        )}

        {/* Live SVG Throughput Timeline Graph */}
        <div className="rounded-xl border border-[#E4E6EC] bg-[#FFFFFF] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F0F0F] font-mono">
              Live Throughput Timeline
            </h3>
            <span className="text-[11px] font-mono text-[#6E6E78]">
              Sampling every 250 ms · TCP slow-start warmup excluded from final score
            </span>
          </div>
          <ThroughputChart
            series={series}
            steadyDownloadMbps={isRunning ? liveDownloadMbps : displayRun?.downloadMbps ?? 0}
            steadyUploadMbps={isRunning ? liveUploadMbps : displayRun?.uploadMbps ?? 0}
          />
        </div>

        {/* Rigorous Diagnostics Grid (shows after completion) */}
        {displayRun && liveHealth && (
          <div className="space-y-4 pt-2 border-t border-[#E4E6EC]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-mono uppercase tracking-wider text-[#3C4DE0] font-semibold">
                  System Verdict · Score {liveHealth.score}/100 ({liveHealth.rating})
                </p>
                <h3 className="text-lg font-bold text-[#0F0F0F]">{liveHealth.verdictTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  onApplyMeasuredMbps(displayRun.downloadMbps, Math.round(displayRun.idlePingMs))
                }
                className="btn-3d btn-3d-lime text-xs px-4 py-2"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Use {displayRun.downloadMbps} Mbps in Gap Analyzer
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-3">
                <p className="text-[11px] text-[#6E6E78]">Single / Multi Ratio</p>
                <p className="font-mono tabular-nums text-base font-bold text-[#0F0F0F] mt-0.5">
                  {Math.round(liveHealth.singleToMultiRatio * 100)}%
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-3">
                <p className="text-[11px] text-[#6E6E78]">Min / p95 / p99</p>
                <p className="font-mono tabular-nums text-xs font-bold text-[#0F0F0F] mt-1">
                  {displayRun.minPingMs ?? displayRun.idlePingMs} /{' '}
                  {displayRun.p95PingMs ?? displayRun.idlePingMs} /{' '}
                  {displayRun.p99PingMs ?? displayRun.idlePingMs} ms
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-3">
                <p className="text-[11px] text-[#6E6E78]">Packet Loss</p>
                <p
                  className={`font-mono tabular-nums text-base font-bold mt-0.5 ${
                    (displayRun.packetLossPct ?? 0) > 1 ? 'text-[#9F1239]' : 'text-[#0F0F0F]'
                  }`}
                >
                  {displayRun.packetLossPct ?? 0}%
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-3">
                <p className="text-[11px] text-[#6E6E78]">Stability</p>
                <p className="font-mono tabular-nums text-base font-bold text-[#0F0F0F] mt-0.5">
                  {displayRun.stabilityPct ?? 100}%
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-3">
                <p className="text-[11px] text-[#6E6E78]">Throttle Drop</p>
                <p
                  className={`font-mono tabular-nums text-base font-bold mt-0.5 ${
                    (displayRun.throttleDropPct ?? 0) > 15 ? 'text-[#9F1239]' : 'text-[#0F0F0F]'
                  }`}
                >
                  {displayRun.throttleDropPct ?? 0}%
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F9FB] border border-[#E4E6EC] p-3">
                <p className="text-[11px] text-[#6E6E78]">Duration / Data</p>
                <p className="font-mono tabular-nums text-xs font-bold text-[#0F0F0F] mt-1">
                  {displayRun.durationSec ?? 0}s · {formatMiB(displayRun.bytesTransferred)} MiB
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {liveHealth.findings.map((finding, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-3.5 text-xs ${
                    finding.severity === 'critical'
                      ? 'bg-[#FBF0F3] border-[#F3CED8] text-[#6B1528]'
                      : finding.severity === 'warning'
                      ? 'bg-[#FFF9EB] border-[#F2D58F] text-[#664200]'
                      : 'bg-[#F5FCD8]/65 border-[#CFE37D] text-[#2F4706]'
                  }`}
                >
                  <p className="font-bold">{finding.title}</p>
                  <p className="mt-0.5 leading-relaxed opacity-90">{finding.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Saved Benchmark History Table */}
      <section className="surface-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4E6EC] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F0F0F]">Saved Test History</h3>
            <p className="text-xs text-[#52525B] mt-0.5">
              Compare Wi-Fi hotspot, USB tethering, and tuned Ethernet runs side by side.
            </p>
          </div>
          {runs.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportCsv}
                className="btn-3d btn-3d-light text-xs px-3 py-1.5"
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={exportJson}
                className="btn-3d btn-3d-light text-xs px-3 py-1.5"
              >
                Export JSON
              </button>
              <button
                type="button"
                onClick={onClearRuns}
                className="btn-3d btn-3d-light text-xs px-3 py-1.5 text-[#9F1239]"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {runs.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#6E6E78]">
            No runs saved yet. Start a <strong className="text-[#0F0F0F]">Full Test</strong> above
            to record real sustained download, upload, ping, stability, and bufferbloat metrics.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-[#E4E6EC] text-xs text-[#52525B]">
                  <th className="text-left font-semibold px-6 py-3">Label</th>
                  <th className="text-left font-semibold px-3 py-3">Mode</th>
                  <th className="text-right font-semibold px-3 py-3">Download</th>
                  <th className="text-right font-semibold px-3 py-3">Upload</th>
                  <th className="text-right font-semibold px-3 py-3">Single TCP</th>
                  <th className="text-right font-semibold px-3 py-3">Ping</th>
                  <th className="text-right font-semibold px-3 py-3">Bloat</th>
                  <th className="text-right font-semibold px-3 py-3">Stability</th>
                  <th className="text-right font-semibold px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF3]">
                {runs.map((run) => (
                  <tr key={run.id} className="hover:bg-[#F8F9FB]">
                    <td className="px-6 py-3 font-semibold text-[#0F0F0F] whitespace-nowrap">
                      {run.label}
                      <span className="block text-[11px] font-mono font-normal text-[#6E6E78]">
                        {new Date(run.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {formatMiB(run.bytesTransferred)} MiB
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs uppercase text-[#52525B] whitespace-nowrap">
                      {run.testMode ?? 'full'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-[#2E3CC4] whitespace-nowrap">
                      {run.downloadMbps} Mbps
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-[#3C570A] whitespace-nowrap">
                      {run.uploadMbps} Mbps
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#52525B] whitespace-nowrap">
                      {run.singleStreamMbps ? `${run.singleStreamMbps} Mbps` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#0F0F0F] whitespace-nowrap">
                      {run.idlePingMs} ms
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                          GRADE_STYLE[run.bufferbloatGrade]
                        }`}
                      >
                        {run.bufferbloatGrade} (+{run.bufferbloatDeltaMs})
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#52525B] whitespace-nowrap">
                      {run.stabilityPct ? `${run.stabilityPct}%` : '—'}
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onApplyMeasuredMbps(run.downloadMbps, Math.round(run.idlePingMs))
                          }
                          className="text-xs font-semibold text-[#3C4DE0] hover:underline"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${run.label}`}
                          onClick={() => onDeleteRun(run.id)}
                          className="text-[#6E6E78] hover:text-[#9F1239] p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
