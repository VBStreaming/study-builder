# Study Builder local HTTP API (v1)

```sh
npm run build
npm run study-builder -- serve --port 4317
curl http://127.0.0.1:4317/api/health
```

The default API base URL is `http://127.0.0.1:4317`, bound to IPv4 loopback.
The server reflects either Vite origin (`http://localhost:5173` or
`http://127.0.0.1:5173`) on requests and CORS preflights. Direct requests
from Node fetch or curl may omit the Origin header.
Do not expose this local, unauthenticated API through a tunnel or proxy.
Send UTF-8 JSON with `Content-Type: application/json` for request bodies,
up to 16 KiB. Retry, both approval actions, exercise run and exercise submit accept an empty POST.
Responses are JSON with `Cache-Control: no-store`. Successful preflights return 204.

Jobs default to the offline mock provider and store their artifacts under
`out/local-api-jobs/<job ID>` in the checkout.
The vault is read-only. The accepted vault selector is
`fixtures/vault-backend-student` (or its exact absolute path in the checkout).
Other paths are refused without inspecting the target. Omit `vaultPath` for
no-vault generation. A vault selector is explicit local opt-in unless
`consent: false`. Live providers with a vault also require `shareProfile: true`
or the job is refused with `PROFILE_CONSENT_REQUIRED` before any outbound call.
An optional `model` is required for live providers. An optional
`level` (`beginner`, `intermediate`, `advanced`) is reserved and does not
change mastery or the mock lesson. Restarting the server does not automatically
resume an interrupted job.

| Method and path | Success | Draft 2020-12 contract in `contracts/v1` |
|---|---|---|
| GET `/api/health` | 200 `{"status":"ok"}` | `local-api-health.schema.json` |
| GET `/api/packs` | 200 `{"packs":[{"id":"msa","topics":["MSA",…],"concepts":[{"id":"rest","label":"…","aliases":[…]}]}]}` | `local-api-packs.schema.json` |
| GET `/api/jobs` | 200 `{jobs:[…]}`, with the same fields as individual jobs | `local-api-jobs.schema.json` |
| POST `/api/jobs` | 202 `{"id":"<job ID>","status":"queued"}` | `local-api-create-job.schema.json` → `created-job.schema.json` |
| GET `/api/jobs/:id` | 200 `{id,status,stage,progress,topic,usesVault,createdAt}` plus optional `level` and failure `error` | `generation-job.schema.json` |
| POST `/api/jobs/:id/retry` | 202 `{id,status:"queued"}` | `created-job.schema.json` |
| GET `/api/jobs/:id/outline` | 200 `{curriculum,approved}` | `local-api-outline.schema.json` |
| POST `/api/jobs/:id/outline/approve` | 200 `{curriculum,approved:true}` | `local-api-outline.schema.json` |
| POST `/api/jobs/:id/publish/approve` | 200 `{"approved":true}` | `local-api-publish-approval.schema.json` |
| GET `/api/jobs/:id/lesson` | 200 `{chapters:[{id,title,steps}]}` | `local-api-lesson.schema.json` |
| GET `/api/jobs/:id/textbook` | 200 `{manifest,chapters,quizzes,exercises}` | `local-api-textbook.schema.json` |
| POST `/api/jobs/:id/quiz/:quizId/answers` | 200 `{quizId,score,total,results,mastery}` | `local-api-quiz-answers.schema.json` → `local-api-quiz-grade.schema.json` |
| GET `/api/jobs/:id/quiz-attempts` | 200 `{attempts:[…]}` | `local-api-quiz-attempts.schema.json` |
| GET `/api/jobs/:id/progress` | 200 `{mastery}` | `local-api-progress.schema.json` |
| POST `/api/jobs/:id/exercises/:exerciseId/run` | 200 `{"status":"not_implemented"}` | `local-api-exercise-submission.schema.json` → `local-api-exercise-run.schema.json` |
| POST `/api/jobs/:id/exercises/:exerciseId/submit` | 200 `{"status":"not_implemented"}` | Same as run |

## Generate and read

Without a vault:

```sh
curl -X POST http://127.0.0.1:4317/api/jobs \
  -H 'Content-Type: application/json' -d '{"topic":"msa"}'
```

