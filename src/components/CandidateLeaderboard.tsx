import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  Minus,
  Search,
} from 'lucide-react';
import type {
  Failure,
  LeaderboardFilter,
  MatchState,
  RunViewItem,
  SortField,
} from '../types/screening';

interface CandidateLeaderboardProps {
  runId: string;
  items: RunViewItem[];
  failed: Failure[];
  fileNameByCandidateId: Map<string, { displayName: string; filename: string }>;
  filter: LeaderboardFilter;
  onFilterChange: (filter: LeaderboardFilter) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortField: SortField;
  onSortFieldChange: (field: SortField) => void;
  selectedCandidateId: string | null;
  onInspectReport: (candidateId: string) => void;
}

export const CandidateLeaderboard: React.FC<CandidateLeaderboardProps> = ({
  runId,
  items,
  failed,
  fileNameByCandidateId,
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  sortField,
  onSortFieldChange,
  selectedCandidateId,
  onInspectReport,
}) => {
  if (items.length === 0 && failed.length === 0) return null;

  const hasRankShifts = items.some(
    (item) => item.previousRank !== null && item.previousRank !== item.row.rank
  );

  const filtered = items
    .filter((item) => {
      if (filter === 'met_all_required') {
        return item.row.matches
          .filter((m) => m.priority === 'required')
          .every((m) => m.state === 'met');
      }
      if (filter === 'missing_info') return item.hasMissingInfo;
      if (filter === 'conflict_or_absent') return item.hasNegativeOrConflict;
      if (filter === 'rank_changed') {
        return item.previousRank !== null && item.previousRank !== item.row.rank;
      }
      return true;
    })
    .filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      const haystack = [
        item.row.candidate_id,
        item.displayName,
        item.filename,
        ...item.missingPaths,
        ...item.row.matches.map((m) => `${m.skill} ${m.state}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

  const sorted = [...filtered].sort((a, b) => {
    if (sortField === 'score') return b.row.score - a.row.score;
    if (sortField === 'met_count') return b.metCount - a.metCount;
    if (sortField === 'missing_count') return b.missingPaths.length - a.missingPaths.length;
    return a.row.rank - b.row.rank;
  });

  const matchPillClass = (state: MatchState) => {
    switch (state) {
      case 'met':
        return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
      case 'absent':
        return 'bg-rose-50 text-rose-700 ring-rose-200';
      case 'conflict':
        return 'bg-amber-50 text-amber-800 ring-amber-300';
      default:
        return 'bg-slate-100 text-slate-600 ring-slate-200';
    }
  };

  const matchSymbol = (state: MatchState) => {
    switch (state) {
      case 'met':
        return '✓';
      case 'absent':
        return '✕';
      case 'conflict':
        return '⚡';
      default:
        return '?';
    }
  };

  const renderRankDelta = (item: RunViewItem) => {
    if (item.previousRank === null) return null;
    const delta = item.previousRank - item.row.rank;
    if (delta > 0) {
      return (
        <span
          title={`Moved up from #${item.previousRank}`}
          className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200 tabular-nums"
        >
          <ArrowUp className="h-2.5 w-2.5" />
          {delta}
        </span>
      );
    }
    if (delta < 0) {
      return (
        <span
          title={`Moved down from #${item.previousRank}`}
          className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200 tabular-nums"
        >
          <ArrowDown className="h-2.5 w-2.5" />
          {Math.abs(delta)}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
        <Minus className="h-2.5 w-2.5" />
      </span>
    );
  };

  const filterChips: Array<{ id: LeaderboardFilter; label: string }> = [
    { id: 'all', label: `All (${items.length})` },
    {
      id: 'met_all_required',
      label: `All Required Met (${items.filter((i) => i.row.matches.filter((m) => m.priority === 'required').every((m) => m.state === 'met')).length})`,
    },
    {
      id: 'missing_info',
      label: `Missing Info (${items.filter((i) => i.hasMissingInfo).length})`,
    },
    {
      id: 'conflict_or_absent',
      label: `Absent/Conflict (${items.filter((i) => i.hasNegativeOrConflict).length})`,
    },
  ];

  if (hasRankShifts) {
    filterChips.push({
      id: 'rank_changed',
      label: `Rank Shifted (${items.filter((i) => i.previousRank !== null && i.previousRank !== i.row.rank).length})`,
    });
  }

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-1 text-sm font-semibold text-slate-900">
              Ranked Candidates
            </h2>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
              run: {runId}
            </span>
            {filterChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => onFilterChange(chip.id)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  filter === chip.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56 sm:flex-initial">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search ID, skill, missing path..."
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <select
              aria-label="Sort ranked rows"
              value={sortField}
              onChange={(e) => onSortFieldChange(e.target.value as SortField)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="rank">Sort: Rank (#1 → #N)</option>
              <option value="score">Sort: Score</option>
              <option value="met_count">Sort: Met Skills</option>
              <option value="missing_count">Sort: Missing Count</option>
            </select>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Score (0–100)</th>
                <th className="px-4 py-3">Matches (Request Order)</th>
                <th className="px-4 py-3">Missing Paths</th>
                <th className="px-4 py-3 text-right">Report Endpoint</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sorted.map((item) => {
                const isSelected = selectedCandidateId === item.row.candidate_id;
                const scoreDelta =
                  item.previousScore !== null
                    ? Number((item.row.score - item.previousScore).toFixed(2))
                    : null;

                return (
                  <tr
                    key={item.row.candidate_id}
                    onClick={() => onInspectReport(item.row.candidate_id)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-indigo-50/60' : 'hover:bg-slate-50/90'
                    }`}
                  >
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex h-6 min-w-[26px] items-center justify-center rounded-md px-1.5 font-mono text-xs font-bold tabular-nums ${
                            item.row.rank <= 3
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          #{item.row.rank}
                        </span>
                        {renderRankDelta(item)}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800">
                          {item.row.candidate_id}
                        </span>
                        <span className="font-semibold text-slate-900">{item.displayName}</span>
                      </div>
                      <div className="mt-1 font-mono text-[10px] text-slate-400">
                        {item.filename}
                        {item.file ? ` · file_index ${item.file.file_index}` : ''}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                          {item.row.score}
                        </span>
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              item.row.score >= 75
                                ? 'bg-emerald-500'
                                : item.row.score >= 50
                                  ? 'bg-indigo-500'
                                  : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, item.row.score))}%` }}
                          />
                        </div>
                      </div>
                      {scoreDelta !== null && scoreDelta !== 0 && (
                        <p
                          className={`mt-1 font-mono text-[10px] font-semibold tabular-nums ${
                            scoreDelta > 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta} vs prev run
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="mb-1.5 text-[11px] font-medium text-slate-600 tabular-nums">
                        {item.metCount} met · {item.unknownCount} unknown
                        {item.absentCount > 0 ? ` · ${item.absentCount} absent` : ''}
                        {item.conflictCount > 0 ? ` · ${item.conflictCount} conflict` : ''}
                      </div>
                      <div className="flex max-w-[320px] flex-wrap gap-1">
                        {item.row.matches.slice(0, 6).map((m) => (
                          <span
                            key={m.skill}
                            title={`${m.skill} (${m.priority}) — ${m.state}${
                              m.evidence[0] ? `: "${m.evidence[0].quote}"` : ''
                            }`}
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${matchPillClass(
                              m.state
                            )}`}
                          >
                            <span>{matchSymbol(m.state)}</span>
                            <span>{m.skill}</span>
                            <span className="opacity-65 font-mono text-[9px]">
                              {m.priority === 'required' ? 'REQ' : 'PREF'}
                            </span>
                          </span>
                        ))}
                        {item.row.matches.length > 6 && (
                          <span className="self-center text-[10px] text-slate-400">
                            +{item.row.matches.length - 6} more
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      {item.missingPaths.length === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          None
                        </span>
                      ) : (
                        <div className="flex max-w-[180px] flex-wrap gap-1">
                          {item.missingPaths.map((path) => (
                            <span
                              key={path}
                              className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200"
                            >
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {path}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectReport(item.row.candidate_id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                      >
                        GET Report
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="divide-y divide-slate-100 md:hidden">
          {sorted.map((item) => (
            <div
              key={item.row.candidate_id}
              onClick={() => onInspectReport(item.row.candidate_id)}
              className="cursor-pointer space-y-2 p-4 hover:bg-slate-50"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 min-w-[26px] items-center justify-center rounded-md bg-indigo-600 px-1.5 font-mono text-xs font-bold text-white tabular-nums">
                    #{item.row.rank}
                  </span>
                  {renderRankDelta(item)}
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      <span className="mr-1.5 font-mono text-xs text-slate-500">
                        {item.row.candidate_id}
                      </span>
                      {item.displayName}
                    </p>
                    <p className="font-mono text-[10px] text-slate-400">{item.filename}</p>
                  </div>
                </div>
                <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  {item.row.score}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {item.row.matches.slice(0, 5).map((m) => (
                  <span
                    key={m.skill}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${matchPillClass(
                      m.state
                    )}`}
                  >
                    {matchSymbol(m.state)} {m.skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {sorted.length === 0 && items.length > 0 && (
          <div className="px-6 py-8 text-center text-xs text-slate-500">
            No ranked candidates match your current filter or search query.
          </div>
        )}
      </section>

      {/* Failed Batch Files (`run.failed[]`) */}
      {failed.length > 0 && (
        <section className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-900">
                Failed Candidates in Run ({failed.length})
              </h3>
            </div>
            <span className="text-[11px] text-rose-800">
              Excluded from <code className="font-mono">ranked[]</code>; clickable to inspect failed report
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {failed.map((failure) => {
              const meta = fileNameByCandidateId.get(failure.candidate_id);
              return (
                <button
                  key={failure.candidate_id}
                  type="button"
                  onClick={() => onInspectReport(failure.candidate_id)}
                  className="flex items-center justify-between rounded-lg border border-rose-200 bg-white px-3 py-2 text-left text-xs transition hover:border-rose-300"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-slate-800">
                        {failure.candidate_id}
                      </span>
                      <span className="truncate font-medium text-slate-700">
                        {meta?.displayName ?? failure.candidate_id}
                      </span>
                    </div>
                    <p className="truncate font-mono text-[10px] text-slate-400">
                      {meta?.filename ?? 'Failed upload'}
                    </p>
                  </div>
                  <span className="ml-2 shrink-0 rounded bg-rose-100 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-800">
                    {failure.error}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
