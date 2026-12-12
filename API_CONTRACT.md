# TalentLens AI | HTTP v1

Local backend http://localhost:8001/api/v1. Allow the configured frontend origin (default http://localhost:5173). No auth for local synthetic demo. Synchronous responses. JSON UTF-8 except file upload. All keys required, extra keys rejected. IDs are opaque strings. Arrays may be empty unless constrained. Types below use TypeScript notation.

## Endpoints

| Method and path | Body | Success |
|---|---|---|
| POST /requirements | JSON {jd:string} | 200 Draft |
| POST /batches | multipart/form-data, repeated files parts in order | 201 Batch |
| POST /batches/{batch_id}/runs | JSON Review | 201 Run |
| GET /batches/{batch_id} | none | 200 Batch |
| GET /runs/{run_id} | none | 200 Run |
| GET /runs/{run_id}/reports/{candidate_id} | none | 200 Report |

Each POST to runs creates a new immutable evaluation, including reranks. Send the full reviewed list each time. No model calls on this endpoint. A changed JD requires renewed human confirmation. Reports always reference their own run.

## Wire types

```ts
type Skill = {skill:string, priority:"required"|"preferred"}
type Draft = {requirements:Skill[], manual_review:string[]}
type Review = {jd:string, requirements:Skill[], confirmed:true}
type Evidence = {page:number, quote:string}
type Fact = {skill:string, polarity:"positive"|"negative", evidence:Evidence}
type Role = {title:string, start:string|null, end:string|null, evidence:Evidence}
type Issue = "unreadable"|"unsupported"|"model_unavailable"|"invalid_output"
type FileResult = {candidate_id:string, file_index:number} & (
  | {status:"ready", facts:Fact[], roles:Role[], missing:string[]}
  | {status:"failed", error:Issue})
type Batch = {batch_id:string, files:FileResult[]}
type Match = Skill & {state:"met"|"absent"|"unknown"|"conflict", evidence:Evidence[]}
type Row = {candidate_id:string, rank:number, score:number, matches:Match[]}
type Failure = {candidate_id:string, error:Issue}
type Run = {run_id:string, batch_id:string, review:Review, ranked:Row[], failed:Failure[]}
type Report = {run_id:string, batch_id:string, review:Review, file:FileResult, result:Row|Failure}
type ApiError = {error:{code:string, message:string, field:string|null}}
```

- JD 1–12,000 trimmed characters. Review requires 1–50 distinct canonical skills, 1–80 characters each. Reject aliases repeated across priorities. Draft may be empty. manual_review lists unscored JD clauses. On draft failure allow manual Review.
- Accept 1–20 files, up to 5 MiB each. PDF with selectable text or UTF-8 TXT. file_index starts at 0. Pages start at 1, TXT uses page 1. Dates preserve source wording. missing contains only facts, roles or roles[i].start / roles[i].end for empty arrays or null dates (zero-based i).
- Return one file result per part, including duplicates and failures. An all-failed batch is still 201. Each ready file appears once in ranked, best first. Matches follow request order. Unknown has empty evidence, conflict includes both polarities. Scores 0–100, ranks start at 1. Failed reports return Failure and failed file. See TDR for scoring.
- All HTTP errors use ApiError. field is a dotted input path or null. 400 malformed_request, 404 not_found, 409 no_ready_files, 413 file_too_large, 422 invalid_input, 502 invalid_output, 503 model_unavailable, 500 internal_error. Envelope errors reject the whole request. File-specific parsing and inference failures stay inside Batch.

## Shared acceptance fixture

Review body

```json
{"jd":"Python required. SQL preferred.","requirements":[{"skill":"Python","priority":"required"},{"skill":"SQL","priority":"preferred"}],"confirmed":true}
```

Expected run for one Python-only TXT and one unreadable PDF

```json
{"run_id":"r1","batch_id":"b1","review":{"jd":"Python required. SQL preferred.","requirements":[{"skill":"Python","priority":"required"},{"skill":"SQL","priority":"preferred"}],"confirmed":true},"ranked":[{"candidate_id":"c01","rank":1,"score":66.67,"matches":[{"skill":"Python","priority":"required","state":"met","evidence":[{"page":1,"quote":"Built Python tools."}]},{"skill":"SQL","priority":"preferred","state":"unknown","evidence":[]}]}],"failed":[{"candidate_id":"c02","error":"unreadable"}]}
```

Swap priorities and update the JD. Expect a new run ID, score 33.33, unchanged evidence and unchanged r1.


Provider failures fall back to local extraction. The X-Extraction response header on batches lists modes used. Use only synthetic data.
