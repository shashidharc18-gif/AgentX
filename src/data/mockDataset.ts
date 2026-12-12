import { computeSpecMissingPaths } from '../engine/scoringEngine';
import type {
  Batch,
  Fact,
  FileResult,
  QueuedResumeFile,
  Role,
  Skill,
} from '../types/screening';

export interface DemoPreset {
  id: string;
  label: string;
  jd: string;
  requirements: Skill[];
  manualReview: string[];
  batchId: string;
  filesMeta: Array<{
    candidate_id: string;
    displayName: string;
    filename: string;
    sizeBytes: number;
  }>;
  batch: Batch;
}

function makeReadyFile(
  candidateId: string,
  fileIndex: number,
  facts: Fact[],
  roles: Role[]
): FileResult {
  return {
    candidate_id: candidateId,
    file_index: fileIndex,
    status: 'ready',
    facts,
    roles,
    missing: computeSpecMissingPaths(facts, roles),
  };
}

export const ACCEPTANCE_FIXTURE_PRESET: DemoPreset = {
  id: 'acceptance-fixture',
  label: 'Shared Acceptance Fixture (c01 + c02)',
  jd: 'Python required. SQL preferred.',
  requirements: [
    { skill: 'Python', priority: 'required' },
    { skill: 'SQL', priority: 'preferred' },
  ],
  manualReview: [],
  batchId: 'b1',
  filesMeta: [
    {
      candidate_id: 'c01',
      displayName: 'Candidate c01 (Python TXT)',
      filename: 'c01_python_only.txt',
      sizeBytes: 1024,
    },
    {
      candidate_id: 'c02',
      displayName: 'Candidate c02 (Corrupted PDF)',
      filename: 'c02_unreadable.pdf',
      sizeBytes: 4096,
    },
  ],
  batch: {
    batch_id: 'b1',
    files: [
      makeReadyFile(
        'c01',
        0,
        [
          {
            skill: 'Python',
            polarity: 'positive',
            evidence: { page: 1, quote: 'Built Python tools.' },
          },
        ],
        [
          {
            title: 'Python Developer',
            start: '2023',
            end: 'Present',
            evidence: { page: 1, quote: 'Python Developer (2023 - Present)' },
          },
        ]
      ),
      {
        candidate_id: 'c02',
        file_index: 1,
        status: 'failed',
        error: 'unreadable',
      },
    ],
  },
};

