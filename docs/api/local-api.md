# Study Builder local HTTP API (v1)

```sh
npm run build
npm run study-builder -- serve --port 4317
curl http://127.0.0.1:4317/api/health
```

The default is port 4317, bound to **127.0.0.1 only**. For the Vite app on
`http://localhost:5173`, use `http://127.0.0.1:4317` as the API base URL.
The server accepts that exact browser Origin and handles its CORS preflights;
it also accepts direct requests with no Origin, such as Node fetch or curl.
Do not expose this local, unauthenticated API through a tunnel or proxy.
POST requests require `Content-Type: application/json` and a UTF-8 body no
larger than 16 KiB. Responses are JSON unless otherwise noted, and must not
be cached.

Jobs default to the offline mock provider and store their artifacts under
`out/local-api-jobs` in the checkout. There is no third-party API traffic,
learner-code execution or vault write-back unless you explicitly select
`provider: "http"` or `"codex"`. The accepted vault selector is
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
| POST `/api/jobs` | 202 `{"id":"<job ID>","status":"queued"}` | `local-api-create-job.schema.json` → `created-job.schema.json` |
| GET `/api/jobs/:id` | 200 `{"id":"<job ID>","status":"running","stage":"drafts","progress":0.43}` | `generation-job.schema.json` |
| GET `/api/jobs/:id/textbook` | 200 `{manifest,chapters,quizzes,exercises}` | `local-api-textbook.schema.json` |
| POST `/api/jobs/:id/quiz/:quizId/answers` | 200 `{quizId,score,total,results}` | `local-api-quiz-answers.schema.json` → `local-api-quiz-grade.schema.json` |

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

A live provider (default remains `mock`) with a vault must also set
`shareProfile`. HTTP uses `STUDY_BUILDER_BASE_URL` and optional
`STUDY_BUILDER_API_KEY`; Codex uses `STUDY_BUILDER_CODEX_BIN`. Only the
allowlisted mastery levels and application vocabulary may leave:

```sh
curl -X POST http://127.0.0.1:4317/api/jobs \
  -H 'Content-Type: application/json' \
  -d '{"topic":"msa","vaultPath":"fixtures/vault-backend-student","consent":true,"provider":"http","model":"gpt-4.1","shareProfile":true}'
```

Poll `GET /api/jobs/:id` using the returned ID. Status progresses through
`queued`, `running`, `done` or `failed`. Queued jobs have `stage: null` and
`progress: 0`; progress is a fraction of pipeline stages completed (0 to 1).
A failed job includes `error: {code,retryable}`. After `done`, fetch the
textbook. A known job that is not done (including failed) returns HTTP 409
with `error.code: "NOT_READY"` from textbook and grading endpoints. For a
failed job, read the failure from the status endpoint and stop polling.

The response contains the verified on-disk `manifest` (chapter and section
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

## Grade a quiz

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
out-of-range answers return 400 `INVALID_ANSWERS`. Grading is stateless.

## Errors

Handled errors have `{"error":{"code":"...","retryable":false}}`
(`local-api-error.schema.json`). In addition to the job outcomes above:
404 for missing jobs/routes/quizzes, 403 for disallowed Host or Origin,
400 for invalid requests/selectors or malformed JSON, 415 for non-JSON
POSTs, 413 for oversize bodies, and 405 for incorrect methods. Unexpected
server errors return 500 `INTERNAL_ERROR` without internal paths or raw
exception text.
