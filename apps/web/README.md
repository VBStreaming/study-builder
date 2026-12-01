# @study-builder/web — Study Builder GUI (PWA)

Vite + React + TypeScript PWA for the study-builder pipeline. iPad first (1194×834 landscape, 834×1194 portrait), desktop 1440×900, touch targets ≥ 44px. Visual language follows `/workspace/design/study-builder/` v2 (rust accent, Pretendard + JetBrains Mono, paper background). UI term: **학습서**.

Flow (goorm EDU-style lesson player, Figma v3 `/workspace/design/study-builder/figma-v3/`): 주제·수준 입력 → (선택) 볼트 폴더 + 읽기 전용 동의 → 생성 (`requireOutlineApproval`·`requirePublishApproval` 둘 다 true) → `awaiting_outline_approval`이면 목차 승인 → 생성 진행 → `awaiting_publish_approval`이면 발행 전 검토 → 레슨 (`/lesson`: 챕터마다 본문 → 퀴즈 → 실습; 커리큘럼 트리, 상단 진도·이전/다음) → 지식 수준 (`/progress`). 실패하면 `error.retryable`일 때만 재시도 버튼. 본문은 `/lesson`의 `sections[]`를 그대로 그리고(섹션별 mastery 칩, 근거, 출처), ‘아는 내용’ 섹션은 접는다. 근거는 notePath·concept·reason만 보여 준다.

Open decisions live in one object, `src/lib/settings.ts` (`SETTINGS`): `quizGate` (`"submitted"`: any stored attempt opens the next step — current behaviour) and the viewer options (text size, width 640/680/720, light/dark).

## Run

```bash
cd apps/web
npm install
npm run dev          # http://127.0.0.1:5173  (auto: local API if it answers, else mock)
npm run dev:mock     # same, but forced mock (uses .env.mock if present, else see below)
npm run typecheck
npm run build && npm run preview   # production build + service worker
```

The app is a standalone package (own `package-lock.json`); it is **not** listed in the root `workspaces`, so root `npm run build` / `npm test` are unaffected.

## Mock vs local API

All API access lives in `src/api/client.ts` (`HttpApi` + `MockApi`, same `StudyApi` interface from `src/api/types.ts`).

Mode is chosen in this order:

1. URL query: `http://127.0.0.1:5173/?api=mock` or `?api=http`
2. `VITE_API_MODE=mock|http|auto` (copy `.env.example` to `.env.local`). Default `auto`.
3. `auto`: `GET /api/health` within 1.5 s → HTTP, otherwise mock.

The header badge shows the active mode (`목 데이터` / `로컬 API`).

