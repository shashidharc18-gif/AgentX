import type {
  ApiError,
  Batch,
  Draft,
  Report,
  Review,
  Run,
  Skill,
} from '../types/screening';

export const DEFAULT_API_BASE_URL = window.location.origin + '/api/v1';
export const MAX_FILES_PER_BATCH = 20;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MiB
export const MAX_JD_CHARS = 12000;
export const MAX_SKILLS = 50;
export const MAX_SKILL_CHARS = 80;

export class TalentLensApiError extends Error {
  code: string;
  field: string | null;
  status: number;

  constructor(status: number, code: string, message: string, field: string | null = null) {
    super(message);
    this.name = 'TalentLensApiError';
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

function trimBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

async function parseResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      if (!res.ok) {
        throw new TalentLensApiError(res.status, 'internal_error', text || res.statusText);
      }
      throw new TalentLensApiError(res.status, 'invalid_output', 'Response was not valid JSON.');
    }
  }

  if (!res.ok) {
    const errPayload = json as Partial<ApiError> | null;
    if (errPayload?.error && typeof errPayload.error === 'object') {
      throw new TalentLensApiError(
        res.status,
        String(errPayload.error.code ?? 'internal_error'),
        String(errPayload.error.message ?? res.statusText),
        errPayload.error.field ?? null
      );
    }
    throw new TalentLensApiError(
      res.status,
      'internal_error',
      res.statusText || `HTTP ${res.status}`,
      null
    );
  }

  return json as T;
}

export function validateJdForDraft(jd: string): string | null {
  const trimmed = jd.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_JD_CHARS) {
    return `Job description must be 1–${MAX_JD_CHARS.toLocaleString()} trimmed characters.`;
  }
  return null;
}

export function validateFilesForBatch(files: File[]): string | null {
  if (files.length < 1 || files.length > MAX_FILES_PER_BATCH) {
    return `Batch requires 1–${MAX_FILES_PER_BATCH} files (received ${files.length}).`;
  }
  for (const file of files) {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return `File "${file.name}" exceeds the 5 MiB limit.`;
    }
    if (!/\.(pdf|txt)$/i.test(file.name)) {
      return `File "${file.name}" is unsupported. Only PDF (selectable text) or UTF-8 TXT are accepted.`;
    }
  }
  return null;
}

export function validateReviewPayload(
  jd: string,
  requirements: Skill[],
  confirmed: boolean
): string | null {
  const jdErr = validateJdForDraft(jd);
  if (jdErr) return jdErr;

  if (!confirmed) {
    return 'Human confirmation is required before running or reranking an evaluation.';
  }

  if (requirements.length < 1 || requirements.length > MAX_SKILLS) {
    return `Review requires 1–${MAX_SKILLS} canonical skills (currently ${requirements.length}).`;
  }

  const seen = new Set<string>();
  for (let i = 0; i < requirements.length; i += 1) {
    const trimmedSkill = requirements[i].skill.trim();
    if (trimmedSkill.length < 1 || trimmedSkill.length > MAX_SKILL_CHARS) {
      return `Skill #${i + 1} must be 1–${MAX_SKILL_CHARS} characters.`;
    }
    const key = trimmedSkill.toLowerCase();
    if (seen.has(key)) {
      return `Duplicate skill "${trimmedSkill}" across requirements/priorities is not allowed.`;
    }
    seen.add(key);
  }

  return null;
}

// Strict wire serializer: only exact required keys are emitted
export function buildCleanReview(jd: string, requirements: Skill[]): Review {
  return {
    jd: jd.trim(),
    requirements: requirements.map((item) => ({
      skill: item.skill.trim(),
      priority: item.priority,
    })),
    confirmed: true,
  };
}

// 1. POST /requirements
export async function postRequirementsDraft(
  baseUrl: string,
  jd: string
): Promise<Draft> {
  const err = validateJdForDraft(jd);
  if (err) {
    throw new TalentLensApiError(422, 'invalid_input', err, 'jd');
  }

  const res = await fetch(`${trimBaseUrl(baseUrl)}/requirements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jd: jd.trim() }),
  });
  return parseResponse<Draft>(res);
}

// 2. POST /batches
export async function postBatchFiles(
  baseUrl: string,
  files: File[]
): Promise<Batch> {
  const err = validateFilesForBatch(files);
  if (err) {
    throw new TalentLensApiError(422, 'invalid_input', err, 'files');
  }

  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }

  const res = await fetch(`${trimBaseUrl(baseUrl)}/batches`, {
    method: 'POST',
    body: formData,
  });
  return parseResponse<Batch>(res);
}

// 3. POST /batches/{batch_id}/runs
export async function postBatchRun(
  baseUrl: string,
  batchId: string,
  review: Review
): Promise<Run> {
  const cleanReview = buildCleanReview(review.jd, review.requirements);
  const res = await fetch(
    `${trimBaseUrl(baseUrl)}/batches/${encodeURIComponent(batchId)}/runs`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cleanReview),
    }
  );
  return parseResponse<Run>(res);
}

// 4. GET /batches/{batch_id}
export async function getBatchById(
  baseUrl: string,
  batchId: string
): Promise<Batch> {
  const res = await fetch(
    `${trimBaseUrl(baseUrl)}/batches/${encodeURIComponent(batchId)}`
  );
  return parseResponse<Batch>(res);
}

// 5. GET /runs/{run_id}
export async function getRunById(baseUrl: string, runId: string): Promise<Run> {
  const res = await fetch(
    `${trimBaseUrl(baseUrl)}/runs/${encodeURIComponent(runId)}`
  );
  return parseResponse<Run>(res);
}

// 6. GET /runs/{run_id}/reports/{candidate_id}
export async function getRunCandidateReport(
  baseUrl: string,
  runId: string,
  candidateId: string
): Promise<Report> {
  const res = await fetch(
    `${trimBaseUrl(baseUrl)}/runs/${encodeURIComponent(runId)}/reports/${encodeURIComponent(candidateId)}`
  );
  return parseResponse<Report>(res);
}