export const FULL_DEMO_PRESET: DemoPreset = {
  id: 'demo-15',
  label: '15-Resume Multi-Agent Benchmark Batch',
  jd:
    'Hiring a Senior Full-Stack & AI Engineer. Python, TypeScript, React, FastAPI, PostgreSQL, Docker, and LLMs are required. Next.js, Kubernetes, AWS, and SQL are preferred. Candidates should have 3+ years of relevant software engineering experience.',
  requirements: [
    { skill: 'Python', priority: 'required' },
    { skill: 'TypeScript', priority: 'required' },
    { skill: 'React', priority: 'required' },
    { skill: 'FastAPI', priority: 'required' },
    { skill: 'PostgreSQL', priority: 'required' },
    { skill: 'Docker', priority: 'required' },
    { skill: 'LLMs', priority: 'required' },
    { skill: 'Next.js', priority: 'preferred' },
    { skill: 'Kubernetes', priority: 'preferred' },
    { skill: 'AWS', priority: 'preferred' },
    { skill: 'SQL', priority: 'preferred' },
  ],
  manualReview: ['Candidates should have 3+ years of relevant software engineering experience.'],
  batchId: 'batch-demo-15',
  filesMeta: [
    { candidate_id: 'c01', displayName: 'Aarav Kulkarni', filename: '01_aarav_kulkarni.pdf', sizeBytes: 184200 },
    { candidate_id: 'c02', displayName: 'Priya Menon', filename: '02_priya_menon.pdf', sizeBytes: 171900 },
    { candidate_id: 'c03', displayName: 'Rohit Verma', filename: '03_rohit_verma.pdf', sizeBytes: 158400 },
    { candidate_id: 'c04', displayName: 'Divya Krishnan', filename: '04_divya_krishnan.pdf', sizeBytes: 162100 },
    { candidate_id: 'c05', displayName: 'Arjun Mehta', filename: '05_arjun_mehta_missing_dates.pdf', sizeBytes: 141200 },
    { candidate_id: 'c06', displayName: 'Sneha Reddy', filename: '06_sneha_reddy_conflict.pdf', sizeBytes: 152800 },
    { candidate_id: 'c07', displayName: 'Neha Sharma', filename: '07_neha_sharma_missing_roles.txt', sizeBytes: 112400 },
    { candidate_id: 'c08', displayName: 'Karthik Subramanian', filename: '08_karthik_subramanian.pdf', sizeBytes: 147600 },
    { candidate_id: 'c09', displayName: 'Ishaan Malhotra', filename: '09_ishaan_malhotra.pdf', sizeBytes: 136500 },
    { candidate_id: 'c10', displayName: 'Vikram Rao', filename: '10_vikram_rao_irrelevant_retail.pdf', sizeBytes: 155900 },
    { candidate_id: 'c11', displayName: 'Samir Patel', filename: '11_samir_patel_missing_end.txt', sizeBytes: 98400 },
    { candidate_id: 'c12', displayName: 'Kavya Nair', filename: '12_kavya_nair_irrelevant_civil.pdf', sizeBytes: 164200 },
    { candidate_id: 'c13', displayName: 'Tanya Bose', filename: '13_tanya_bose_devops.pdf', sizeBytes: 149500 },
    { candidate_id: 'c14', displayName: 'Rohan Das', filename: '14_rohan_das_no_facts.txt', sizeBytes: 86200 },
    { candidate_id: 'c15', displayName: 'Scanned Portfolio', filename: '15_scanned_image_only.pdf', sizeBytes: 215000 },
  ],
  batch: {
    batch_id: 'batch-demo-15',
    files: [
      makeReadyFile(
        'c01',
        0,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 1, quote: 'Architected Python FastAPI microservices.' } },
          { skill: 'FastAPI', polarity: 'positive', evidence: { page: 1, quote: 'Built FastAPI multi-agent extraction pipeline.' } },
          { skill: 'TypeScript', polarity: 'positive', evidence: { page: 1, quote: 'TypeScript + React analytics console.' } },
          { skill: 'React', polarity: 'positive', evidence: { page: 1, quote: 'TypeScript + React analytics console.' } },
          { skill: 'PostgreSQL', polarity: 'positive', evidence: { page: 2, quote: 'Optimized PostgreSQL queries cutting p95 latency 42%.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 2, quote: 'Containerized services using Docker on AWS ECS.' } },
          { skill: 'LLMs', polarity: 'positive', evidence: { page: 1, quote: 'Orchestrated LLM evaluation agents with 96% precision.' } },
          { skill: 'Next.js', polarity: 'positive', evidence: { page: 2, quote: 'Delivered Next.js portal for 80k daily users.' } },
          { skill: 'AWS', polarity: 'positive', evidence: { page: 2, quote: 'Deployed production workloads on AWS ECS & RDS.' } },
          { skill: 'SQL', polarity: 'positive', evidence: { page: 2, quote: 'Tuned complex SQL window aggregations.' } },
        ],
        [
          { title: 'Lead AI Full-Stack Engineer — VectorFlow Labs', start: 'Jan 2023', end: 'Present', evidence: { page: 1, quote: 'Lead AI Full-Stack Engineer, VectorFlow Labs (Jan 2023 - Present)' } },
          { title: 'Software Engineer — CloudScale Systems', start: 'Jun 2020', end: 'Dec 2022', evidence: { page: 2, quote: 'Software Engineer, CloudScale Systems (Jun 2020 - Dec 2022)' } },
        ]
      ),
      makeReadyFile(
        'c02',
        1,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 1, quote: 'Built Python inference gateways.' } },
          { skill: 'FastAPI', polarity: 'positive', evidence: { page: 1, quote: 'Maintained FastAPI orchestration endpoints.' } },
          { skill: 'TypeScript', polarity: 'positive', evidence: { page: 2, quote: 'Developed React and TypeScript risk review tools.' } },
          { skill: 'React', polarity: 'positive', evidence: { page: 2, quote: 'Developed React and TypeScript risk review tools.' } },
          { skill: 'PostgreSQL', polarity: 'positive', evidence: { page: 1, quote: 'Operated PostgreSQL pgvector clusters.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 1, quote: 'Docker and Kubernetes deployment pipelines.' } },
          { skill: 'LLMs', polarity: 'positive', evidence: { page: 1, quote: 'Implemented LLM evaluation harnesses.' } },
          { skill: 'Kubernetes', polarity: 'positive', evidence: { page: 1, quote: 'CKA certified; operated Kubernetes clusters.' } },
          { skill: 'AWS', polarity: 'positive', evidence: { page: 1, quote: 'Managed AWS EKS and RDS.' } },
        ],
        [
          { title: 'Senior Backend & AI Engineer — Synthetix AI', start: '2022', end: 'Present', evidence: { page: 1, quote: 'Senior Backend & AI Engineer, Synthetix AI (2022 - Present)' } },
          { title: 'Full-Stack Developer — FinStack', start: '2020', end: '2022', evidence: { page: 2, quote: 'Full-Stack Developer, FinStack (2020 - 2022)' } },
        ]
      ),
      makeReadyFile(
        'c03',
        2,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 1, quote: 'Integrated Python LLM worker scripts.' } },
          { skill: 'TypeScript', polarity: 'positive', evidence: { page: 1, quote: 'Built Next.js + TypeScript workflow builder.' } },
          { skill: 'React', polarity: 'positive', evidence: { page: 1, quote: 'React visual DAG canvas.' } },
          { skill: 'PostgreSQL', polarity: 'positive', evidence: { page: 1, quote: 'Dockerized PostgreSQL workers.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 1, quote: 'Docker Compose local & staging environments.' } },
          { skill: 'LLMs', polarity: 'positive', evidence: { page: 1, quote: 'Prompt routing and LLM structured output.' } },
          { skill: 'Next.js', polarity: 'positive', evidence: { page: 1, quote: 'Next.js App Router dashboard.' } },
        ],
        [
          { title: 'Full-Stack Software Engineer — PromptOps Studio', start: 'Mar 2022', end: 'Present', evidence: { page: 1, quote: 'Full-Stack Software Engineer (Mar 2022 - Present)' } },
        ]
      ),
      makeReadyFile(
        'c04',
        3,
        [
          { skill: 'TypeScript', polarity: 'positive', evidence: { page: 1, quote: 'Led TypeScript design system architecture.' } },
          { skill: 'React', polarity: 'positive', evidence: { page: 1, quote: '6 years React UI architecture.' } },
          { skill: 'Next.js', polarity: 'positive', evidence: { page: 1, quote: 'Migrated 4 storefronts to Next.js.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 2, quote: 'Dockerized frontend preview environments.' } },
          { skill: 'GraphQL', polarity: 'positive', evidence: { page: 1, quote: 'Apollo GraphQL client caching layer.' } },
          { skill: 'Tailwind', polarity: 'positive', evidence: { page: 1, quote: 'Tailwind component primitives.' } },
        ],
        [
          { title: 'Staff Frontend Engineer — PixelForge Cloud', start: '2022', end: 'Present', evidence: { page: 1, quote: 'Staff Frontend Engineer, PixelForge Cloud (2022 - Present)' } },
          { title: 'Senior UI Engineer — CommercePulse', start: '2019', end: '2022', evidence: { page: 2, quote: 'Senior UI Engineer, CommercePulse (2019 - 2022)' } },
        ]
      ),
      makeReadyFile(
        'c05',
        4,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 1, quote: 'Built Python document parsers.' } },
          { skill: 'FastAPI', polarity: 'positive', evidence: { page: 1, quote: 'FastAPI async endpoints.' } },
          { skill: 'PostgreSQL', polarity: 'positive', evidence: { page: 1, quote: 'PostgreSQL persistence layer.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 1, quote: 'Docker containers for workers.' } },
          { skill: 'LLMs', polarity: 'positive', evidence: { page: 1, quote: 'LLM scoring agents.' } },
        ],
        [
          { title: 'AI Backend Engineer — DocuSense AI', start: null, end: null, evidence: { page: 1, quote: 'AI Backend Engineer at DocuSense AI (dates omitted)' } },
        ]
      ),
      makeReadyFile(
        'c06',
        5,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 1, quote: '5 years Python backend services.' } },
          { skill: 'FastAPI', polarity: 'positive', evidence: { page: 1, quote: 'High-throughput FastAPI billing API.' } },
          { skill: 'PostgreSQL', polarity: 'positive', evidence: { page: 1, quote: 'PostgreSQL primary ledger.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 1, quote: 'Docker & Kubernetes production deploys.' } },
          { skill: 'Kubernetes', polarity: 'positive', evidence: { page: 1, quote: 'Operated multi-AZ Kubernetes.' } },
          { skill: 'AWS', polarity: 'positive', evidence: { page: 1, quote: 'AWS EKS infrastructure.' } },
          // Deliberate conflict & negative polarity examples for judging demonstration!
          { skill: 'LLMs', polarity: 'positive', evidence: { page: 1, quote: 'Built experimental LLM ticket classifier.' } },
          { skill: 'LLMs', polarity: 'negative', evidence: { page: 2, quote: 'No production experience with LLMs or RAG.' } },
          { skill: 'React', polarity: 'negative', evidence: { page: 2, quote: 'Backend-only focus; no React experience.' } },
        ],
        [
          { title: 'Senior Python Developer — ScalePay Financial', start: '2021', end: 'Present', evidence: { page: 1, quote: 'Senior Python Developer, ScalePay (2021 - Present)' } },
        ]
      ),
      makeReadyFile(
        'c07',
        6,
        [
          { skill: 'TypeScript', polarity: 'positive', evidence: { page: 1, quote: 'TypeScript web apps.' } },
          { skill: 'React', polarity: 'positive', evidence: { page: 1, quote: 'React dashboards.' } },
          { skill: 'Next.js', polarity: 'positive', evidence: { page: 1, quote: 'Next.js SSR pages.' } },
          { skill: 'Python', polarity: 'positive', evidence: { page: 1, quote: 'Python scripting.' } },
        ],
        [] // Missing roles array triggers `missing: ["roles"]`
      ),
      makeReadyFile(
        'c08',
        7,
        [
          { skill: 'TypeScript', polarity: 'positive', evidence: { page: 1, quote: 'End-to-end TypeScript.' } },
          { skill: 'React', polarity: 'positive', evidence: { page: 1, quote: 'React + Next.js interfaces.' } },
          { skill: 'Next.js', polarity: 'positive', evidence: { page: 1, quote: 'Next.js frontend.' } },
          { skill: 'PostgreSQL', polarity: 'positive', evidence: { page: 1, quote: 'PostgreSQL schema design.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 1, quote: 'Dockerized Node.js APIs.' } },
          { skill: 'SQL', polarity: 'positive', evidence: { page: 1, quote: 'SQL reporting queries.' } },
        ],
        [
          { title: 'Full-Stack Engineer — MeshGrid Tech', start: '2022', end: 'Present', evidence: { page: 1, quote: 'Full-Stack Engineer, MeshGrid Tech (2022 - Present)' } },
        ]
      ),
      makeReadyFile(
        'c09',
        8,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 1, quote: 'Python RAG prototypes.' } },
          { skill: 'FastAPI', polarity: 'positive', evidence: { page: 1, quote: 'FastAPI prototype server.' } },
          { skill: 'LLMs', polarity: 'positive', evidence: { page: 1, quote: 'LLM document QA prototype.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 1, quote: 'Docker local setup.' } },
        ],
        [
          { title: 'Junior AI Engineer — AgenticWorks', start: '2024', end: 'Present', evidence: { page: 1, quote: 'Junior AI Engineer, AgenticWorks (2024 - Present)' } },
        ]
      ),
      makeReadyFile(
        'c10',
        9,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 2, quote: '12-week bootcamp Python capstone.' } },
          { skill: 'React', polarity: 'positive', evidence: { page: 2, quote: 'Built capstone todo app in React.' } },
        ],
        [
          { title: 'Regional Retail Store Manager — MegaMart Retail', start: '2018', end: '2025', evidence: { page: 1, quote: 'Regional Retail Store Manager (2018 - 2025): store floor & POS inventory' } },
          { title: 'Bootcamp Fellow — CodeSprint', start: '2025', end: null, evidence: { page: 2, quote: 'Bootcamp Fellow (2025 - current)' } },
        ]
      ),
      makeReadyFile(
        'c11',
        10,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 1, quote: 'Python microservices.' } },
          { skill: 'FastAPI', polarity: 'positive', evidence: { page: 1, quote: 'FastAPI services.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 1, quote: 'Docker runtime.' } },
          { skill: 'AWS', polarity: 'positive', evidence: { page: 1, quote: 'AWS EC2 & S3.' } },
        ],
        [
          { title: 'Backend Engineer', start: '2022', end: null, evidence: { page: 1, quote: 'Backend Engineer (started 2022)' } },
        ]
      ),
      makeReadyFile(
        'c12',
        11,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 2, quote: 'Used Python scripts for structural load CSV parsing.' } },
        ],
        [
          { title: 'Senior Civil Structural Engineer — MetroBuild', start: '2020', end: 'Present', evidence: { page: 1, quote: 'Senior Civil Structural Engineer (2020 - Present): AutoCAD & STAAD.Pro' } },
        ]
      ),
      makeReadyFile(
        'c13',
        12,
        [
          { skill: 'Python', polarity: 'positive', evidence: { page: 1, quote: 'Python infrastructure automation.' } },
          { skill: 'Docker', polarity: 'positive', evidence: { page: 1, quote: 'Docker multi-stage builds.' } },
          { skill: 'Kubernetes', polarity: 'positive', evidence: { page: 1, quote: 'Multi-region AWS EKS Kubernetes.' } },
          { skill: 'AWS', polarity: 'positive', evidence: { page: 1, quote: 'AWS DevOps Engineer Professional.' } },
          { skill: 'PostgreSQL', polarity: 'positive', evidence: { page: 1, quote: 'Managed PostgreSQL HA clusters.' } },
        ],
        [
          { title: 'Platform & DevOps Engineer — Skyline Infra', start: '2021', end: 'Present', evidence: { page: 1, quote: 'Platform & DevOps Engineer, Skyline Infra (2021 - Present)' } },
        ]
      ),
      makeReadyFile(
        'c14',
        13,
        [], // Empty facts array -> missing: ["facts", "roles[0].start"]
        [
          { title: 'Graphic & Print Designer — StudioPalette', start: null, end: '2025', evidence: { page: 1, quote: 'Graphic & Print Designer (end 2025)' } },
        ]
      ),
      {
        candidate_id: 'c15',
        file_index: 14,
        status: 'failed',
        error: 'unreadable',
      },
    ],
  },
};

export const DEMO_PRESETS: DemoPreset[] = [
  FULL_DEMO_PRESET,
  ACCEPTANCE_FIXTURE_PRESET,
];

export function presetToQueue(preset: DemoPreset): QueuedResumeFile[] {
  return preset.filesMeta.map((meta) => ({
    id: meta.candidate_id,
    name: meta.filename,
    sizeBytes: meta.sizeBytes,
    source: 'demo',
  }));
}
