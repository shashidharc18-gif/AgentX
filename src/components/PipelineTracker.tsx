import React, { useState } from 'react';
import { FolderCheck, History, RefreshCw, Search } from 'lucide-react';
import type { ApiMode, Batch, Run } from '../types/screening';

interface PipelineTrackerProps {
  apiMode: ApiMode;
  activeBatch: Batch | null;
  runs: Run[];
  activeRunId: string | null;
  onSelectRun: (runId: string) => void;
  onRefreshBatch: (batchId: string) => void;
  onLookupRunById: (runId: string) => void;
  isLoadingRun: boolean;
}

export const PipelineTracker: React.FC<PipelineTrackerProps> = ({
  apiMode,
  activeBatch,
  runs,
  activeRunId,
  onSelectRun,
  onRefreshBatch,
  onLookupRunById,
  isLoadingRun,
}) => {
  const [lookupRunInput, setLookupRunInput] = useState('');

  if (!activeBatch && runs.length === 0) return null;

  const readyFiles = activeBatch
    ? activeBatch.files.filter((f) => f.status === 'ready').length
    : 0;
  const failedFiles = activeBatch
    ? activeBatch.files.filter((f) => f.status === 'failed').length
    : 0;

  return (
    <section className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs sm:px-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Batch Info */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
            <FolderCheck className="h-4 w-4 text-indigo-600" />
            <span>Batch:</span>
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-900">
              {activeBatch?.batch_id ?? '—'}
            </code>
          </div>
          {activeBatch && (
            <>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 tabular-nums">
                {readyFiles} ready
              </span>
              {failedFiles > 0 && (
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200 tabular-nums">
                  {failedFiles} failed
                </span>
              )}
              <button
                type="button"
                onClick={() => onRefreshBatch(activeBatch.batch_id)}
                title="GET /batches/{batch_id}"
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                <RefreshCw className="h-3 w-3" />
                GET Batch
              </button>
            </>
          )}
        </div>

        {/* Immutable Run History Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <History className="h-3.5 w-3.5 text-slate-500" />
            <span>Immutable Runs:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {runs.map((run) => {
              const isActive = run.run_id === activeRunId;
              return (
                <button
                  key={run.run_id}
                  type="button"
                  disabled={isLoadingRun}
                  onClick={() => onSelectRun(run.run_id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{run.run_id}</span>
                  <span
                    className={`text-[10px] font-sans ${
                      isActive ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    ({run.review.requirements.filter((r) => r.priority === 'required').length}req/
                    {run.review.requirements.filter((r) => r.priority === 'preferred').length}pref)
                  </span>
                </button>
              );
            })}
          </div>

          {apiMode === 'live' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (lookupRunInput.trim()) {
                  onLookupRunById(lookupRunInput.trim());
                  setLookupRunInput('');
                }
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                value={lookupRunInput}
                onChange={(e) => setLookupRunInput(e.target.value)}
                placeholder="GET /runs/{id}"
                className="w-28 rounded-md border border-slate-300 px-2 py-1 font-mono text-[11px] focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Fetch run by ID"
                className="rounded-md border border-slate-200 bg-slate-50 p-1 text-slate-600 hover:bg-slate-100"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