With the bundled synthetic vault:

```sh
curl -X POST http://127.0.0.1:4317/api/jobs \
  -H 'Content-Type: application/json' \
  -d '{"topic":"msa","vaultPath":"fixtures/vault-backend-student","consent":true}'
```

When the job service has a live provider configured, include its kind and model.
Sharing a vault-derived profile also requires `shareProfile: true`, as in
the following request.

```sh
curl -X POST http://127.0.0.1:4317/api/jobs \
  -H 'Content-Type: application/json' \
  -d '{"topic":"msa","vaultPath":"fixtures/vault-backend-student","consent":true,"provider":"http","model":"gpt-4.1","shareProfile":true}'
```

Poll `GET /api/jobs/:id` using the returned ID. Status is `queued`, `running`,
`awaiting_outline_approval`, `awaiting_publish_approval`, `done`, or `failed`.
Queued jobs have `stage: null` and `progress: 0`.
Status progress is the fraction of generation stages completed. To restore a
job picker, fetch `GET /api/jobs`. Jobs are ordered newest first by their
persisted ISO-8601 UTC creation time, with ID ascending for ties. Legacy jobs
use the original output owner record's timestamp. Retrying preserves the ID
and creation time. Both endpoints return the requested topic, the supplied level
(omitted when unset), and a boolean `usesVault`. For legacy records without
the creation request, the service uses the stored profile evidence or context
to determine `usesVault`. Vault selectors and output roots stay private.

A failed job reports `error: {code,retryable,message}` with a short Korean message.
When `retryable` is true, POST to its `/retry` URL to
requeue the original request in the same output directory and reuse valid
checkpoints. Non-retryable failures, queued, running, awaiting approval,
and done jobs return 409 `NOT_RETRYABLE` with `retryable: false`.
Older failed jobs created before retry inputs were stored also return 409
`NOT_RETRYABLE`. A busy writer can return 409 `OUTPUT_BUSY`.

### Approve the outline and publication

Poll `/outline` for the curriculum, including module and chapter titles,
section activities, and chapter and section mastery. Reading or approving the
outline returns 409 `NOT_READY` until its curriculum checkpoint exists.
HTTP creation defaults to `requireOutlineApproval: true`. After committing the
curriculum the worker pauses at `awaiting_outline_approval`, stage `curriculum`,
with progress 3/7. POST to `/outline/approve` to approve that outline and
resume drafting from its checkpoint. Jobs created with
`requireOutlineApproval: false` can still record outline approval after publication.

Set `requirePublishApproval: true` on creation for a second pause after
assessments and before bundle publication. The status is
`awaiting_publish_approval`, stage `assessments`, with progress 6/7. POST to
`/publish/approve` to resume publication. This gate defaults to false.
The endpoint returns 409 `NOT_READY` for jobs without a publish gate or
when the requested gate has not been reached yet.

Both pauses release the writer lease. The job keeps its flags, approvals, and
checkpoints on disk, so after a server restart the same approval URLs resume
the waiting job. Repeated approvals are idempotent. CLI `generate` and
`generate --resume` run unattended. Older jobs with no approval flags also
continue unattended.

### Read a published book

Textbook, lesson, quiz answers and history, progress, and both exercise actions require a done job.
Earlier stages and failed jobs return 409 `NOT_READY` for those resources.

The textbook response contains the verified on-disk `manifest` (chapter and section
mastery, each with `level`, `confidence`, and `evidence`; each evidence item
is `{notePath,concept,reason}`, with no note excerpts).
`manifest.referencedNotes` lists the deduplicated relative paths used for
mastery or the example scenario; an entry used only for context has
`concepts: []`. No-vault books have unknown mastery and no referenced notes.
Match `manifest.chapters[*].id`
to elements of `chapters: [{id,title,markdown,mastery,sections}]` (the rendered chapter carries the same section/mastery metadata directly), and to `chapterId` in the quizzes
and exercises. The manifest reference paths/hashes describe on-disk files,
not additional HTTP routes or hashes of the redacted HTTP response. The
public exercise array has no private practice cases.

### Follow a lesson

