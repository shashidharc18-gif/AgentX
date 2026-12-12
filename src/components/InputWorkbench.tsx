import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FileText,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  MAX_FILES_PER_BATCH,
  MAX_FILE_SIZE_BYTES,
  MAX_JD_CHARS,
  MAX_SKILLS,
} from '../engine/apiClient';
import type {
  ApiMode,
  Batch,
  Priority,
  QueuedResumeFile,
  Skill,
} from '../types/screening';

interface InputWorkbenchProps {
  apiMode: ApiMode;
  jd: string;
  onJdChange: (nextJd: string) => void;
  requirements: Skill[];
  onRequirementsChange: (next: Skill[]) => void;
  manualReview: string[];
  confirmed: boolean;
  onConfirmedChange: (next: boolean) => void;
  onDraftRequirements: () => void;
  isDrafting: boolean;
  queuedFiles: QueuedResumeFile[];
  onFilesAdded: (files: File[]) => void;
  onRemoveFile: (id: string) => void;
  onClearFiles: () => void;
  activeBatch: Batch | null;
  onUploadBatch: () => void;
  isUploadingBatch: boolean;
  onCreateRun: () => void;
  isCreatingRun: boolean;
  hasActiveRun: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const InputWorkbench: React.FC<InputWorkbenchProps> = ({
  apiMode,
  jd,
  onJdChange,
  requirements,
  onRequirementsChange,
  manualReview,
  confirmed,
  onConfirmedChange,
  onDraftRequirements,
  isDrafting,
  queuedFiles,
  onFilesAdded,
  onRemoveFile,
  onClearFiles,
  activeBatch,
  onUploadBatch,
  isUploadingBatch,
  onCreateRun,
  isCreatingRun,
  hasActiveRun,
  isCollapsed,
  onToggleCollapse,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [skillNameInput, setSkillNameInput] = useState('');
  const [skillPriorityInput, setSkillPriorityInput] = useState<Priority>('required');
  const [skillError, setSkillError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const trimmedJdLen = jd.trim().length;
  const readyCount = activeBatch
    ? activeBatch.files.filter((f) => f.status === 'ready').length
    : 0;
  const failedCount = activeBatch
    ? activeBatch.files.filter((f) => f.status === 'failed').length
    : 0;

  const handleAddSkill = () => {
    const trimmed = skillNameInput.trim();
    if (!trimmed) return;
    if (trimmed.length > 80) {
      setSkillError('Skill name must be 1–80 characters.');
      return;
    }
    if (requirements.length >= MAX_SKILLS) {
      setSkillError(`Maximum ${MAX_SKILLS} skills allowed per Review.`);
      return;
    }
    const exists = requirements.some(
      (s) => s.skill.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setSkillError(`"${trimmed}" is already listed (aliases/duplicates across priorities are rejected).`);
      return;
    }

    setSkillError(null);
    onRequirementsChange([...requirements, { skill: trimmed, priority: skillPriorityInput }]);
    setSkillNameInput('');
  };

  const handleTogglePriority = (skillName: string) => {
    onRequirementsChange(
      requirements.map((item) =>
        item.skill === skillName
          ? {
              ...item,
              priority: item.priority === 'required' ? 'preferred' : 'required',
            }
          : item
      )
    );
  };

  const handleRemoveSkill = (skillName: string) => {
    onRequirementsChange(requirements.filter((item) => item.skill !== skillName));
  };

  const handleSwapAllPriorities = () => {
    onRequirementsChange(
      requirements.map((item) => ({
        ...item,
        priority: item.priority === 'required' ? 'preferred' : 'required',
      }))
    );
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) onFilesAdded(dropped);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  };

  const canCreateRun =
    confirmed &&
    trimmedJdLen >= 1 &&
    trimmedJdLen <= MAX_JD_CHARS &&
    requirements.length >= 1 &&
    requirements.length <= MAX_SKILLS &&
    readyCount > 0 &&
    !isCreatingRun;

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 font-mono text-xs font-bold text-white">
            v1
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              JD Review, Batch Intake &amp; Immutable Run Launcher
            </h2>
            <p className="text-xs text-slate-500">
              {requirements.length} skill(s) ·{' '}
              {activeBatch ? (
                <span>
                  Batch <code className="font-mono text-slate-700">{activeBatch.batch_id}</code> ({readyCount} ready, {failedCount} failed)
                </span>
              ) : (
                `${queuedFiles.length} file(s) staged`
              )}
              {' · '}
              {confirmed ? (
                <span className="font-semibold text-emerald-700">Confirmed</span>
              ) : (
                <span className="font-semibold text-amber-700">Needs confirmation</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeBatch && readyCount > 0 && (
            <button
              type="button"
              disabled={!canCreateRun}
              onClick={onCreateRun}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {hasActiveRun ? (
                <>
                  <RefreshCw className={`h-3.5 w-3.5 ${isCreatingRun ? 'animate-spin' : ''}`} />
                  {isCreatingRun ? 'Creating Run...' : 'Rerank (POST /runs)'}
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {isCreatingRun ? 'Creating Run...' : 'Create Run (POST /runs)'}
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            {isCollapsed ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Expand Workbench
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Collapse
              </>
            )}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 lg:grid-cols-12">
          {/* Left: Step 1 (POST /requirements) + Review Editor */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700">
                  STEP 1
                </span>
                <span className="text-xs font-semibold text-slate-800">
                  Job Description &amp; Reviewed Requirements
                </span>
              </div>
              <button
                type="button"
                disabled={isDrafting || trimmedJdLen === 0}
                onClick={onDraftRequirements}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
              >
                <Sparkles className={`h-3.5 w-3.5 ${isDrafting ? 'animate-pulse' : ''}`} />
                {isDrafting ? 'Drafting...' : 'Draft from JD (POST /requirements)'}
              </button>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">
                  Job Description (<code className="font-mono">jd</code>)
                </label>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    trimmedJdLen === 0 || trimmedJdLen > MAX_JD_CHARS
                      ? 'font-semibold text-rose-600'
                      : 'text-slate-400'
                  }`}
                >
                  {trimmedJdLen.toLocaleString()} / {MAX_JD_CHARS.toLocaleString()} chars
                </span>
              </div>
              <textarea
                rows={3}
                value={jd}
                onChange={(e) => onJdChange(e.target.value)}
                placeholder="Paste job description (1–12,000 trimmed chars)..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Editing <code className="font-mono">jd</code> resets human confirmation (renewed confirmation required before creating a run).
              </p>
            </div>

            {/* manual_review warning */}
            {manualReview.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  Unscored Clauses for Manual Review (<code className="font-mono">manual_review</code>)
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-amber-900/90">
                  {manualReview.map((clause, i) => (
                    <li key={i}>{clause}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Requirements Review Table / List */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Reviewed Skill Requirements ({requirements.length} / {MAX_SKILLS})
                </span>
                {requirements.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSwapAllPriorities}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <ArrowLeftRight className="h-3 w-3 text-indigo-600" />
                    Swap Priorities
                  </button>
                )}
              </div>

              {requirements.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-500">
                  No skills yet. Click &quot;Draft from JD&quot; or add skills manually below (1–50 distinct skills).
                </p>
              ) : (
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {requirements.map((item) => (
                    <div
                      key={item.skill}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs ring-1 ring-inset ${
                        item.priority === 'required'
                          ? 'bg-indigo-50 text-indigo-900 ring-indigo-200'
                          : 'bg-white text-slate-700 ring-slate-200'
                      }`}
                    >
                      <span className="font-semibold">{item.skill}</span>
                      <button
                        type="button"
                        onClick={() => handleTogglePriority(item.skill)}
                        title="Click to toggle required / preferred"
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase transition ${
                          item.priority === 'required'
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {item.priority}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.skill}`}
                        onClick={() => handleRemoveSkill(item.skill)}
                        className="rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={skillNameInput}
                  onChange={(e) => {
                    setSkillNameInput(e.target.value);
                    if (skillError) setSkillError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add canonical skill (1–80 chars)..."
                  className="flex-1 min-w-[160px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <select
                  aria-label="Skill priority"
                  value={skillPriorityInput}
                  onChange={(e) => setSkillPriorityInput(e.target.value as Priority)}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="required">required</option>
                  <option value="preferred">preferred</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Skill
                </button>
              </div>
              {skillError && (
                <p className="mt-1.5 text-[11px] font-medium text-rose-600">{skillError}</p>
              )}
            </div>

            {/* Human Confirmation Gate (confirmed: true) */}
            <button
              type="button"
              onClick={() => onConfirmedChange(!confirmed)}
              className={`flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                confirmed
                  ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                  : 'border-amber-300 bg-amber-50/70 text-amber-950 hover:bg-amber-50'
              }`}
            >
              {confirmed ? (
                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Square className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              )}
              <div>
                <p className="font-semibold">
                  Human Confirmation (<code className="font-mono">confirmed: {confirmed ? 'true' : 'false'}</code>)
                </p>
                <p className="mt-0.5 text-[11px] opacity-85">
                  I have reviewed the job description and skill priorities above and confirm sending this exact Review payload to create a new immutable evaluation run.
                </p>
              </div>
            </button>
          </div>

          {/* Right: Step 2 (POST /batches) + Step 3 (POST /batches/{batch_id}/runs) */}
          <div className="flex flex-col justify-between space-y-3 lg:col-span-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700">
                    STEP 2
                  </span>
                  <span className="text-xs font-semibold text-slate-800">
                    Resume Batch ({queuedFiles.length} / {MAX_FILES_PER_BATCH})
                  </span>
                </div>
                {queuedFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearFiles}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-4 text-center transition ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/70'
                    : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const selected = Array.from(e.target.files ?? []);
                    if (selected.length > 0) onFilesAdded(selected);
                    e.target.value = '';
                  }}
                />
                <UploadCloud className="mb-1.5 h-6 w-6 text-indigo-600" />
                <p className="text-xs font-semibold text-slate-800">
                  Drop 1–20 PDF or UTF-8 TXT files (max 5 MiB each)
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Sent in exact order as <code className="font-mono">files</code> parts (`file_index` 0..N-1)
                </p>
              </div>

              {/* Staged File List + Batch Status */}
              <div className="max-h-52 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 divide-y divide-slate-100">
                {queuedFiles.length === 0 ? (
                  <div className="px-4 py-7 text-center text-xs text-slate-500">
                    No files staged. Drop PDF/TXT files or load a demo batch from the header.
                  </div>
                ) : (
                  queuedFiles.map((file, idx) => {
                    const batchEntry = activeBatch?.files.find((f) => f.file_index === idx);
                    const tooLarge = file.sizeBytes > MAX_FILE_SIZE_BYTES;

                    return (
                      <div
                        key={file.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                            #{idx}
                          </span>
                          <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate font-medium text-slate-800">{file.name}</span>
                          <span
                            className={`shrink-0 text-[10px] tabular-nums ${
                              tooLarge ? 'font-bold text-rose-600' : 'text-slate-400'
                            }`}
                          >
                            {formatBytes(file.sizeBytes)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {batchEntry ? (
                            batchEntry.status === 'ready' ? (
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                                {batchEntry.candidate_id} · ready
                              </span>
                            ) : (
                              <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-700">
                                {batchEntry.candidate_id} · {batchEntry.error}
                              </span>
                            )
                          ) : (
                            <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              staged
                            </span>
                          )}
                          <button
                            type="button"
                            aria-label={`Remove ${file.name}`}
                            onClick={() => onRemoveFile(file.id)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Step 2 & Step 3 CTAs */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={isUploadingBatch || queuedFiles.length === 0}
                onClick={onUploadBatch}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <UploadCloud className="h-4 w-4 text-indigo-600" />
                {isUploadingBatch
                  ? 'Extracting Batch (POST /batches)...'
                  : activeBatch && apiMode === 'live'
                    ? `Re-upload Batch (${queuedFiles.length} files)`
                    : `Extract Batch (POST /batches)`}
              </button>

              <button
                type="button"
                disabled={!canCreateRun}
                onClick={onCreateRun}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <ShieldCheck className="h-4 w-4" />
                {isCreatingRun
                  ? 'Evaluating Run...'
                  : hasActiveRun
                    ? 'Confirm & Rerank (POST /batches/{id}/runs)'
                    : 'Confirm & Create Run (POST /batches/{id}/runs)'}
              </button>

              {activeBatch && readyCount === 0 && (
                <p className="text-center text-[11px] font-medium text-rose-600">
                  Batch {activeBatch.batch_id} has 0 ready files (409 no_ready_files if run).
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
