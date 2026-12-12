import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { ApiContractModal } from './components/ApiContractModal';
import { CandidateDrawer } from './components/CandidateDrawer';
import { CandidateLeaderboard } from './components/CandidateLeaderboard';
import { HeaderBar } from './components/HeaderBar';
import { InputWorkbench } from './components/InputWorkbench';
import { KpiStrip } from './components/KpiStrip';
import { PipelineTracker } from './components/PipelineTracker';
import {
  ACCEPTANCE_FIXTURE_PRESET,
  FULL_DEMO_PRESET,
  presetToQueue,
  type DemoPreset,
} from './data/mockDataset';
import {
  buildCleanReview,
  DEFAULT_API_BASE_URL,
  getBatchById,
  getRunById,
  getRunCandidateReport,
  postBatchFiles,
  postBatchRun,
  postRequirementsDraft,
  TalentLensApiError,
  validateFilesForBatch,
  validateReviewPayload,
} from './engine/apiClient';
import {
  buildLocalReport,
  parseTxtFileToReadyResult,
  simulateCreateRun,
  simulateDraftRequirements,
} from './engine/scoringEngine';
import type {
  ApiMode,
  Batch,
  FileResult,
  LeaderboardFilter,
  QueuedResumeFile,
  Report,
  Run,
  RunViewItem,
  Skill,
  SortField,
} from './types/screening';
import {
  exportReportAsJson,
  exportRunAsCsv,
  exportRunAsJson,
} from './utils/exporters';

function initializePresetState(preset: DemoPreset) {
  const review = buildCleanReview(preset.jd, preset.requirements);
  const initialRun = simulateCreateRun('r1', preset.batch, review);
  const metaMap = new Map<string, { displayName: string; filename: string }>();
  preset.filesMeta.forEach((m) =>
    metaMap.set(m.candidate_id, { displayName: m.displayName, filename: m.filename })
  );
  return { initialRun, metaMap };
}

