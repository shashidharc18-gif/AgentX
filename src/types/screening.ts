export type ApiMode = 'demo' | 'live';

// Exact TalentLens AI | HTTP v1 Wire Types
export type Priority = 'required' | 'preferred';

export type Skill = {
  skill: string;
  priority: Priority;
};

export type Draft = {
  requirements: Skill[];
  manual_review: string[];
};

export type Review = {
  jd: string;
  requirements: Skill[];
  confirmed: true;
};

export type Evidence = {
  page: number;
  quote: string;
};

export type Fact = {
  skill: string;
  polarity: 'positive' | 'negative';
  evidence: Evidence;
};

export type Role = {
  title: string;
  start: string | null;
  end: string | null;
  evidence: Evidence;
};

export type Issue =
  | 'unreadable'
  | 'unsupported'
  | 'model_unavailable'
  | 'invalid_output';

export type ReadyFileResult = {
  candidate_id: string;
  file_index: number;
  status: 'ready';
  facts: Fact[];
  roles: Role[];
  missing: string[];
};

export type FailedFileResult = {
  candidate_id: string;
  file_index: number;
  status: 'failed';
  error: Issue;
};

export type FileResult = ReadyFileResult | FailedFileResult;

export type Batch = {
  batch_id: string;
  files: FileResult[];
};

export type MatchState = 'met' | 'absent' | 'unknown' | 'conflict';

export type Match = Skill & {
  state: MatchState;
  evidence: Evidence[];
};

export type Row = {
  candidate_id: string;
  rank: number;
  score: number;
  matches: Match[];
};

export type Failure = {
  candidate_id: string;
  error: Issue;
};

export type Run = {
  run_id: string;
  batch_id: string;
  review: Review;
  ranked: Row[];
  failed: Failure[];
};

export type Report = {
  run_id: string;
  batch_id: string;
  review: Review;
  file: FileResult;
  result: Row | Failure;
};

export type ApiError = {
  error: {
    code: string;
    message: string;
    field: string | null;
  };
};

// UI Helper Types (strictly kept in UI state, never leaked onto wire payloads)
export interface QueuedResumeFile {
  id: string;
  name: string;
  sizeBytes: number;
  source: 'demo' | 'upload';
  file?: File;
}

export interface RunViewItem {
  row: Row;
  file: FileResult | null;
  displayName: string;
  filename: string;
  previousRank: number | null;
  previousScore: number | null;
  metCount: number;
  absentCount: number;
  unknownCount: number;
  conflictCount: number;
  missingPaths: string[];
  hasMissingInfo: boolean;
  hasNegativeOrConflict: boolean;
}

export type LeaderboardFilter =
  | 'all'
  | 'met_all_required'
  | 'missing_info'
  | 'conflict_or_absent'
  | 'rank_changed';

export type SortField = 'rank' | 'score' | 'met_count' | 'missing_count';
