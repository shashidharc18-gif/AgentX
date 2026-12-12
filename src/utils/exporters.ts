import type { Report, Run, RunViewItem } from '../types/screening';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function exportRunAsJson(run: Run) {
  triggerDownload(
    `talentlens-run-${run.run_id}.json`,
    JSON.stringify(run, null, 2),
    'application/json'
  );
}

export function exportReportAsJson(report: Report) {
  const candidateId = report.file.candidate_id;
  triggerDownload(
    `talentlens-report-${report.run_id}-${candidateId}.json`,
    JSON.stringify(report, null, 2),
    'application/json'
  );
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRunAsCsv(run: Run, items: RunViewItem[]) {
  const headers = [
    'Run ID',
    'Batch ID',
    'Rank',
    'Previous Rank',
    'Candidate ID',
    'Candidate Label',
    'Score',
    'Met Skills',
    'Absent Skills',
    'Unknown Skills',
    'Conflict Skills',
    'Missing Paths',
  ];

  const rows = items.map((item) => [
    run.run_id,
    run.batch_id,
    item.row.rank,
    item.previousRank ?? '',
    item.row.candidate_id,
    item.displayName,
    item.row.score,
    item.row.matches
      .filter((m) => m.state === 'met')
      .map((m) => `${m.skill}(${m.priority})`)
      .join('; '),
    item.row.matches
      .filter((m) => m.state === 'absent')
      .map((m) => `${m.skill}(${m.priority})`)
      .join('; '),
    item.row.matches
      .filter((m) => m.state === 'unknown')
      .map((m) => `${m.skill}(${m.priority})`)
      .join('; '),
    item.row.matches
      .filter((m) => m.state === 'conflict')
      .map((m) => `${m.skill}(${m.priority})`)
      .join('; '),
    item.missingPaths.join('; '),
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');

  triggerDownload(
    `talentlens-run-${run.run_id}.csv`,
    csvContent,
    'text/csv;charset=utf-8;'
  );
}
