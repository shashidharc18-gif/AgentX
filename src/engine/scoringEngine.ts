import type {
  Batch,
  Draft,
  Evidence,
  Fact,
  FileResult,
  Match,
  MatchState,
  Report,
  Review,
  Role,
  Row,
  Run,
  Skill,
} from '../types/screening';

const CANONICAL_SKILL_KEYWORDS: Array<{ skill: string; patterns: RegExp[]; defaultPriority?: 'required' | 'preferred' }> = [
  { skill: 'Python', patterns: [/\bpython\b/i] },
  { skill: 'SQL', patterns: [/\bsql\b/i, /\bpostgresql\b/i, /\bpostgres\b/i] },
  { skill: 'PostgreSQL', patterns: [/\bpostgresql\b/i, /\bpostgres\b/i] },
  { skill: 'TypeScript', patterns: [/\btypescript\b/i] },
  { skill: 'React', patterns: [/\breact(?:\.js)?\b/i] },
  { skill: 'Next.js', patterns: [/\bnext\.?js\b/i] },
  { skill: 'FastAPI', patterns: [/\bfastapi\b/i] },
  { skill: 'Docker', patterns: [/\bdocker\b/i] },
  { skill: 'Kubernetes', patterns: [/\bkubernetes\b/i, /\bk8s\b/i] },
  { skill: 'AWS', patterns: [/\baws\b/i, /\bamazon web services\b/i] },
  { skill: 'LLMs', patterns: [/\bllms?\b/i, /\blarge language models?\b/i, /\brag\b/i] },
  { skill: 'GraphQL', patterns: [/\bgraphql\b/i] },
  { skill: 'Tailwind', patterns: [/\btailwind\b/i] },
  { skill: 'Node.js', patterns: [/\bnode\.?js\b/i] },
  { skill: 'Redis', patterns: [/\bredis\b/i] },
];

// Simulates POST /requirements deterministically for Demo Sandbox mode
export function simulateDraftRequirements(jd: string): Draft {
  const sentences = jd
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const requirements: Skill[] = [];
  const seen = new Set<string>();
  const manualReview: string[] = [];

  for (const sentence of sentences) {
    const isPreferredClause = /\b(preferred|nice to have|bonus|optional|plus)\b/i.test(
      sentence
    );
    const priority: 'required' | 'preferred' = isPreferredClause ? 'preferred' : 'required';

    let matchedInSentence = false;
    for (const entry of CANONICAL_SKILL_KEYWORDS) {
      if (entry.patterns.some((re) => re.test(sentence))) {
        matchedInSentence = true;
        const key = entry.skill.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          requirements.push({ skill: entry.skill, priority });
        }
      }
    }

    if (!matchedInSentence || /\b(years?|experience|degree|b\.?tech|communication|leadership|relocat)/i.test(sentence)) {
      if (
        /\b(years?|experience|degree|must be|eligible|location|remote|on-site)\b/i.test(
          sentence
        )
      ) {
        manualReview.push(sentence);
      }
    }
  }

  return {
    requirements,
    manual_review: manualReview,
  };
}

// Compute canonical `missing` array strictly per HTTP v1 spec:
// "missing contains only facts, roles or roles[i].start / roles[i].end for empty arrays or null dates (zero-based i)."
export function computeSpecMissingPaths(facts: Fact[], roles: Role[]): string[] {
  const missing: string[] = [];
  if (facts.length === 0) missing.push('facts');
  if (roles.length === 0) {
    missing.push('roles');
  } else {
    roles.forEach((role, i) => {
      if (role.start === null || role.start.trim() === '') {
        missing.push(`roles[${i}].start`);
      }
      if (role.end === null || role.end.trim() === '') {
        missing.push(`roles[${i}].end`);
      }
    });
  }
  return missing;
}

// Shared acceptance fixture scoring model:
// required weight = 2, preferred weight = 1; met = full credit, absent/unknown/conflict = 0
// Example: Python (required, met) + SQL (preferred, unknown) -> 2 / 3 = 66.67
// Swapped: SQL (required, unknown) + Python (preferred, met) -> 1 / 3 = 33.33
function scoreRowMatches(matches: Match[]): number {
  let totalWeight = 0;
  let earnedWeight = 0;

  for (const m of matches) {
    const w = m.priority === 'required' ? 2 : 1;
    totalWeight += w;
    if (m.state === 'met') {
      earnedWeight += w;
    }
  }

  if (totalWeight === 0) return 0;
  return Number(((earnedWeight / totalWeight) * 100).toFixed(2));
}

