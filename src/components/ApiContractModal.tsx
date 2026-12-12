import React from 'react';
import { Code2, X } from 'lucide-react';

interface ApiContractModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApiContractModal: React.FC<ApiContractModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const endpoints = [
    { method: 'POST', path: '/requirements', body: 'JSON {jd: string}', status: '200 Draft' },
    { method: 'POST', path: '/batches', body: 'multipart/form-data (files parts in order)', status: '201 Batch' },
    { method: 'POST', path: '/batches/{batch_id}/runs', body: 'JSON Review {jd, requirements, confirmed: true}', status: '201 Run' },
    { method: 'GET', path: '/batches/{batch_id}', body: 'none', status: '200 Batch' },
    { method: 'GET', path: '/runs/{run_id}', body: 'none', status: '200 Run' },
    { method: 'GET', path: '/runs/{run_id}/reports/{candidate_id}', body: 'none', status: '200 Report' },
  ];

  const fixtureSample = `{
  "run_id": "r1",
  "batch_id": "b1",
  "review": {
    "jd": "Python required. SQL preferred.",
    "requirements": [
      { "skill": "Python", "priority": "required" },
      { "skill": "SQL", "priority": "preferred" }
    ],
    "confirmed": true
  },
  "ranked": [
    {
      "candidate_id": "c01",
      "rank": 1,
      "score": 66.67,
      "matches": [
        { "skill": "Python", "priority": "required", "state": "met", "evidence": [{ "page": 1, "quote": "Built Python tools." }] },
        { "skill": "SQL", "priority": "preferred", "state": "unknown", "evidence": [] }
      ]
    }
  ],
  "failed": [{ "candidate_id": "c02", "error": "unreadable" }]
}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              TalentLens AI | HTTP v1 Contract (`http://localhost:8001/api/v1`)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 text-xs text-slate-700">
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th className="px-3 py-2">Endpoint</th>
                  <th className="px-3 py-2">Body</th>
                  <th className="px-3 py-2">Success</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {endpoints.map((ep) => (
                  <tr key={`${ep.method}-${ep.path}`}>
                    <td className="px-3 py-2 font-mono font-semibold text-indigo-700 whitespace-nowrap">
                      {ep.method} {ep.path}
                    </td>
                    <td className="px-3 py-2">{ep.body}</td>
                    <td className="px-3 py-2 font-mono text-emerald-700 whitespace-nowrap">
                      {ep.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-950">
            <strong>Strict Rules Enforced by Frontend:</strong> All keys required, extra keys rejected; JD 1–12,000 trimmed chars; 1–50 distinct skills (1–80 chars); 1–20 PDF/TXT files (up to 5 MiB each); changed JD resets human confirmation; each POST to <code className="font-mono">/runs</code> creates an immutable evaluation.
          </div>

          <div>
            <p className="mb-1.5 font-semibold text-slate-900">Shared Acceptance Fixture Output</p>
            <pre className="max-h-72 overflow-auto rounded-xl bg-slate-900 p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300">
              {fixtureSample}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
