import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  Code2,
  Download,
  FileWarning,
  Loader2,
  Quote,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  Failure,
  MatchState,
  Report,
  Row,
} from '../types/screening';

interface CandidateDrawerProps {
  report: Report | null;
  displayName: string;
  filename: string;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
  onExportReport: (report: Report) => void;
}

type DrawerTab = 'matches' | 'facts' | 'roles' | 'raw';

function isRowResult(result: Row | Failure): result is Row {
  return 'rank' in result && 'score' in result;
}

export const CandidateDrawer: React.FC<CandidateDrawerProps> = ({
  report,
  displayName,
  filename,
  isLoading,
  error,
  onClose,
  onExportReport,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('matches');

  if (!report && !isLoading && !error) return null;

  const stateBadgeClass = (state: MatchState) => {
    switch (state) {
      case 'met':
        return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
      case 'absent':
        return 'bg-rose-50 text-rose-800 ring-rose-200';
      case 'conflict':
        return 'bg-amber-50 text-amber-900 ring-amber-300';
      default:
        return 'bg-slate-100 text-slate-700 ring-slate-200';
    }
  };

  const tabs: Array<{ id: DrawerTab; label: string }> = [
    { id: 'matches', label: 'Evaluation Matches' },
    {
      id: 'facts',
      label:
        report?.file.status === 'ready'
          ? `Facts (${report.file.facts.length})`
          : 'Facts',
    },
    {
      id: 'roles',
      label:
        report?.file.status === 'ready'
          ? `Roles & Missing (${report.file.missing.length})`
          : 'Roles & Missing',
    },
    { id: 'raw', label: 'Report JSON' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              {report && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                    run: {report.run_id}
                  </span>
                  <span className="rounded bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                    batch: {report.batch_id}
                  </span>
                  {isRowResult(report.result) ? (
                    <>
                      <span className="rounded-md bg-indigo-600 px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums">
                        Rank #{report.result.rank}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-900 tabular-nums">
                        Score {report.result.score}
                      </span>
                    </>
                  ) : (
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-mono text-xs font-bold text-rose-800">
                      Failed: {report.result.error}
                    </span>
                  )}
                </div>
              )}

              <h3 className="mt-2 text-lg font-bold text-slate-900">
                {displayName || report?.file.candidate_id || 'Candidate Report'}
              </h3>
              <p className="font-mono text-xs text-slate-500">
                {report ? `${report.file.candidate_id} · file_index ${report.file.file_index} · ` : ''}
                {filename}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {report && (
                <button
                  type="button"
                  onClick={() => onExportReport(report)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  JSON
                </button>
              )}
              <button
                type="button"
                aria-label="Close report drawer"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {report && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-16 text-xs font-medium text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              Fetching <code className="font-mono">GET /runs/.../reports/...</code>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>{error}</div>
            </div>
          )}

          {report && !isLoading && (
            <>
              {/* Failed Candidate Banner */}
              {report.file.status === 'failed' && !isRowResult(report.result) && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-900">
                    <FileWarning className="h-4 w-4 text-rose-600" />
                    File Processing Failure ({report.result.error})
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-rose-900">
                    Candidate <code className="font-mono font-bold">{report.file.candidate_id}</code>{' '}
                    (file_index <code className="font-mono">{report.file.file_index}</code>) failed
                    during batch extraction with issue code{' '}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold text-rose-700">
                      {report.result.error}
                    </code>
                    . Failed reports return <code className="font-mono">Failure</code> and the failed{' '}
                    <code className="font-mono">FileResult</code>.
                  </p>
                </div>
              )}

              {activeTab === 'matches' && isRowResult(report.result) && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-indigo-900">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                      Immutable Run Review Snapshot
                    </div>
                    <p className="mt-1 text-slate-700">{report.review.jd}</p>
                  </div>

                  <div className="space-y-2">
                    {report.result.matches.map((match) => (
                      <div
                        key={match.skill}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              {match.skill}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                match.priority === 'required'
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {match.priority}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase ring-1 ring-inset ${stateBadgeClass(
                              match.state
                            )}`}
                          >
                            {match.state}
                          </span>
                        </div>

                        {match.evidence.length === 0 ? (
                          <p className="mt-2 text-[11px] italic text-slate-400">
                            No evidence quotes (state: {match.state})
                          </p>
                        ) : (
                          <div className="mt-2 space-y-1.5">
                            {match.evidence.map((ev, idx) => (
                              <div
                                key={idx}
                                className="flex items-start gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-700"
                              >
                                <Quote className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                                <div>
                                  <span className="mr-1.5 font-mono font-semibold text-slate-500">
                                    p.{ev.page}
                                  </span>
                                  <span>&quot;{ev.quote}&quot;</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'facts' && report.file.status === 'ready' && (
                <div className="space-y-2.5">
                  {report.file.facts.length === 0 ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-800">
                      <code className="font-mono font-bold">facts</code> array is empty (flagged in{' '}
                      <code className="font-mono">file.missing</code>).
                    </div>
                  ) : (
                    report.file.facts.map((fact, idx) => (
                      <div
                        key={`${fact.skill}-${idx}`}
                        className="flex flex-col gap-1.5 rounded-xl border border-slate-200 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{fact.skill}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              fact.polarity === 'positive'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {fact.polarity}
                          </span>
                        </div>
                        <p className="rounded bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-700">
                          <span className="mr-1.5 font-mono font-semibold text-slate-500">
                            p.{fact.evidence.page}
                          </span>
                          &quot;{fact.evidence.quote}&quot;
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'roles' && report.file.status === 'ready' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 p-4 text-xs">
                    <h4 className="mb-2 flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-500">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                      Extracted Missing Paths (<code className="font-mono">file.missing</code>)
                    </h4>
                    {report.file.missing.length === 0 ? (
                      <p className="text-emerald-700 font-medium">
                        No missing paths (<code className="font-mono">[]</code>).
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {report.file.missing.map((path) => (
                          <span
                            key={path}
                            className="rounded bg-rose-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200"
                          >
                            {path}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4 text-xs">
                    <h4 className="mb-3 flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-500">
                      <Briefcase className="h-3.5 w-3.5" />
                      Extracted Roles ({report.file.roles.length})
                    </h4>
                    {report.file.roles.length === 0 ? (
                      <p className="text-rose-700 font-medium">
                        No roles extracted (<code className="font-mono">roles: []</code>).
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {report.file.roles.map((role, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-slate-900">
                                <span className="mr-1.5 font-mono text-[10px] text-slate-400">
                                  roles[{idx}]
                                </span>
                                {role.title}
                              </span>
                              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                                <span
                                  className={
                                    role.start
                                      ? 'text-slate-700'
                                      : 'rounded bg-rose-100 px-1.5 py-0.5 font-bold text-rose-700'
                                  }
                                >
                                  {role.start ?? 'start: null'}
                                </span>
                                <span className="text-slate-400">→</span>
                                <span
                                  className={
                                    role.end
                                      ? 'text-slate-700'
                                      : 'rounded bg-rose-100 px-1.5 py-0.5 font-bold text-rose-700'
                                  }
                                >
                                  {role.end ?? 'end: null'}
                                </span>
                              </div>
                            </div>
                            <p className="mt-1.5 text-[11px] text-slate-600">
                              <span className="mr-1 font-mono text-slate-400">
                                p.{role.evidence.page}
                              </span>
                              &quot;{role.evidence.quote}&quot;
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'raw' && (
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Code2 className="h-3.5 w-3.5" />
                    Exact HTTP v1 Report Wire Payload
                  </h4>
                  <pre className="max-h-[540px] overflow-auto rounded-lg bg-slate-900 p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300">
                    {JSON.stringify(report, null, 2)}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
