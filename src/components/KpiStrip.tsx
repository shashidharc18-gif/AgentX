import React from 'react';
import { AlertTriangle, Award, ShieldAlert, Users } from 'lucide-react';
import type { Failure, LeaderboardFilter, RunViewItem } from '../types/screening';

interface KpiStripProps {
  items: RunViewItem[];
  failed: Failure[];
  activeFilter: LeaderboardFilter;
  onSelectFilter: (filter: LeaderboardFilter) => void;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  items,
  failed,
  activeFilter,
  onSelectFilter,
}) => {
  if (items.length === 0 && failed.length === 0) return null;

  const avgScore =
    items.length > 0
      ? (items.reduce((sum, item) => sum + item.row.score, 0) / items.length).toFixed(1)
      : '0';

  const metAllRequiredCount = items.filter((item) =>
    item.row.matches
      .filter((m) => m.priority === 'required')
      .every((m) => m.state === 'met')
  ).length;

  const missingInfoCount = items.filter((item) => item.hasMissingInfo).length;
  const conflictOrAbsentCount = items.filter((item) => item.hasNegativeOrConflict).length;

  const cards: Array<{
    id: LeaderboardFilter;
    label: string;
    value: number;
    subtext: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: 'all',
      label: 'Ranked Candidates',
      value: items.length,
      subtext: `Avg score: ${avgScore} · ${failed.length} failed file(s)`,
      icon: <Users className="h-4 w-4 text-slate-600" />,
      accent: 'border-slate-200 hover:border-slate-300',
    },
    {
      id: 'met_all_required',
      label: 'All Required Met',
      value: metAllRequiredCount,
      subtext: 'Zero absent/unknown required skills',
      icon: <Award className="h-4 w-4 text-emerald-600" />,
      accent: 'border-emerald-200/80 hover:border-emerald-300',
    },
    {
      id: 'missing_info',
      label: 'Missing Info Paths',
      value: missingInfoCount,
      subtext: 'Flagged in file.missing[]',
      icon: <AlertTriangle className="h-4 w-4 text-rose-600" />,
      accent: 'border-rose-200/80 hover:border-rose-300',
    },
    {
      id: 'conflict_or_absent',
      label: 'Absent / Conflict',
      value: conflictOrAbsentCount,
      subtext: 'Negative polarity or mixed facts',
      icon: <ShieldAlert className="h-4 w-4 text-amber-600" />,
      accent: 'border-amber-200/80 hover:border-amber-300',
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const isActive = activeFilter === card.id;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectFilter(isActive && card.id !== 'all' ? 'all' : card.id)}
            className={`flex flex-col justify-between rounded-xl border bg-white p-4 text-left shadow-xs transition ${
              isActive
                ? 'border-indigo-500 ring-2 ring-indigo-100'
                : card.accent
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{card.label}</span>
              <span className="rounded-lg bg-slate-50 p-1.5">{card.icon}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">{card.value}</span>
              {isActive && card.id !== 'all' && (
                <span className="text-[11px] font-semibold text-indigo-600">Filtered</span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">{card.subtext}</p>
          </button>
        );
      })}
    </section>
  );
};
