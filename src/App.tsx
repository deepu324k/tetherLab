/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Gauge,
  LayoutDashboard,
  Package,
  Wrench,
} from 'lucide-react';
import { AppPackageView } from './components/AppPackageView';
import { BenchmarkView } from './components/BenchmarkView';
import { CalculatorView } from './components/CalculatorView';
import { GuidedFixView } from './components/GuidedFixView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OptimizerScriptsView } from './components/OptimizerScriptsView';
import { OverviewView } from './components/OverviewView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ResearchView } from './components/ResearchView';
import { TriageView } from './components/TriageView';
import { calculateGuidedProjection } from './utils/guidedFixes';
import { APP_VERSION } from './utils/releasePackager';
import { DEFAULT_PROFILE } from './utils/tetherMath';
import type { BenchmarkRun, LaptopOS, LinkProfile } from './utils/types';

type ViewId = 'overview' | 'easyfix' | 'benchmark' | 'app' | 'research' | 'triage';

const PROFILE_KEY = 'tetherlab_profile_v1';
const RUNS_KEY = 'tetherlab_runs_v1';
const FIXES_KEY = 'tetherlab_fixes_v1';

const NAV_ITEMS: { id: ViewId; label: string; short: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', short: 'Home', icon: LayoutDashboard },
  { id: 'easyfix', label: 'Easy Fix', short: 'Fix', icon: Wrench },
  { id: 'benchmark', label: 'System Test', short: 'Test', icon: Gauge },
  { id: 'app', label: 'Windows & App', short: 'App', icon: Package },
  { id: 'research', label: 'R&D Papers', short: 'Papers', icon: BookOpen },
  { id: 'triage', label: 'Triage', short: 'Triage', icon: Activity },
];

function loadSavedProfile(): LinkProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<LinkProfile>;
    return { ...DEFAULT_PROFILE, ...parsed };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadSavedRuns(): BenchmarkRun[] {
  try {
    const raw = localStorage.getItem(RUNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BenchmarkRun[]) : [];
  } catch {
    return [];
  }
}

