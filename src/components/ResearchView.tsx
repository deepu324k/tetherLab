import { ArrowUpRight } from 'lucide-react';
import {
  GITHUB_REPOS,
  RESEARCH_PAPERS,
  RND_PROTOCOL_COMPARISONS,
} from '../utils/researchData';

const ACCENT_CARD = {
  cobalt: 'bg-[#EEF0FF] border-[#CFD6FF]',
  lime: 'bg-[#F5FCD8] border-[#CFE37D]',
  sky: 'bg-[#ECF6FF] border-[#CFE4FA]',
  blush: 'bg-[#FBF0F3] border-[#F3CED8]',
};

const ACCENT_TAG = {
  cobalt: 'text-[#2E3CC4]',
  lime: 'text-[#355207]',
  sky: 'text-[#174A7C]',
  blush: 'text-[#8F1D32]',
};

export function ResearchView() {
  return (
    <div className="space-y-8">
      <div className="bg-tech-grid border border-[#E4E6EC] rounded-2xl p-6 sm:p-10 space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#3C4DE0] font-semibold">
          Peer-Reviewed Research &amp; Open Source
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F0F0F]">
          Built on real papers, <span className="text-[#8A8A93]">not guesswork</span>
        </h2>
        <p className="text-sm sm:text-base text-[#52525B] max-w-3xl leading-relaxed">
          Every throughput ceiling, buffer formula, and OS tuning rule in TetherLab maps directly to
          published ACM/USENIX/IETF research and production Linux &amp; Android open-source code.
        </p>
      </div>

      {/* Research Papers & Named Authors */}
      <section aria-label="Research papers and RFCs" className="space-y-4">
        <h3 className="font-display text-lg font-bold text-[#0F0F0F]">
          Foundational Papers &amp; IETF RFCs
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {RESEARCH_PAPERS.map((paper) => (
            <article
              key={paper.id}
              className={`rounded-2xl border p-6 flex flex-col justify-between gap-5 ${ACCENT_CARD[paper.accent]}`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className={`font-semibold ${ACCENT_TAG[paper.accent]}`}>
                    {paper.topic} · {paper.venue}
                  </span>
                  <span className="tabular-nums text-[#52525B]">{paper.year}</span>
                </div>

                <h4 className="font-display text-lg font-bold text-[#0F0F0F] leading-snug">
                  {paper.title}
                </h4>

                <p className="text-xs text-[#3C3E4A] leading-relaxed">
                  <span className="font-semibold text-[#0F0F0F]">Authors:</span>{' '}
                  {paper.authors.join(', ')}
                </p>

                <p className="text-sm text-[#27272A] leading-relaxed">{paper.keyFinding}</p>
              </div>

              <div className="pt-4 border-t border-black/10 space-y-3">
                <p className="text-xs text-[#3C3E4A]">
                  <span className="font-semibold text-[#0F0F0F]">Applied in TetherLab:</span>{' '}
                  {paper.appliedInTetherLab}
                </p>
                <a
                  href={paper.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-3d btn-3d-light text-xs px-3.5 py-2"
                >
                  Open Source / Paper
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Protocol Stack Before vs After */}
      <section aria-label="R&D protocol comparison" className="surface-card overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E4E6EC]">
          <h3 className="font-display text-lg font-bold text-[#0F0F0F]">
            Research-Backed Protocol Stack Upgrades
          </h3>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1">
            Comparing legacy phone-tether defaults against modern R&amp;D standards applied by our
            scripts.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#F8F9FB] border-b border-[#E4E6EC] text-xs text-[#52525B]">
                <th className="text-left font-semibold px-6 py-3">Layer</th>
                <th className="text-left font-semibold px-4 py-3">Legacy Default</th>
                <th className="text-left font-semibold px-4 py-3">Recommended R&amp;D Path</th>
                <th className="text-left font-semibold px-6 py-3">Citation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF3]">
              {RND_PROTOCOL_COMPARISONS.map((row) => (
                <tr key={row.layer} className="hover:bg-[#F8F9FB]">
                  <td className="px-6 py-3.5 font-semibold text-[#0F0F0F] whitespace-nowrap">
                    {row.layer}
                  </td>
                  <td className="px-4 py-3.5 text-[#6E6E78]">{row.legacy}</td>
                  <td className="px-4 py-3.5 font-medium text-[#355207]">{row.modern}</td>
                  <td className="px-6 py-3.5 text-xs font-mono text-[#2E3CC4] whitespace-nowrap">
                    {row.source}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Open Source GitHub Repositories */}
      <section aria-label="GitHub repositories" className="space-y-4">
        <h3 className="font-display text-lg font-bold text-[#0F0F0F]">
          Open-Source GitHub Repositories
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {GITHUB_REPOS.map((repo) => (
            <div
              key={repo.id}
              className="surface-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#6E6E78]">
                  <span className="text-[#3C4DE0] font-semibold">{repo.focus}</span>
                  <span>{repo.platform}</span>
                </div>
                <h4 className="font-mono text-sm font-bold text-[#0F0F0F] break-all">
                  {repo.repo}
                </h4>
                <p className="text-xs text-[#52525B] leading-relaxed">{repo.whatItSolves}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E4E6EC]">
                <span className="text-xs text-[#6E6E78] truncate">{repo.maintainer}</span>
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#3C4DE0] hover:underline whitespace-nowrap shrink-0"
                >
                  GitHub
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
