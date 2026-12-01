# @study-builder/web — Study Builder GUI (PWA)

Vite + React + TypeScript PWA for the study-builder pipeline. iPad first (1194×834 landscape, 834×1194 portrait), desktop 1440×900, touch targets ≥ 44px. Visual language follows `/workspace/design/study-builder/` v2 (rust accent, Pretendard + JetBrains Mono, paper background). UI term: **학습서**.

Flow: 주제·수준 입력 → (선택) 볼트 폴더 + 읽기 전용 동의 → 생성 진행 (GET /api/jobs/:id 폴링) → 실패 시 재시도 → 학습서 읽기 (챕터 목록, 섹션별 mastery, ‘아는 내용’ 접힘, 근거 = notePath·concept·reason, 발췌 없음) → 퀴즈 채점 → 실습 보기 (시작 코드 에디터, 공개 테스트, 실행 = not_implemented).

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
- Mock: serves `src/mock/fixtures/` (synthetic outputs of the core pipeline: `msa-beginner` = no vault, `msa-backend` = synthetic vault). Two demo 학습서 are always in ‘내 학습서’. New mock jobs walk through the 7 stages (`?stageMs=900` per stage), quizzes are graded in the browser.
  - Failure/retry: tick “목 모드: 인용 검증 단계에서 실패시키기” on the form (or open with `?mockFail=1`). A topic that matches no pack fails at `request` with `UNKNOWN_TOPIC`.
  - Refresh fixtures: `npm run fixtures` (reads `/workspace/sb-demo/packages/core/demo-out`, or `SB_DEMO_OUT=...`). Only synthetic outputs — never point this at a real vault run.

## API alignment (docs/api/local-api.md, main 5243085 S10b)

Verified against the real server (`npm run study-builder -- serve --port 4317` on main 75f20e2) with `E2E_API=http npm run e2e`.

| Call | GUI sends | Server returns (handled) |
|---|---|---|
| `GET /api/packs` | – | `{packs:[{id, topics, concepts:[{id,label,aliases}]}]}` (bundle fixtures use `topicAliases`; both accepted) |
| `POST /api/jobs` | `{topic, level, vaultPath?, consent?}`; level ∈ `beginner|intermediate|advanced` | 202 `{id, status:"queued"}` |
| `GET /api/jobs/:id` | – | `{id, status: queued|running|done|failed, stage, progress 0..1, error?: {code, retryable}}` (`done` → 완료; codes mapped to Korean text) |
| `GET /api/jobs/:id/textbook` | – | 409 `NOT_READY` until done; then `{manifest, chapters:[{id,title,markdown,mastery,sections}], quizzes:[…], exercises:[…]}` |
| `POST /api/jobs/:id/quiz/:quizId/answers` | `{answers:[{itemId, selectedIndex}]}` (quizId = `quizzes[].id` = chapter id) | `{quizId, score, total, results:[{itemId, selectedIndex, correctIndex, correct, rationale}]}` |

Notes:
- The dev proxy sets `Host` to the target and strips the browser `Origin` (the server only allows no Origin or exactly `http://localhost:5173`; otherwise 403 `FORBIDDEN_ORIGIN`).
- The server accepts only the synthetic vault selector `fixtures/vault-backend-student`; other paths → 400 `INVALID_REQUEST`.
- Retry = a new `POST /api/jobs` with the same input (no retry endpoint; `retryable` is shown but does not block).
- Practice run has no endpoint yet; the client returns `not_implemented`.
- Exercise shape: bundle fixtures use `examples`/`criteria: string[]`/`hiddenSetId`/`starterFiles[].text`/`deliverable: string`; the API uses `publicExamples`/`criteria: [{description}]`/`hiddenSetId + hiddenCaseCount`/`starterFiles[].content`/`deliverable: {entry, functionName}`/`limits`. Both are normalised.

## Checks

```bash
npm run dev &                 # in another shell
npm run e2e                   # playwright-core + /usr/bin/google-chrome, mock mode
E2E_API=http npm run e2e      # against a running local API (generate → read → grade → practice, failure)
SHOTS=/workspace/design/study-builder/gui-shots npm run e2e   # also writes review screenshots there
```

`scripts/e2e.mjs` clicks through: input → progress → reading → quiz (iPad portrait), failure → retry, unknown topic, both demo 학습서 × both chapter quizzes graded (desktop), practice run → not_implemented, and asserts no visible control is under 44px.