export function App() {


  const [apiMode, setApiMode] = useState<ApiMode>('live');
  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_API_BASE_URL);

  // Step 1: JD + Reviewed Skills + Human Confirmation
  const [jd, setJd] = useState(FULL_DEMO_PRESET.jd);
  const [requirements, setRequirements] = useState<Skill[]>(FULL_DEMO_PRESET.requirements);
  const [manualReview, setManualReview] = useState<string[]>(FULL_DEMO_PRESET.manualReview);
  const [confirmed, setConfirmed] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);

  // Step 2: Files & Batch
  const [queuedFiles, setQueuedFiles] = useState<QueuedResumeFile[]>(() =>
    []
  );
  const [activeBatch, setActiveBatch] = useState<Batch | null>(null);
  const [isUploadingBatch, setIsUploadingBatch] = useState(false);

  // Step 3: Immutable Runs
  const [runs, setRuns] = useState<Run[]>([]);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [previousRunMap, setPreviousRunMap] = useState<Map<string, { rank: number; score: number }>>(
    () => new Map()
  );
  const [isCreatingRun, setIsCreatingRun] = useState(false);
  const [isLoadingRun, setIsLoadingRun] = useState(false);

  const [candidateMetaMap, setCandidateMetaMap] = useState<
    Map<string, { displayName: string; filename: string }>
  >(new Map());

  // Leaderboard & Report Drawer
  const [isSetupCollapsed, setIsSetupCollapsed] = useState(false);
  const [filter, setFilter] = useState<LeaderboardFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('rank');

  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<Report | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(
    'Live API active. Review skills and upload synthetic PDF or TXT resumes.'
  );
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);

  const activeRun = useMemo(
    () => runs.find((r) => r.run_id === activeRunId) ?? null,
    [runs, activeRunId]
  );

  const formatError = (err: unknown): string => {
    if (err instanceof TalentLensApiError) {
      return `[${err.status} ${err.code}]${err.field ? ` (${err.field})` : ''} ${err.message}`;
    }
    return err instanceof Error ? err.message : 'Unexpected request failure.';
  };

  // Rule: "A changed JD requires renewed human confirmation."
  const handleJdChange = (nextJd: string) => {
    setJd(nextJd);
    if (nextJd.trim() !== jd.trim()) {
      setConfirmed(false);
    }
  };

  const handleRequirementsChange = (nextReqs: Skill[]) => {
    setConfirmed(false);
    setRequirements(nextReqs);
  };

  // Load Demo Preset (15-Candidate Batch or Shared Acceptance Fixture)
  const loadPreset = (preset: DemoPreset) => {
    const { initialRun, metaMap } = initializePresetState(preset);
    setApiMode('demo');
    setJd(preset.jd);
    setRequirements(preset.requirements);
    setManualReview(preset.manualReview);
    setConfirmed(true);
    setQueuedFiles(presetToQueue(preset));
    setActiveBatch(preset.batch);
    setRuns([initialRun]);
    setActiveRunId(initialRun.run_id);
    setPreviousRunMap(new Map());
    setCandidateMetaMap(metaMap);
    setSelectedCandidateId(null);
    setActiveReport(null);
    setFilter('all');
    setErrorBanner(null);
    setNoticeBanner(
      preset.id === 'acceptance-fixture'
        ? 'Loaded Shared Acceptance Fixture: c01 (Python TXT, score 66.67) + c02 (unreadable PDF). Click "Swap Priorities" then "Rerank" to verify new run r2 = 33.33 while r1 remains 66.67.'
        : 'Loaded 15-resume benchmark batch into HTTP v1 sandbox.'
    );
  };

  // 1. POST /requirements
  const handleDraftRequirements = async () => {
    setIsDrafting(true);
    setErrorBanner(null);
    try {
      if (apiMode === 'live') {
        const draft = await postRequirementsDraft(apiBaseUrl, jd);
        setRequirements(draft.requirements);
        setManualReview(draft.manual_review);
        setConfirmed(false);
        setNoticeBanner(
          `Drafted ${draft.requirements.length} skill(s) via POST /requirements. Please review and confirm.`
        );
      } else {
        const draft = simulateDraftRequirements(jd);
        setRequirements(draft.requirements);
        setManualReview(draft.manual_review);
        setConfirmed(false);
        setNoticeBanner(
          `Simulated POST /requirements: extracted ${draft.requirements.length} skill(s). Please review and confirm.`
        );
      }
    } catch (err) {
      // Spec: "On draft failure allow manual Review."
      setErrorBanner(`${formatError(err)} — You can still add requirements manually below.`);
    } finally {
      setIsDrafting(false);
    }
  };

  // File Queue Handlers
  const handleFilesAdded = (files: File[]) => {
    const combined = [
      ...queuedFiles,
      ...files.map((file, idx) => ({
        id: `upload-${Date.now()}-${idx}`,
        name: file.name,
        sizeBytes: file.size,
        source: 'upload' as const,
        file,
      })),
    ];
    setQueuedFiles(combined.slice(0, 20));
    setActiveBatch(null);
    setErrorBanner(null);
  };

  const handleRemoveFile = (id: string) => {
    setQueuedFiles((prev) => prev.filter((f) => f.id !== id));
    setActiveBatch(null);
  };

  const handleClearFiles = () => {
    setQueuedFiles([]);
    setActiveBatch(null);
    setRuns([]);
    setActiveRunId(null);
    setSelectedCandidateId(null);
    setActiveReport(null);
  };

  // 2. POST /batches
  const handleUploadBatch = async () => {
    setIsUploadingBatch(true);
    setErrorBanner(null);
    try {
      if (apiMode === 'live') {
        const realFiles = queuedFiles
          .map((q) => q.file)
          .filter((f): f is File => Boolean(f));

        const validationErr = validateFilesForBatch(realFiles);
        if (validationErr) {
          throw new TalentLensApiError(422, 'invalid_input', validationErr, 'files');
        }

        const batch = await postBatchFiles(apiBaseUrl, realFiles);
        const newMeta = new Map<string, { displayName: string; filename: string }>();
        batch.files.forEach((f) => {
          const matchedFile = realFiles[f.file_index];
          const fname = matchedFile?.name ?? `file_${f.file_index}`;
          newMeta.set(f.candidate_id, {
            displayName: fname.replace(/\.[^.]+$/, ''),
            filename: fname,
          });
        });

        setActiveBatch(batch);
        setCandidateMetaMap(newMeta);
        setNoticeBanner(
          `Uploaded batch ${batch.batch_id} via POST /batches (${batch.files.filter((f) => f.status === 'ready').length} ready, ${batch.files.filter((f) => f.status === 'failed').length} failed).`
        );
      } else {
        // Demo Sandbox local batch creation for uploaded TXT/PDF files or demo items
        const fileResults: FileResult[] = [];
        const newMeta = new Map<string, { displayName: string; filename: string }>();

        for (let i = 0; i < queuedFiles.length; i += 1) {
          const item = queuedFiles[i];
          const cid = item.source === 'demo' ? item.id : `c${String(i + 1).padStart(2, '0')}`;
          newMeta.set(cid, {
            displayName: item.name.replace(/\.[^.]+$/, ''),
            filename: item.name,
          });

          if (item.source === 'demo') {
            const existingDemo =
              FULL_DEMO_PRESET.batch.files.find((f) => f.candidate_id === item.id) ??
              ACCEPTANCE_FIXTURE_PRESET.batch.files.find((f) => f.candidate_id === item.id);
            if (existingDemo) {
              fileResults.push({ ...existingDemo, file_index: i });
              continue;
            }
          }

          if (item.file && /\.txt$/i.test(item.file.name)) {
            const txt = await item.file.text();
            fileResults.push(parseTxtFileToReadyResult(cid, i, txt));
          } else {
            fileResults.push({
              candidate_id: cid,
              file_index: i,
              status: 'failed',
              error: item.file && /\.pdf$/i.test(item.file.name) ? 'unreadable' : 'unsupported',
            });
          }
        }

        const localBatch: Batch = {
          batch_id: `b-local-${Date.now().toString().slice(-4)}`,
          files: fileResults,
        };
        setActiveBatch(localBatch);
        setCandidateMetaMap(newMeta);
        setNoticeBanner(
          `Prepared local batch ${localBatch.batch_id} (${fileResults.filter((f) => f.status === 'ready').length} ready, ${fileResults.filter((f) => f.status === 'failed').length} failed).`
        );
      }
    } catch (err) {
      setErrorBanner(formatError(err));
    } finally {
      setIsUploadingBatch(false);
    }
  };

  // 3. POST /batches/{batch_id}/runs
  const handleCreateRun = async () => {
    if (!activeBatch) return;

    const validationErr = validateReviewPayload(jd, requirements, confirmed);
    if (validationErr) {
      setErrorBanner(`[422 invalid_input] ${validationErr}`);
      return;
    }

    setIsCreatingRun(true);
    setErrorBanner(null);

    const prevSnapshot = new Map<string, { rank: number; score: number }>();
    if (activeRun) {
      activeRun.ranked.forEach((row) =>
        prevSnapshot.set(row.candidate_id, { rank: row.rank, score: row.score })
      );
    }

    try {
      const review = buildCleanReview(jd, requirements);
      let newRun: Run;

      if (apiMode === 'live') {
        newRun = await postBatchRun(apiBaseUrl, activeBatch.batch_id, review);
      } else {
        const readyCount = activeBatch.files.filter((f) => f.status === 'ready').length;
        if (readyCount === 0) {
          throw new TalentLensApiError(
            409,
            'no_ready_files',
            'Batch has no ready files to evaluate.',
            null
          );
        }
        const nextId = `r${runs.length + 1}`;
        newRun = simulateCreateRun(nextId, activeBatch, review);
      }

      setPreviousRunMap(prevSnapshot);
      setRuns((prev) => [...prev, newRun]);
      setActiveRunId(newRun.run_id);
      setSelectedCandidateId(null);
      setActiveReport(null);
      setNoticeBanner(
        `Created immutable run "${newRun.run_id}" on batch "${newRun.batch_id}" (${newRun.ranked.length} ranked, ${newRun.failed.length} failed).`
      );
    } catch (err) {
      setErrorBanner(formatError(err));
    } finally {
      setIsCreatingRun(false);
    }
  };

  // 4. GET /batches/{batch_id}
  const handleRefreshBatch = async (batchId: string) => {
    setErrorBanner(null);
    try {
      if (apiMode === 'live') {
        const refreshed = await getBatchById(apiBaseUrl, batchId);
        setActiveBatch(refreshed);
        setNoticeBanner(`Refreshed batch ${refreshed.batch_id} via GET /batches/${batchId}.`);
      } else {
        setNoticeBanner(`Batch ${batchId} is up to date in Demo Sandbox.`);
      }
    } catch (err) {
      setErrorBanner(formatError(err));
    }
  };

  // 5. GET /runs/{run_id}
  const handleSelectOrLookupRun = async (runId: string) => {
    setIsLoadingRun(true);
    setErrorBanner(null);
    try {
      if (apiMode === 'live') {
        const fetchedRun = await getRunById(apiBaseUrl, runId);
        setRuns((prev) =>
          prev.some((r) => r.run_id === fetchedRun.run_id)
            ? prev.map((r) => (r.run_id === fetchedRun.run_id ? fetchedRun : r))
            : [...prev, fetchedRun]
        );
        setActiveRunId(fetchedRun.run_id);
      } else {
        const localRun = runs.find((r) => r.run_id === runId);
        if (!localRun) {
          throw new TalentLensApiError(404, 'not_found', `Run "${runId}" not found.`, null);
        }
        setActiveRunId(localRun.run_id);
      }
      setSelectedCandidateId(null);
      setActiveReport(null);
    } catch (err) {
      setErrorBanner(formatError(err));
    } finally {
      setIsLoadingRun(false);
    }
  };

  // 6. GET /runs/{run_id}/reports/{candidate_id}
  const handleInspectReport = async (candidateId: string) => {
    if (!activeRun || !activeBatch) return;

    setSelectedCandidateId(candidateId);
    setIsLoadingReport(true);
    setReportError(null);

    try {
      if (apiMode === 'live') {
        const report = await getRunCandidateReport(apiBaseUrl, activeRun.run_id, candidateId);
        setActiveReport(report);
      } else {
        const report = buildLocalReport(activeRun, activeBatch, candidateId);
        if (!report) {
          throw new TalentLensApiError(
            404,
            'not_found',
            `Report for "${candidateId}" in run "${activeRun.run_id}" not found.`,
            null
          );
        }
        setActiveReport(report);
      }
    } catch (err) {
      setReportError(formatError(err));
      setActiveReport(null);
    } finally {
      setIsLoadingReport(false);
    }
  };

  const viewItems: RunViewItem[] = useMemo(() => {
    if (!activeRun) return [];
    const batchFileByCandidate = new Map<string, FileResult>();
    activeBatch?.files.forEach((f) => batchFileByCandidate.set(f.candidate_id, f));

    return activeRun.ranked.map((row) => {
      const file = batchFileByCandidate.get(row.candidate_id) ?? null;
      const meta = candidateMetaMap.get(row.candidate_id);
      const prev = previousRunMap.get(row.candidate_id);
      const missingPaths = file?.status === 'ready' ? file.missing : [];

      return {
        row,
        file,
        displayName: meta?.displayName ?? row.candidate_id,
        filename: meta?.filename ?? `file_${file?.file_index ?? '?'}`,
        previousRank: prev?.rank ?? null,
        previousScore: prev?.score ?? null,
        metCount: row.matches.filter((m) => m.state === 'met').length,
        absentCount: row.matches.filter((m) => m.state === 'absent').length,
        unknownCount: row.matches.filter((m) => m.state === 'unknown').length,
        conflictCount: row.matches.filter((m) => m.state === 'conflict').length,
        missingPaths,
        hasMissingInfo: missingPaths.length > 0,
        hasNegativeOrConflict: row.matches.some(
          (m) => m.state === 'absent' || m.state === 'conflict'
        ),
      };
    });
  }, [activeRun, activeBatch, candidateMetaMap, previousRunMap]);

  const selectedMeta = selectedCandidateId
    ? candidateMetaMap.get(selectedCandidateId)
    : undefined;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HeaderBar
        apiMode={apiMode}
        onApiModeChange={(mode) => {
          if (mode === apiMode) return;
          if (mode === 'demo') return loadPreset(FULL_DEMO_PRESET);
          setApiMode('live'); setActiveBatch(null); setRuns([]); setActiveRunId(null);
          setQueuedFiles([]); setActiveReport(null); setSelectedCandidateId(null);
          setConfirmed(false); setCandidateMetaMap(new Map()); setPreviousRunMap(new Map());
          setNoticeBanner('Live API active. Upload synthetic resumes.');
        }}
        apiBaseUrl={apiBaseUrl}
        onApiBaseUrlChange={setApiBaseUrl}
        hasActiveRun={Boolean(activeRun)}
        activeRunId={activeRun?.run_id ?? null}
        onLoadDemo15={() => loadPreset(FULL_DEMO_PRESET)}
        onLoadAcceptanceFixture={() => loadPreset(ACCEPTANCE_FIXTURE_PRESET)}
        onExportJson={() => activeRun && exportRunAsJson(activeRun)}
        onExportCsv={() => activeRun && exportRunAsCsv(activeRun, viewItems)}
        onOpenApiContract={() => setIsApiModalOpen(true)}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
        {errorBanner && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="flex-1 font-medium">{errorBanner}</div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="font-semibold text-rose-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {noticeBanner && !errorBanner && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-950">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>{noticeBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setNoticeBanner(null)}
              className="shrink-0 font-semibold text-indigo-700 hover:underline"
            >
              Hide
            </button>
          </div>
        )}

        <InputWorkbench
          apiMode={apiMode}
          jd={jd}
          onJdChange={handleJdChange}
          requirements={requirements}
          onRequirementsChange={handleRequirementsChange}
          manualReview={manualReview}
          confirmed={confirmed}
          onConfirmedChange={setConfirmed}
          onDraftRequirements={handleDraftRequirements}
          isDrafting={isDrafting}
          queuedFiles={queuedFiles}
          onFilesAdded={handleFilesAdded}
          onRemoveFile={handleRemoveFile}
          onClearFiles={handleClearFiles}
          activeBatch={activeBatch}
          onUploadBatch={handleUploadBatch}
          isUploadingBatch={isUploadingBatch}
          onCreateRun={handleCreateRun}
          isCreatingRun={isCreatingRun}
          hasActiveRun={Boolean(activeRun)}
          isCollapsed={isSetupCollapsed}
          onToggleCollapse={() => setIsSetupCollapsed((prev) => !prev)}
        />

        <PipelineTracker
          apiMode={apiMode}
          activeBatch={activeBatch}
          runs={runs}
          activeRunId={activeRunId}
          onSelectRun={handleSelectOrLookupRun}
          onRefreshBatch={handleRefreshBatch}
          onLookupRunById={handleSelectOrLookupRun}
          isLoadingRun={isLoadingRun}
        />

        <KpiStrip
          items={viewItems}
          failed={activeRun?.failed ?? []}
          activeFilter={filter}
          onSelectFilter={setFilter}
        />

        {activeRun && (
          <CandidateLeaderboard
            runId={activeRun.run_id}
            items={viewItems}
            failed={activeRun.failed}
            fileNameByCandidateId={candidateMetaMap}
            filter={filter}
            onFilterChange={setFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortField={sortField}
            onSortFieldChange={setSortField}
            selectedCandidateId={selectedCandidateId}
            onInspectReport={handleInspectReport}
          />
        )}
      </main>

      <CandidateDrawer
        report={activeReport}
        displayName={selectedMeta?.displayName ?? selectedCandidateId ?? ''}
        filename={selectedMeta?.filename ?? ''}
        isLoading={isLoadingReport}
        error={reportError}
        onClose={() => {
          setSelectedCandidateId(null);
          setActiveReport(null);
          setReportError(null);
        }}
        onExportReport={exportReportAsJson}
      />

      <ApiContractModal
        isOpen={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
      />
    </div>
  );
}

export default App;
