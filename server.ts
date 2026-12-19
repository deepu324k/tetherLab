import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Pre-allocated 1 MiB incompressible buffer for deterministic HTTP download benchmarks
const PAYLOAD_CHUNK = crypto.randomBytes(1024 * 1024);

function createDecisionsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const VALID_LINK_MODES = new Set([
  'wifi_24_40',
  'wifi_5_40',
  'wifi_5_80_ac',
  'wifi_5_80_ax',
  'wifi_6_160_ax',
  'usb2_rndis',
  'usb2_ncm',
  'usb3_ncm',
  'eth_1g',
  'eth_25g',
]);

const VALID_OS = new Set(['windows', 'macos', 'linux', 'android']);
const VALID_CARRIERS = new Set(['standard_5g', 'cgnat_464xlat', 'vpn_wrapped']);

function sanitizeNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Real latency / jitter ping endpoint
  app.get('/api/speedtest/ping', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.json({ ok: true, serverTime: Date.now() });
  });

  // Real download throughput endpoint (capped at 32 MiB per stream request for sustained runs)
  app.get('/api/speedtest/payload', (req: Request, res: Response) => {
    const requested = Number(req.query.bytes);
    const totalBytes = Number.isFinite(requested)
      ? Math.max(64 * 1024, Math.min(32 * 1024 * 1024, Math.floor(requested)))
      : 8 * 1024 * 1024;

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', String(totalBytes));
    res.setHeader('X-Content-Type-Options', 'nosniff');

    let remaining = totalBytes;
    const writeNext = () => {
      while (remaining > 0) {
        const size = Math.min(remaining, PAYLOAD_CHUNK.length);
        const slice = size === PAYLOAD_CHUNK.length ? PAYLOAD_CHUNK : PAYLOAD_CHUNK.subarray(0, size);
        remaining -= size;
        const ok = res.write(slice);
        if (!ok) {
          res.once('drain', writeNext);
          return;
        }
      }
      res.end();
    };

    req.on('close', () => {
      remaining = 0;
    });

    writeNext();
  });

  // Real upload throughput endpoint (drains stream up to 32 MiB without storing)
  app.post('/api/speedtest/upload', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const maxBytes = 32 * 1024 * 1024;
    const start = process.hrtime.bigint();
    let bytesReceived = 0;
    let aborted = false;

    req.on('data', (chunk: Buffer) => {
      bytesReceived += chunk.length;
      if (bytesReceived > maxBytes && !aborted) {
        aborted = true;
        res.status(413).json({ error: 'Upload payload exceeds 32 MiB test cap.' });
        req.destroy();
      }
    });

    req.on('end', () => {
      if (aborted) return;
      const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
      res.json({
        ok: true,
        bytesReceived,
        durationMs: Number(elapsedMs.toFixed(2)),
      });
    });

    req.on('error', () => {
      if (!res.headersSent) {
        res.status(400).json({ error: 'Upload stream interrupted.' });
      }
    });
  });

  // Gemini Decisions API (gemini-decision-2) calibrated tethering bottleneck triage
  app.post('/api/diagnose', async (req: Request, res: Response) => {
    const decisionsAi = createDecisionsClient();
    if (!decisionsAi) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add a valid key in Settings > Secrets to run live Gemini Decision 2 triage.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }

    const phone5gMbps = sanitizeNumber(body.phone5gMbps, 10, 5000, 500);
    const laptopMeasuredMbps = sanitizeNumber(body.laptopMeasuredMbps, 1, 5000, 250);
    const rttMs = sanitizeNumber(body.rttMs, 1, 1000, 38);
    const currentMtu = sanitizeNumber(body.currentMtu, 1280, 1500, 1500);
    const linkMode = VALID_LINK_MODES.has(String(body.linkMode)) ? String(body.linkMode) : 'wifi_5_40';
    const laptopOs = VALID_OS.has(String(body.laptopOs)) ? String(body.laptopOs) : 'windows';
    const carrierType = VALID_CARRIERS.has(String(body.carrierType))
      ? String(body.carrierType)
      : 'cgnat_464xlat';
    const wifiPowerSave = Boolean(body.wifiPowerSave);
    const cableRating = typeof body.cableRating === 'string' ? body.cableRating.slice(0, 32) : 'unknown';
    const hotspotBandsSupported =
      typeof body.hotspotBandsSupported === 'string'
        ? body.hotspotBandsSupported.slice(0, 16)
        : '5ghz';
    const symptoms =
      typeof body.symptoms === 'string' ? body.symptoms.trim().slice(0, 600) : '';

    const profileSummary = {
      phone_5g_direct_mbps: phone5gMbps,
      laptop_tethered_mbps: laptopMeasuredMbps,
      captured_efficiency_pct: Number(((laptopMeasuredMbps / phone5gMbps) * 100).toFixed(1)),
      rtt_ms: rttMs,
      active_link_mode: linkMode,
      laptop_os: laptopOs,
      cable_rating: cableRating,
      carrier_encapsulation: carrierType,
      current_mtu_bytes: currentMtu,
      laptop_wifi_power_save: wifiPowerSave,
      phone_hotspot_max_band: hotspotBandsSupported,
      user_reported_symptoms: symptoms || 'None provided.',
    };

    try {
      const result = await decisionsAi.decisions.create({
        model: 'gemini-decision-2',
        input: [
          {
            type: 'text',
            text:
              'Evaluate this 5G phone-to-laptop tethering diagnostic snapshot. ' +
              'Focus on real physical and protocol ceilings (Wi-Fi half-duplex 40 MHz vs 80/160 MHz, ' +
              'USB 2.0 480 Mbps raw + Windows RNDIS driver overhead, GTP-U/464XLAT MTU mismatch, ' +
              'TCP BDP window sizing, and carrier hotspot QCI/TTL throttling).\n' +
              JSON.stringify(profileSummary),
          },
        ],
        questions: {
          primary_bottleneck: {
            type: 'choice',
            instructions:
              'What is the single most likely primary bottleneck limiting laptop throughput relative to the phone 5G speed?',
            criteria: {
              wifi_radio_ceiling:
                'Wi-Fi hotspot narrow channel (2.4 GHz or 5 GHz 40 MHz), half-duplex airtime loss, or power save.',
              usb2_rndis_ceiling:
                'USB 2.0 cable/port signaling limit (480 Mbps raw) or single-threaded RNDIS driver overhead.',
              mtu_fragmentation:
                'MTU 1500 exceeding carrier GTP-U/464XLAT or VPN encapsulation (needs 1360–1420 bytes).',
              tcp_window_bdp:
                'High RTT combined with small default TCP receive buffers or disabled RSS/RSC/BBR.',
              carrier_hotspot_throttle:
                'Significant drop even on wide Wi-Fi 6 / USB 3 / Ethernet links, pointing to carrier QCI or TTL cap.',
              other: 'Already near native 5G speed or insufficient evidence to isolate one cause.',
            },
          },
          usb_cable_suspect: {
            type: 'noul',
            instructions:
              'Is a USB 2.0 charging cable or USB 2.0 RNDIS driver likely capping wired tethering slower than Wi-Fi hotspot?',
            criteria: {
              true_description: 'Reported USB slowness, unknown/charge cable, RNDIS mode, or wired cap under 250 Mbps.',
              false_description: 'Verified USB 3.x NCM or Gigabit Ethernet setup, or no USB bottleneck indicated.',
            },
          },
          carrier_throttle_suspect: {
            type: 'noul',
            instructions:
              'Does the diagnostic snapshot suggest the mobile carrier is throttling hotspot/tethered traffic separately from direct phone 5G?',
            criteria: {
              true_description:
                'Laptop speed stays sharply below direct 5G even when using Wi-Fi 6 80/160 MHz, USB 3.x, or Ethernet with tuned MTU.',
              false_description:
                'Local Wi-Fi 40 MHz, USB 2.0 RNDIS, MTU 1500, or power saving already explains most of the gap.',
            },
          },
          hardware_upgrade_needed: {
            type: 'noul',
            instructions:
              'Would buying a USB-C Gigabit/2.5GbE Ethernet adapter (for Ethernet tethering) deliver a major reliability or speed improvement over the current link?',
            criteria: {
              true_description:
                'Current link is Wi-Fi 2.4/5 GHz 40 MHz or USB 2.0 RNDIS while direct 5G exceeds 300 Mbps.',
              false_description:
                'User already uses Ethernet tethering, USB 3.x NCM, or 6 GHz Wi-Fi 6E near native 5G speed.',
            },
          },
          throughput_severity: {
            type: 'score',
            instructions:
              'Rate the severity of throughput loss between the phone direct 5G speed and the tethered laptop speed.',
            criteria: [
              'Minimal loss: laptop captures 85% or more of direct 5G speed.',
              'Moderate loss: laptop captures 65% to 84% of direct 5G speed.',
              'Severe loss: laptop captures 40% to 64% of direct 5G speed (roughly halved).',
              'Critical loss: laptop captures under 40% of direct 5G speed.',
            ],
          },
          recommended_next_path: {
            type: 'choice',
            instructions:
              'Which single optimization path should the user execute first for the fastest practical gain?',
            criteria: {
              switch_ethernet_tether:
                'Use a USB-C 1GbE/2.5GbE Ethernet adapter with Android Ethernet Tethering.',
              upgrade_wifi6_80mhz:
                'Enable 5 GHz 80 MHz / Wi-Fi 6 or 6 GHz hotspot band and disable laptop Wi-Fi power saving.',
              upgrade_usb3_ncm:
                'Switch to a certified USB 3.x 10 Gbps cable and USB NCM driver instead of RNDIS.',
              apply_os_mtu_tcp:
                'Lower interface MTU to 1400–1420 bytes and tune TCP BBR / receive auto-tuning.',
              audit_carrier_plan:
                'Confirm whether carrier hotspot QCI/APN caps apply by testing Ethernet vs direct phone.',
              other: 'No immediate change needed.',
            },
          },
        },
      });

      if (!result.answers) {
        res.status(422).json({
          error: 'Decision model did not return answers for this input.',
          promptFeedback: result.prompt_feedback ?? null,
        });
        return;
      }

      res.json({
        model: 'gemini-decision-2',
        totalInputTokens: result.usage?.total_input_tokens,
        totalOutputTokens: result.usage?.total_output_tokens,
        answers: result.answers,
      });
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string };
      const status = typeof e.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500;
      const message =
        e.message || 'Failed to evaluate diagnostic snapshot via Gemini Decision 2.';
      console.error('[/api/diagnose] Error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TetherLab server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TetherLab server:', err);
  process.exit(1);
});
