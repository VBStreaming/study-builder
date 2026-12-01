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
up to 16 KiB. Retry, both approval actions, marking a step read, and both exercise actions accept an empty POST.
Responses are JSON with `Cache-Control: no-store`. Successful preflights return 204.

Jobs default to the offline mock provider and store their artifacts under
`out/local-api-jobs/<job ID>` in the checkout. By default, `serve` enables
only mock. To enable one additional provider, start the server with
`--provider http|codex --model MODEL`. Mock takes no model.
For HTTP, set `--base-url URL` or `STUDY_BUILDER_BASE_URL`. Use an HTTPS
endpoint (HTTP is also accepted on loopback). The optional bearer key comes
only from the process environment variable `STUDY_BUILDER_API_KEY`.
The server reads no dotenv or authentication files and reports configuration
errors by code. An HTTP startup without a model or usable base URL exits 2.
For Codex, `STUDY_BUILDER_CODEX_CONFIG` identifies the executable, model,
and verified tool restrictions required by the adapter. [Codex server setup](../../README.md#connect-a-gui)

The vault is read-only. The accepted vault selector is
`fixtures/vault-backend-student` (or its exact absolute path in the checkout).
Other paths are refused without inspecting the target. Omit `vaultPath` for
no-vault generation. A vault selector is explicit local opt-in unless
`consent: false`. Live providers with a vault also require `shareProfile: true`
or the job is refused with `PROFILE_CONSENT_REQUIRED` before any outbound call.
Requests for a disabled provider return 400 `INVALID_REQUEST`. Live requests
use the server’s configured model. If supplied, the request’s `model` must
match it. An optional `level` (`beginner`, `intermediate`, `advanced`) is reserved and does not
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
| GET `/api/jobs/:id/draft` | 200 `{chapters:[{id,title,intro,steps}]}` with optional chapter `links` and `objectives` at publish review or after publication | `local-api-lesson.schema.json` |
| GET `/api/jobs/:id/lesson` | 200 `{chapters:[{id,title,intro,steps}]}` with optional chapter `links` and `objectives` | `local-api-lesson.schema.json` |
| GET `/api/jobs/:id/textbook` | 200 `{manifest,chapters,quizzes,exercises}` | `local-api-textbook.schema.json` |
| POST `/api/jobs/:id/quiz/:quizId/answers` | 200 `{quizId,score,total,results,mastery}` | `local-api-quiz-answers.schema.json` → `local-api-quiz-grade.schema.json` |
| GET `/api/jobs/:id/quiz-attempts` | 200 `{attempts:[…]}` | `local-api-quiz-attempts.schema.json` |
| GET `/api/jobs/:id/progress` | 200 `{mastery,readSteps,runs}` | `local-api-progress.schema.json` |
| POST `/api/jobs/:id/steps/:stepId/read` | 200 `{stepId,read:true}` | `local-api-step-read.schema.json` |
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

To create an HTTP-provider job, start the matching server first. Replace the
example base URL and model with those of the operator’s completion service.
Sharing a vault-derived profile also requires `shareProfile: true`.

```sh
# Server terminal
npm run study-builder -- serve --provider http --model example-model --base-url https://provider.example/v1

# Client terminal
curl -X POST http://127.0.0.1:4317/api/jobs \
  -H 'Content-Type: application/json' \
  -d '{"topic":"msa","vaultPath":"fixtures/vault-backend-student","consent":true,"provider":"http","model":"example-model","shareProfile":true}'
```

Creation checks the topic against the reviewed packs before queueing a job or
reserving its output directory. An unmatched topic returns HTTP 400 immediately
with `{"error":{"code":"SOURCE_PACK_REQUIRED","retryable":false,"message":"이 주제에 맞는 학습 자료 묶음이 필요합니다."}}`.
Use `GET /api/packs` to find a supported topic. An invalid reviewed pack
returns 400 `INVALID_SOURCE_PACK`.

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
`NOT_RETRYABLE`. A busy writer can return 409 `OUTPUT_BUSY` with
`retryable: true`. Retry that HTTP request shortly.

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
`awaiting_publish_approval`, stage `assessments`, with progress 6/7.
Read `GET /api/jobs/:id/draft` to review the chapters, section Markdown,
public quiz items, and public exercises rendered in memory from committed
drafts, verification, and assessment checkpoints. Reading this resource leaves
publication pending. POST to `/publish/approve` to resume publication.
This gate defaults to false. After publication, `/draft` returns the same
response as `/lesson`. All other job states return 409 `NOT_READY` on `/draft`.
The endpoint returns 409 `NOT_READY` for jobs without a publish gate or
when the requested gate has not been reached yet.

Both pauses release the writer lease. The job keeps its flags, approvals, and
checkpoints on disk, so after a server restart the same approval URLs resume
the waiting job. Repeated approvals are idempotent. CLI `generate` and
`generate --resume` run unattended. Older jobs with no approval flags also
continue unattended.

### Read a published book

Textbook, lesson, quiz answers and history, progress, marking steps read, and both exercise actions require a done job.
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
Both `/draft` and `/lesson` return a required `intro` string on each chapter.
It contains the Markdown between the chapter title and the first section, such
as prerequisite links or an application context. Sentence punctuation uses the
same reader-facing form as section Markdown. The title, section anchors and
headings, section content, and reference appendix are excluded. A chapter with
no introductory text has `"intro": ""`.

In both intro and section Markdown, a link to `./<chapterId>.md` uses the
target chapter's title as its label and `#step/<chapterId>/content` as its
destination when that chapter belongs to this lesson. For example,
`[chapter-1](./chapter-1.md)` becomes
`[서비스 경계 살펴보기](#step/chapter-1/content)` for a chapter with that title.
Markdown metacharacters in the title are escaped for display. A link to an
unknown chapter file becomes its original label as plain text. Source citations
such as `#source-…`, absolute URLs, and other link destinations keep their targets.

A chapter with rewritten intro links includes a `links` array in document
order, with one entry per occurrence. For the example above the entry is
`{"text":"서비스 경계 살펴보기","stepId":"chapter-1/content"}`. The field is
omitted when the intro has no matching links. Section links appear only in
section Markdown.

When the reviewed outcomes are available, the chapter also has an `objectives`
array of `{id,outcome}` entries in the chapter's curriculum `objectiveIds`
order. In that case the section Markdown omits the leading `**목표:**` lines
under `**학습 모드:**`. It keeps the heading, learning mode, and all body and
activity text.

New mock quiz questions name the item's outcome directly, for example
`학습 목표 ‘서비스 경계를 설명한다.’에 비춰 볼 때, 학습서에서 확인한 설명은 무엇인가요?`.
In both `/lesson` and `/draft`, when objectives are available, a legacy
`다음 목표를 검토할 때, … 목표: <outcome>` question uses the same lead with the
outcome matching its `objectiveId`. Any review prompt and `가상 프로젝트:`
scenario follow the question. If the stored question consists only of the
matching `목표: <outcome>` clause, the reader uses the full mock question.
Other provider prompts keep their wording with any matching standalone goal
clause removed. When the outcomes cannot be resolved, the chapter omits
`objectives`, keeps its section goal lines, and returns each quiz question
exactly as stored. Published quiz files,
`/textbook` quiz items, and `export-preview` quizzes use the stored wording.

Each chapter has three ordered steps. The `content` step supplies
the full chapter Markdown and ordered `sections`. Each section has
`id`, `title`, `markdown`, `mastery`, and `references`. Section Markdown
runs from its heading through its blocks and activity, with sentence punctuation
in reader-facing form. The content step’s full `markdown` preserves the
published chapter file, including its relative chapter links, `**목표:**`
lines, escaping, and reference appendix. Section mastery contains
`{level,confidence,evidence:[{notePath,concept,reason}]}`. Each reference
contains `{sourceId,title,url,locator,n}` and appears once, in order of first
citation in the section. Its `n` matches the chapter’s 출처 number, including
when a source appears in multiple sections.

The `quiz` step supplies public items and a `quizId`
for submitting answers. The `exercise` step supplies an `exerciseId` and a
public `spec` (`public-exercise.schema.json`).

| Fields | Contents |
|---|---|
| `schemaVersion`, `id`, `chapterId`, `conceptIds`, `objectiveIds` | Version `practice-spec-public/1` and the exercise’s curriculum identifiers. |
| `title`, `problem`, `language`, `deliverable` | Instructions, language, and deliverable `kind` and `entry`, with `functionName` for function tasks. |
| `adapter`, `runtime`, `limits` | Adapter `id` and `version`, runtime `image` and optional `buildCommandId`, and limits `timeMs`, `memoryMb`, optional `outputKb` and optional `network: false`. |
| `starterFiles`, `publicExamples` | Files have `path`, `content`, and optional `editable`. Public cases have `id`, `input`, `expected`, and optional `compare`, `conceptIds`, and `explanation`. |
| `criteria`, optional `masteryFeedback` | Each criterion has `id`, `description`, `measure`, and optional `threshold` and `objectiveId`. Feedback may set `onFailConceptState` and `onPassConceptState`. |
| `hiddenSetId`, `hiddenCaseCount` | Identifier and count only. Hidden case bodies and expected outputs stay in private assessment files under `.study/assessment/`. |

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
for a valid request and known exercise. Each accepted action records an event
under the job’s private `.study/` directory. Submitted code and stdin are
discarded without execution.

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
`itemId`, `selectedIndex`, and a per-answer `correct` boolean, and integer
`score` and `total`. Only the grade response includes `correctIndex` and
`rationale`. New attempts persist the submission time. Older attempts use their stored file modification
time. An unattempted published book returns `{"attempts":[]}`.

To mark a published step read, take its `id` from `/lesson` and POST with an
empty body. For `chapter-1/content`, either of the following paths works.

```text
/api/jobs/:id/steps/chapter-1%2Fcontent/read
/api/jobs/:id/steps/chapter-1/content/read
```

Both return `{"stepId":"chapter-1/content","read":true}` and persist the same
canonical step ID once in `readSteps`, even if both paths are used. An unknown
step returns 404 `NOT_FOUND`.

`GET /api/jobs/:id/progress` returns `mastery`, `readSteps` in lesson order,
and `runs` ordered oldest first. Each run has `exerciseId`, `action` (`run`
or `submit`), and an ISO-8601 UTC timestamp `at`. Both arrays start empty.
Reads and exercise events persist across server restarts on the same output.

## Errors

Handled errors have a Korean user-facing message, for example
`{"error":{"code":"NOT_RETRYABLE","retryable":false,"message":"현재 상태에서는 작업을 다시 시도할 수 없습니다."}}`
(`local-api-error.schema.json`). For HTTP errors, use the code and flag together.

| HTTP | Code or condition | `error.retryable` | Client action |
|---|---|---|---|
| 409 | `NOT_READY` | `true` | Check the job status and poll again when the resource or approval gate is ready. |
| 409 | `OUTPUT_BUSY` | `true` | A writer holds the output lease. Retry the request shortly. |
| 409 | `NOT_RETRYABLE` | `false` | The job cannot be requeued in its current state. |
| 409 | Any other conflict | `false` | Inspect the code before taking another action. |
| 400, 403, 404, 405, 413, 415, 500 | All codes | `false` | Inspect the code and correct the request or underlying problem. |

HTTP 404 covers missing jobs, routes, quizzes, exercises, and steps. The
server returns 403 for a disallowed host, origin, or preflight, 400 for
invalid input, 405 for an unsupported method, 413 for oversize bodies, and
415 when a JSON body is required. Unexpected errors return 500 `INTERNAL_ERROR`.
To requeue generation, check the **failed job’s** own `error.retryable` flag.
Only a failed job with `error.retryable === true` is eligible for `POST /retry`.