- HTTP: the dev server proxies `/api` to `http://127.0.0.1:4317` (override with `SB_API_TARGET=http://host:port npm run dev`, or set `VITE_API_BASE` to call an absolute origin directly — the API then needs CORS).
- Mock: serves responses recorded from the real local API (`src/mock/fixtures/{packs,msa-beginner,msa-backend}.json`: outline, lesson, baseline progress and the answer key; `errors.json`: the server's error bodies and Korean messages). `MockApi` simulates jobs (7 stages), both approval gates (3/7 `curriculum`, 6/7 `assessments`), failure/retry (same id, resumes from the failed stage), quiz attempts with history (`/quiz-attempts`, per-answer `correct`), the draft (`/draft` at the publish gate), read steps and runs (`/steps/:stepId/read`, `/progress`), mastery, and run/submit validation in its own localStorage store with the server's rules. Two demo 학습서 are always in ‘내 학습서’.
  - The mock-only “실패” switch: 재시도 가능 → `PROVIDER_TIMEOUT` at `drafts` (retryable); 재시도 불가 → `UNSUPPORTED_CLAIM` at `drafts`. A topic without a pack returns 400 `SOURCE_PACK_REQUIRED` on creation. The form displays the Korean error and the library keeps its existing jobs.
  - Refresh fixtures: in a built scratch copy of the repo run `node apps/web/scripts/fault-api.mjs` (mock provider, synthetic vault only, fault flags in `/tmp/sb-fault`), then `FAULTS=/tmp/sb-fault node scripts/sync-fixtures.mjs`. Plain `serve` also works; the two failure bodies are then kept from the previous recording.

## API (docs/api/local-api.md)

| GUI | Call |
|---|---|
| 내 학습서 | `GET /api/jobs` |
| 내 학습서 칩 | `topic`, `level`, `usesVault`, `createdAt`, `status` of each job |
| 주제 입력 | `GET /api/packs`: every pack topic is a chip and an input suggestion. 400 `SOURCE_PACK_REQUIRED` from `POST /api/jobs` shows under the topic field at once and highlights the pack topics; picking one clears it. |
| 생성 / 진행 / 재시도 | `POST /api/jobs` (`requireOutlineApproval: true`, `requirePublishApproval: true`), `GET /api/jobs/:id` (`stage`, `progress`, `error`), `POST /api/jobs/:id/retry` only when `error.retryable` (409 `NOT_RETRYABLE` also hides the button) |
| 목차 승인 | `GET /api/jobs/:id/outline`, `POST /api/jobs/:id/outline/approve` (status `awaiting_outline_approval`) |
| 발행 전 검토 | status `awaiting_publish_approval`: `GET /api/jobs/:id/draft` (lesson-shaped) rendered read-only with the lesson renderers (`components/LessonView.tsx`: chapter body, quiz items without answers, exercise problem) → `POST /api/jobs/:id/publish/approve` |
| 레슨 | `GET /api/jobs/:id/lesson` only: chapter `intro` (no block when `""`), optional `objectives` as a 학습 목표 list; `#step/<stepId>` links in intro and sections open that step, an unresolved `[label](./x.md)` reads as its label; the content step's full `markdown` (published file, relative links) is not rendered, `sections[]` (markdown, mastery, evidence, references) + `/api/packs` for concept labels |
| 퀴즈 | `POST /api/jobs/:id/quiz/:quizId/answers` (whole quiz, one stored attempt, response carries `mastery`); `GET /api/jobs/:id/quiz-attempts` drives the step gate, the 시도 이력 list and, after a reload, each item's 정답/오답 mark (`answers[].correct`) |
| 읽음·완료 표시 | `POST /api/jobs/:id/steps/:stepId/read` (step id URL-encoded) when leaving a content step by any route (다음/이전, tree, links, leaving the player), once per step; on `pagehide` or a hidden tab the step on screen is sent once with `fetch` keepalive, only after `SETTINGS.exitReadMs` (10 s) visible in total — time stops while hidden (errors ignored); `GET /api/jobs/:id/progress` `readSteps` + `runs` + quiz attempts mark the tree. The browser keeps no read/run/grade records (only editor drafts and viewer settings). |
| 지식 수준 | `GET /api/jobs/:id/progress` |
| 실습 실행·제출 | `POST /api/jobs/:id/exercises/:exerciseId/run` and `/submit` with `{files:[{path,content}], stdin?}` from the editor (stdin from the console's 입력 tab). The console prints each response (or error envelope) as-is; earlier runs come from `/progress` `runs`. The problem panel shows the documented spec fields (deliverable, runtime, limits, criteria, public examples); `hiddenSetId` is never shown. |

Errors show the server's Korean `error.message`; only when it is missing does the client map `code` to its own text (`errorMessage` in `client.ts`). The dev proxy strips the browser `Origin`; the server also allows `http://localhost:5173` and `http://127.0.0.1:5173` directly.

## Checks

```bash
npm run dev &                 # in another shell
npm run e2e                   # playwright-core + /usr/bin/google-chrome, mock mode
E2E_API=http FAULTS=/tmp/sb-fault npm run e2e   # against scripts/fault-api.mjs running in a scratch copy
SHOTS=/workspace/design/study-builder/gui-shots/v5 npm run e2e   # also writes review screenshots there
```

`scripts/e2e.mjs` runs the same scenario at iPad landscape, iPad portrait and desktop: unknown topic (400 `SOURCE_PACK_REQUIRED` on the input, pick a pack topic) → create (synthetic vault, both approval flags asserted) → 목차 승인 → generation → 발행 전 검토 (`/draft`, read-only quiz, no `hiddenSetId`) → lesson (section mastery chips, evidence, references) → quiz twice (two answers POSTs, history from `/quiz-attempts`; after a reload the gate, history and per-item correctness come back from the server) → exercise run and submit (request bodies carry the editor files / stdin; both `not_implemented` responses in the console; after a reload the run history comes from `/progress`) → tree completion marks after a reload (content read via `/steps/:stepId/read`) → knowledge level → retryable failure (button, retry keeps the id, resumes to the publish gate) → non-retryable failure (no button) → library (level/vault chips); on desktop also a direct 409 `NOT_RETRYABLE`, an unknown topic (`SOURCE_PACK_REQUIRED`), viewer settings and dark mode. It fails on any unexpected 4xx/5xx, console errors, and visible controls under 44px.
