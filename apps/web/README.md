# @study-builder/web — Study Builder GUI (PWA)

Vite + React + TypeScript PWA for the study-builder pipeline. iPad first (1194×834 landscape, 834×1194 portrait), desktop 1440×900, touch targets ≥ 44px. Visual language follows `/workspace/design/study-builder/` v2 (rust accent, Pretendard + JetBrains Mono, paper background). UI term: **학습서**.

Flow (goorm EDU-style lesson player, Figma v3 `/workspace/design/study-builder/figma-v3/`): 주제·수준 입력 → (선택) 볼트 폴더 + 읽기 전용 동의 → 생성 진행 (폴링, 실패 시 `POST /retry`) → 목차 승인 (`/outline`, `/outline/approve`) → 레슨 (`/lesson`: 챕터마다 본문 → 퀴즈 → 실습; 커리큘럼 트리, 상단 진도·이전/다음, 퀴즈 제출 전 다음 스텝 잠금) → 지식 수준 (`/progress`). 본문의 ‘아는 내용’ 섹션은 접히고 근거는 notePath·concept·reason만 보여 준다. 뷰어 설정: 글자 크기, 글 폭(640/680/720), 라이트/다크.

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
- Mock: serves responses recorded from the real local API (`src/mock/fixtures/{packs,msa-beginner,msa-backend}.json`: outline, lesson, baseline progress and the answer key). `MockApi` simulates jobs (7 stages), failure/retry (same id), outline approval, quiz attempts and mastery in localStorage with the server's rules (`packages/core/src/service/progress.ts`). Two demo 학습서 are always in ‘내 학습서’.
  - “실패 시뮬레이션” triggers a retryable `PROVIDER_TIMEOUT` at `verification`. A topic without a pack fails at `request` with permanent `SOURCE_PACK_REQUIRED` and disables retry.
  - Refresh fixtures: run the API from a scratch copy of the repo (mock provider, synthetic vault only) and `node scripts/sync-fixtures.mjs` (`SB_API=http://127.0.0.1:4317`).

## API (docs/api/local-api.md)

| GUI | Call |
|---|---|
| 내 학습서 | `GET /api/jobs` |
| 생성 / 진행 / 재시도 | `POST /api/jobs`, `GET /api/jobs/:id`, `POST /api/jobs/:id/retry` |
| 목차 승인 | `GET /api/jobs/:id/outline`, `POST /api/jobs/:id/outline/approve` |
| 발행 승인 | `POST /api/jobs/:id/publish/approve` when the job requests publish approval |
| 레슨 | `GET /api/jobs/:id/lesson` for section content, mastery, and references. The reader also uses `/outline` for chapter mastery and older lessons, and `/api/packs` for concept labels. |
| 퀴즈 | `POST /api/jobs/:id/quiz/:quizId/answers` with one answer per item (one stored attempt; response carries `mastery`) |
| 지식 수준 | `GET /api/jobs/:id/progress` |
| 실습 실행 | `POST /api/jobs/:id/exercises/:exerciseId/run` with the current editor files. The console prints the response body. |

The dev proxy strips the browser `Origin`; the server also allows `http://localhost:5173` and `http://127.0.0.1:5173` directly. Only 409 `NOT_READY` (outline/lesson polled during generation) is an expected error.

## Checks

```bash
npm run dev &                 # in another shell
npm run e2e                   # playwright-core + /usr/bin/google-chrome, mock mode
E2E_API=http npm run e2e      # against a running local API (generate → read → grade → practice, failure)
SHOTS=/workspace/design/study-builder/gui-shots npm run e2e   # also writes review screenshots there
```

`scripts/e2e.mjs` runs the same scenario at iPad landscape, iPad portrait and desktop: generate (synthetic vault) → outline approval → content (known section folded) → quiz submitted once (asserts a single 200 answers POST and mastery in the response) → exercise run (`{"status": "not_implemented"}` in the console) → knowledge level → library → failure and retry; plus viewer settings and dark mode on desktop. It fails on any 4xx/5xx except 409 NOT_READY polls, on console errors, and on visible controls under 44px.
