import React, { useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Database,
  Download,
  FileSpreadsheet,
  FlaskConical,
  Globe,
  Layers,
  Server,
  Sparkles,
} from 'lucide-react';
import type { ApiMode } from '../types/screening';

interface HeaderBarProps {
  apiMode: ApiMode;
  onApiModeChange: (mode: ApiMode) => void;
  apiBaseUrl: string;
  onApiBaseUrlChange: (url: string) => void;
  hasActiveRun: boolean;
  activeRunId: string | null;
  onLoadDemo15: () => void;
  onLoadAcceptanceFixture: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onOpenApiContract: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  apiMode,
  onApiModeChange,
  apiBaseUrl,
  onApiBaseUrlChange,
  hasActiveRun,
  activeRunId,
  onLoadDemo15,
  onLoadAcceptanceFixture,
  onExportJson,
  onExportCsv,
  onOpenApiContract,
}) => {
  const [showApiConfig, setShowApiConfig] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                TalentLens AI
              </h1>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                HTTP v1
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Requirements Draft · Batch Extraction · Immutable Runs · Evidence Reports
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Execution Mode Switcher */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => onApiModeChange('demo')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                apiMode === 'demo'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Database className="h-3.5 w-3.5 text-indigo-600" />
              Demo Sandbox
            </button>
            <button
              type="button"
              onClick={() => {
                onApiModeChange('live');
                setShowApiConfig(true);
              }}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                apiMode === 'live'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="h-3.5 w-3.5 text-emerald-600" />
              Live API
            </button>
          </div>

          {apiMode === 'live' && (
            <button
              type="button"
              onClick={() => setShowApiConfig((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
            >
              <Server className="h-3.5 w-3.5" />
              <span className="max-w-[175px] truncate font-mono">{apiBaseUrl}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenApiContract}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Code2 className="h-3.5 w-3.5 text-slate-500" />
            HTTP v1 Spec
          </button>

          <button
            type="button"
            onClick={onLoadAcceptanceFixture}
            title="Load c01 Python TXT + c02 unreadable PDF acceptance fixture"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Acceptance Fixture
          </button>

          <button
            type="button"
            onClick={onLoadDemo15}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load 15 Demo
          </button>

          {hasActiveRun && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Run JSON ({activeRunId})
              </button>
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                CSV
              </button>
            </div>
          )}
        </div>
      </div>

      {showApiConfig && apiMode === 'live' && (
        <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-2 min-w-[280px]">
              <label
                htmlFor="backend-url-input"
                className="text-xs font-semibold text-slate-700 whitespace-nowrap"
              >
                HTTP v1 Base URL:
              </label>
              <input
                id="backend-url-input"
                type="url"
                value={apiBaseUrl}
                onChange={(e) => onApiBaseUrlChange(e.target.value)}
                placeholder="http://localhost:8001/api/v1"
                className="w-full max-w-md rounded-md border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Exact keys enforced · No auth
              </span>
              <button
                type="button"
                onClick={() => setShowApiConfig(false)}
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