function loadSavedFixes(): string[] {
  try {
    const raw = localStorage.getItem(FIXES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [appTab, setAppTab] = useState<'pack' | 'scripts' | 'calculator'>('pack');
  const [profile, setProfile] = useState<LinkProfile>(() => loadSavedProfile());
  const [runs, setRuns] = useState<BenchmarkRun[]>(() => loadSavedRuns());
  const [completedFixes, setCompletedFixes] = useState<string[]>(() => loadSavedFixes());

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(RUNS_KEY, JSON.stringify(runs));
    } catch {
      // Ignore storage quota errors
    }
  }, [runs]);

  useEffect(() => {
    try {
      localStorage.setItem(FIXES_KEY, JSON.stringify(completedFixes));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedFixes]);

  const projection = calculateGuidedProjection(profile, completedFixes);

  const navigate = (view: ViewId) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFix = (id: string) => {
    setCompletedFixes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleResetFixes = () => {
    setCompletedFixes([]);
  };

  const handleChangeOs = (os: LaptopOS) => {
    setProfile((prev) => ({ ...prev, laptopOs: os }));
  };

  const handleAddRun = (run: BenchmarkRun) => {
    setRuns((prev) => [run, ...prev].slice(0, 30));
  };

  const handleDeleteRun = (id: string) => {
    setRuns((prev) => prev.filter((r) => r.id !== id));
  };

  const handleApplyMeasuredMbps = (mbps: number, rttMs: number) => {
    setProfile((prev) => ({
      ...prev,
      laptopMeasuredMbps: Math.max(1, Math.round(mbps)),
      rttMs: Math.max(5, Math.min(300, rttMs)),
    }));
    navigate('overview');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#0F0F0F]">
      {/* Crisp 3-Zone Sticky White Header (Invisible Tech editorial layout) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E4E6EC]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand Wordmark + v1.0.0 Badge */}
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0F0F0F]" aria-hidden="true" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0F0F0F]">
              TetherLab
            </span>
            <span className="hidden sm:inline font-mono text-[10px] font-bold text-[#3C4DE0] bg-[#EEF0FF] border border-[#CFD6FF] px-1.5 py-0.5 rounded">
              v{APP_VERSION}
            </span>
          </button>

          {/* Center: Single-Line Navigation (Desktop) */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigate(item.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#0F0F0F] bg-[#F2F4F8] font-semibold'
                      : 'text-[#52525B] hover:text-[#0F0F0F] hover:bg-[#F8F9FB]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Install App + Tactile Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton
              variant="header"
              onOpenReleaseHub={() => {
                setAppTab('pack');
                navigate('app');
              }}
            />
            <button
              type="button"
              onClick={() => navigate('benchmark')}
              className="btn-3d btn-3d-dark px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm"
            >
              System Test
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-24 lg:pb-14">
        {activeView === 'overview' && (
          <OverviewView
            profile={profile}
            latestRun={runs[0] ?? null}
            completedFixCount={projection.completedCount}
            totalFixCount={projection.totalCount}
            projectedGuidedMbps={projection.projectedMbps}
            onChangeProfile={setProfile}
            onOpenEasyFix={() => navigate('easyfix')}
            onOpenAppPack={() => {
              setAppTab('pack');
              navigate('app');
            }}
            onOpenScripts={() => {
              setAppTab('scripts');
              navigate('app');
            }}
            onOpenBenchmark={() => navigate('benchmark')}
            onOpenResearch={() => navigate('research')}
            onOpenTriage={() => navigate('triage')}
          />
        )}

        {activeView === 'easyfix' && (
          <GuidedFixView
            profile={profile}
            completedIds={completedFixes}
            onToggleFix={handleToggleFix}
            onResetFixes={handleResetFixes}
            onOpenAppPack={() => {
              setAppTab('pack');
              navigate('app');
            }}
            onOpenBenchmark={() => navigate('benchmark')}
          />
        )}

        {activeView === 'benchmark' && (
          <BenchmarkView
            activeLinkMode={profile.linkMode}
            phone5gMbps={profile.phone5gMbps}
            runs={runs}
            onAddRun={handleAddRun}
            onDeleteRun={handleDeleteRun}
            onClearRuns={() => setRuns([])}
            onApplyMeasuredMbps={handleApplyMeasuredMbps}
          />
        )}

        {activeView === 'app' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E6EC] pb-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F0F0F]">
                  Windows, Mobile &amp; Tuning
                </h2>
                <p className="text-sm text-[#52525B] mt-1">
                  1-click double-click Windows launcher, GitHub kit, scripts, and MTU/BDP lab.
                </p>
              </div>
              <div
                role="tablist"
                aria-label="App and tuning tools"
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  role="tab"
                  type="button"
                  aria-selected={appTab === 'pack'}
                  onClick={() => setAppTab('pack')}
                  className={`btn-3d text-xs px-4 py-2 ${
                    appTab === 'pack' ? 'btn-3d-dark' : 'btn-3d-light'
                  }`}
                >
                  1-Click App &amp; GitHub
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={appTab === 'scripts'}
                  onClick={() => setAppTab('scripts')}
                  className={`btn-3d text-xs px-4 py-2 ${
                    appTab === 'scripts' ? 'btn-3d-dark' : 'btn-3d-light'
                  }`}
                >
                  OS Scripts
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={appTab === 'calculator'}
                  onClick={() => setAppTab('calculator')}
                  className={`btn-3d text-xs px-4 py-2 ${
                    appTab === 'calculator' ? 'btn-3d-dark' : 'btn-3d-light'
                  }`}
                >
                  BDP &amp; MTU Lab
                </button>
              </div>
            </div>

            {appTab === 'pack' ? (
              <AppPackageView profile={profile} />
            ) : appTab === 'scripts' ? (
              <OptimizerScriptsView profile={profile} onChangeOs={handleChangeOs} />
            ) : (
              <CalculatorView profile={profile} onChangeProfile={setProfile} />
            )}
          </div>
        )}

        {activeView === 'research' && <ResearchView />}

        {activeView === 'triage' && (
          <TriageView
            profile={profile}
            onChangeSymptoms={(symptoms) => setProfile((prev) => ({ ...prev, symptoms }))}
          />
        )}
      </main>

      {/* Minimal White Editorial Footer */}
      <footer className="hidden lg:block border-t border-[#E4E6EC] bg-[#FFFFFF]">
        <div className="max-w-[1280px] mx-auto px-8 py-6 flex items-center justify-between text-xs text-[#6E6E78]">
            <span className="font-medium text-[#0F0F0F]">
              TetherLab v{APP_VERSION} · 5G Hotspot &amp; USB Tethering Optimizer
            </span>
            <span className="font-mono">Windows · Android · iPhone · macOS · Linux</span>
          </div>
        </footer>

        <OfflineIndicator />

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-sm border-t border-[#E4E6EC] grid grid-cols-6 h-16 pb-safe"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors ${
                active ? 'text-[#0F0F0F]' : 'text-[#6E6E78]'
              }`}
            >
              <Icon
                className={`w-4 h-4 ${active ? 'text-[#3C4DE0]' : ''}`}
                aria-hidden="true"
              />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