Use `GET /api/jobs/:id/lesson` to render the whole lesson in one request.
Each chapter has a title and three ordered steps. The `content` step supplies
the full chapter Markdown and ordered `sections`. Each section has
`id`, `title`, `markdown`, `mastery`, and `references`. Section Markdown
runs from its heading through its blocks and activity. The chapter-level
reference appendix stays in the full Markdown. Section mastery contains
`{level,confidence,evidence:[{notePath,concept,reason}]}`. Each reference
contains `{sourceId,title,url,locator,n}` and appears once, in order of first
citation in the section. Its `n` matches the chapter’s 출처 number, including
when a source appears in multiple sections.

The `quiz` step supplies public items and a `quizId`
for submitting answers. The `exercise` step supplies an `exerciseId` and a
public `spec` with the problem, starter files, criteria, and public examples.
Step IDs are stable within the lesson, e.g. `chapter-1/quiz`.

### Send an exercise submission

Send an empty POST or a JSON body to either `/exercises/:exerciseId/run` or
`/exercises/:exerciseId/submit` under the job URL.

```json
{"files":[{"path":"src/풀이.js","content":"// 여기에 풀이를 작성하세요."}],"stdin":"예시 입력"}
```

Include 1–8 files. Paths are relative, use forward slashes, and have a
200-character limit. Empty segments, `.`, `..`, drive prefixes, backslashes,
and control characters are invalid. Each file accepts 8 KiB of UTF-8 content,
optional `stdin` accepts 2 KiB, and their combined contents accept 12 KiB.
The encoded request still has the 16 KiB limit. Invalid submissions return
400 `INVALID_REQUEST`. Both actions return 200 `{"status":"not_implemented"}`
for a valid request and known exercise. They do not execute or store submissions.

## Grade a quiz and read learning progress

Each entry of `quizzes` includes `id` (currently the owning chapter ID),
`chapterId`, `schemaVersion`, and `items`. Read `items[*].id`, `question`,
and `options` to render the quiz. Answer keys and rationales are omitted
until grading. Submit exactly one answer per item with the item's ID
and a **zero-based** options index:

```json
{"answers":[{"itemId":"<first item ID>","selectedIndex":0},{"itemId":"<second item ID>","selectedIndex":1}]}
```

The response reports an integer `score` (correct items) out of `total`.
Each result contains `itemId`, `selectedIndex`, `correctIndex`, `correct`, and
`rationale`, ordered as in the quiz. Duplicate, missing, foreign, or
out-of-range answers return 400 `INVALID_ANSWERS`.

Each accepted submission adds one private attempt under the job’s
`.study/quiz-attempts/`. Submitting again counts as another attempt. The
grade response includes the same `mastery` array returned by `GET /progress`
under the job URL. Each entry has `conceptId`, the original section
`baseline` mastery, effective `level`, and counts `answered` and `correct`.
Each item counts once toward each concept it assesses. Until a concept is
assessed, its level comes from the book. Afterward the level is `known` for
all correct answers, `partial` for mixed results, and `unknown` for zero
correct. Reopening the server restores the counts from disk.

`GET /api/jobs/:id/quiz-attempts` returns the same job's private attempts,
oldest first, with ID ascending for equal timestamps. Each item contains
`id`, `quizId`, `submittedAt` (UTC), the submitted `answers` with
`itemId` and `selectedIndex`, and integer `score` and `total`. New attempts
persist the submission time. Older attempts use their stored file modification
time. An unattempted published book returns `{"attempts":[]}`.

## Errors

Handled errors have a Korean user-facing message, for example
`{"error":{"code":"NOT_RETRYABLE","retryable":false,"message":"현재 상태에서는 작업을 다시 시도할 수 없습니다."}}`
(`local-api-error.schema.json`). In addition to the job outcomes above:
404 for missing jobs, routes, quizzes, or exercises, 403 for disallowed Host or Origin,
400 for invalid requests/selectors or malformed JSON, 415 for non-JSON
POSTs, 413 for oversize bodies, and 405 for incorrect methods. Unexpected
server errors return 500 `INTERNAL_ERROR` without internal paths or raw
exception text.