function matchSkillAgainstFacts(req: Skill, facts: Fact[]): Match {
  const key = req.skill.trim().toLowerCase();
  const matchingFacts = facts.filter((f) => {
    const fk = f.skill.trim().toLowerCase();
    if (fk === key) return true;
    // Handle common canonical synonyms cleanly in Demo Sandbox
    if (
      (key === 'sql' && fk === 'postgresql') ||
      (key === 'postgresql' && fk === 'sql')
    ) {
      return false; // Keep strict SQL vs PostgreSQL matching exact per acceptance fixture!
    }
    return false;
  });

  if (matchingFacts.length === 0) {
    return {
      skill: req.skill,
      priority: req.priority,
      state: 'unknown',
      evidence: [],
    };
  }

  const positives = matchingFacts.filter((f) => f.polarity === 'positive');
  const negatives = matchingFacts.filter((f) => f.polarity === 'negative');

  let state: MatchState = 'unknown';
  if (positives.length > 0 && negatives.length > 0) {
    state = 'conflict';
  } else if (positives.length > 0) {
    state = 'met';
  } else if (negatives.length > 0) {
    state = 'absent';
  }

  const evidence: Evidence[] =
    state === 'unknown' ? [] : matchingFacts.map((f) => f.evidence);

  return {
    skill: req.skill,
    priority: req.priority,
    state,
    evidence,
  };
}

// Simulates POST /batches/{batch_id}/runs deterministically (no model calls, immutable Run)
export function simulateCreateRun(
  runId: string,
  batch: Batch,
  review: Review
): Run {
  const rankedDrafts: Array<{ candidate_id: string; score: number; matches: Match[]; metRequired: number }> = [];
  const failed: Run['failed'] = [];

  for (const fileResult of batch.files) {
    if (fileResult.status === 'failed') {
      failed.push({
        candidate_id: fileResult.candidate_id,
        error: fileResult.error,
      });
      continue;
    }

    const matches = review.requirements.map((req) =>
      matchSkillAgainstFacts(req, fileResult.facts)
    );
    const score = scoreRowMatches(matches);
    const metRequired = matches.filter(
      (m) => m.priority === 'required' && m.state === 'met'
    ).length;

    rankedDrafts.push({
      candidate_id: fileResult.candidate_id,
      score,
      matches,
      metRequired,
    });
  }

  rankedDrafts.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.metRequired !== a.metRequired) return b.metRequired - a.metRequired;
    return a.candidate_id.localeCompare(b.candidate_id);
  });

  const ranked: Row[] = rankedDrafts.map((item, idx) => ({
    candidate_id: item.candidate_id,
    rank: idx + 1,
    score: item.score,
    matches: item.matches,
  }));

  return {
    run_id: runId,
    batch_id: batch.batch_id,
    review: {
      jd: review.jd,
      requirements: review.requirements.map((s) => ({ skill: s.skill, priority: s.priority })),
      confirmed: true,
    },
    ranked,
    failed,
  };
}

// Simulates GET /runs/{run_id}/reports/{candidate_id}
export function buildLocalReport(
  run: Run,
  batch: Batch,
  candidateId: string
): Report | null {
  const file = batch.files.find((f) => f.candidate_id === candidateId);
  if (!file) return null;

  const row = run.ranked.find((r) => r.candidate_id === candidateId);
  if (row) {
    return {
      run_id: run.run_id,
      batch_id: run.batch_id,
      review: run.review,
      file,
      result: row,
    };
  }

  const failure = run.failed.find((f) => f.candidate_id === candidateId);
  if (failure) {
    return {
      run_id: run.run_id,
      batch_id: run.batch_id,
      review: run.review,
      file,
      result: failure,
    };
  }

  return null;
}

// Local TXT parsing helper for Demo Sandbox when user uploads .txt files offline
export function parseTxtFileToReadyResult(
  candidateId: string,
  fileIndex: number,
  rawText: string
): FileResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      candidate_id: candidateId,
      file_index: fileIndex,
      status: 'failed',
      error: 'unreadable',
    };
  }

  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const facts: Fact[] = [];

  for (const entry of CANONICAL_SKILL_KEYWORDS) {
    const matchingLine = lines.find((line) => entry.patterns.some((re) => re.test(line)));
    if (matchingLine) {
      const isNegative = /\b(no\s+experience|never\s+used|lack\s+of|not\s+familiar|without)\b/i.test(
        matchingLine
      );
      facts.push({
        skill: entry.skill,
        polarity: isNegative ? 'negative' : 'positive',
        evidence: { page: 1, quote: matchingLine.slice(0, 140) },
      });
    }
  }

  const roleLine = lines.find((l) => /\b(engineer|developer|manager|designer|analyst)\b/i.test(l));
  const roles: Role[] = roleLine
    ? [
        {
          title: roleLine.slice(0, 80),
          start: null,
          end: null,
          evidence: { page: 1, quote: roleLine.slice(0, 140) },
        },
      ]
    : [];

  return {
    candidate_id: candidateId,
    file_index: fileIndex,
    status: 'ready',
    facts,
    roles,
    missing: computeSpecMissingPaths(facts, roles),
  };
}
