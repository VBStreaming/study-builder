# Study Builder Production Audit

기준일: 2026-08-09
대상 기준선: `main` / `244cbfb`
범위: 저장소 전체를 읽기 전용으로 조사한 `prototype/`, 루트 문서·설정·테스트·패키징 자료

이 감사는 `prototype/`을 수정하지 않고 새 `production/`으로 옮겨 갈 때 필요한 사실을 기록한다. 현재 프로토타입의 테스트 통과를 Production Ready로 간주하지 않는다.

## Current Architecture

현재 앱은 Vite React Renderer와 Electron Main/Preload를 한 `prototype/` 프로젝트에 두고 있다.

```text
Renderer (React/JSX)
  └─ src/services/*, hooks/*, screens/*
       └─ window.studyBuilder
Preload (electron/preload.cts)
  └─ 고정 IPC channel invoke + 일부 event payload 재검증
Main (electron/main.mts)
  ├─ AppRepository + JsonStore        앱 상태/위키 JSON 저장
  ├─ WorkspaceService                 picker, canonical root, CRUD, watcher
  ├─ WorkspaceTemplateService         Spring ZIP 해제
  ├─ EnvironmentService               Java/Gradle/Spring 환경 진단
  ├─ TerminalService + node-pty       command approval 또는 interactive shell
  ├─ ProviderConfigStore + SecretVault provider metadata/key
  └─ AssistantService                 context preview, provider stream, proposal
Course data
  ├─ resources/course-sources/*       원본/manifest
  ├─ generated src/course/*            Renderer 생성물
  └─ course-specific imports           repository, environment, terminal, UI에 분산
Tests
  ├─ tests/unit                      pure/service contract tests
  ├─ tests/integration                PTY/provider service tests
  ├─ tests/e2e                        real Electron Playwright tests
  └─ tests/sites-worker.test.mjs      Sites fallback contract
Packaging
  └─ electron-builder.yml             unsigned macOS dir/DMG/ZIP
```

실제 시작 경로는 `prototype/electron/main.mts:39-294`의 `createMainWindow()`이다. 이 함수가 창 생성, 저장소, Workspace, template, terminal, assistant, provider, IPC handler와 shutdown lifecycle을 직접 조립한다. Preload는 `prototype/electron/preload.cts:251-326`에서 capability별 메서드를 노출하지만 입력 타입을 `unknown`으로 받는 Renderer API를 제공한다.

## Investigated Scope

- Electron entry, BrowserWindow security, IPC registration/validation/error mapping, Preload bridge
- Main service composition and shutdown cleanup
- Workspace picker, canonical path policy, file CRUD, revision checks, rename/trash, watcher lifecycle
- Monaco editor hooks, file explorer actions, dirty/conflict state, actual filesystem adapter
- node-pty approval, interactive shell, command execution, input/resize/cancel/process cleanup
- Assistant context selection, preview token, streaming, cancellation, proposal/diff flow, provider adapters and secret vault
- Course source/manifest/generated data, practice state, template archive and environment checks
- App schema, JSON persistence, migrations/normalization, restart restore, renderer state ownership
- Unit/integration/Electron E2E/Sites tests, fixture injection, scripts, Vite/TypeScript/Electron Builder packaging
- Root README, release/privacy/development plan, prototype handoff constraints, current git status

검증한 현재 작업 트리 상태: 기존 변경은 `prototype/AGENTS.md`, `prototype/package.json`, `artifacts/`, `prototype/capture-smoke.mjs`에 있었고 보존 대상이다. 이번 감사에서는 이 파일들을 수정하지 않았다.

기준선 실행 결과:

| 명령 | 결과 |
|---|---|
| `cd prototype && npm run typecheck` | 통과 |
| `cd prototype && npm test -- --reporter=dot` | 46 files / 240 tests 통과 |
| `cd prototype && npm run test:sites` (build 전) | 4개 중 3 통과, 산출물 미존재 1 실패 |
| `cd prototype && npm run build` | 통과, course/template 생성 후 Vite/Sites 산출물 생성 |
| `cd prototype && npm run test:sites` (build 후) | 4/4 통과 |
| Electron E2E / packaged smoke | 이번 감사 턴에는 재실행하지 않음 |

## Prototype Assumptions

| Area | Problem | Location | Severity |
|---|---|---|---|
| Course coupling | 공통 AppRepository가 Spring seed, document ID, 18-step verification을 직접 import하고 진행률을 계산한다. | `prototype/electron/storage/app-repository.ts:16-26,190-220,417-446,573-663` | Critical |
| Course coupling | EnvironmentService의 template marker와 readiness가 `spring-boot-rest`, Java 21, Gradle wrapper를 고정한다. | `prototype/electron/environment/environment-service.ts:8-37,223-379` | Critical |
| Template coupling | template parser와 IPC validator가 `spring-boot-rest` 하나만 허용한다. | `prototype/electron/workspace/workspace-template.ts:20-44,232-266`; `prototype/electron/ipc/validate.ts:533-539` | High |
| Terminal coupling | course approved commands가 `Studymate` 테스트 클래스 18개와 `gradlew`를 직접 열거하며 ApprovalStore가 이를 공통 terminal에 import한다. | `prototype/electron/terminal/approval-store.ts:4-18,36-59`; `prototype/electron/terminal/course-approved-commands.ts:1-180` | Critical |
| Terminal/UI coupling | PracticeScreen은 `currentChapter.command`만 run path로 넘겨 일반 프로젝트의 임의 test/build command를 Course Action과 구분하지 않는다. | `prototype/src/practice/PracticeScreen.jsx:680-704`; `prototype/electron/ipc/register-terminal-handlers.ts:23-47` | High |
| Editor coupling | Workspace 연결 후 첫 파일 선택이 `StudyController.java` 또는 `gradlew`를 제외한 파일로 하드코딩된다. | `prototype/src/hooks/useWorkspaceEditor.js:140-149` | High |
| Explorer coupling | 새 파일 생성 기본 위치와 이름이 Java/Spring package, `com/ducami/studymate`, `.java`에 묶여 있다. | `prototype/src/hooks/useWorkspaceActions.js:3-19,57-65` | High |
| Assistant coupling | 관련 문맥 점수에 `build.gradle`, `pom.xml`, Spring `Application.java`, `src/main/java`, `src/test` 규칙이 고정되어 일반 프로젝트 문맥 선택이 아니다. | `prototype/src/practice/assistant-context.js:70-93` | High |
| Assistant context | Main AssistantService의 wiki prompt와 `wiki/<id>.md` 경로는 course/wiki 구조를 직접 가정하며 workspace 대화 모델과 분리되어 있다. | `prototype/electron/assistant/assistant-service.ts:286-335` | Medium |
| UI copy/data | practice UI가 `Studymate`, Spring Boot, chapter command를 제품 공통 UI에 직접 표시한다. | `prototype/src/practice/PracticeScreen.jsx:561-563`; `CodeWorkspace.jsx:324`; `LearningGuide.jsx:34` | Medium |
| Browser fallback | Electron이 없으면 `src/services/app-service.js:12-215`가 실제 저장소가 아닌 module-level memory seed를 제공한다. 이는 layout fallback에는 유용하지만 Production 기능 경로와 같은 backend를 사용하지 않는다. | `prototype/src/services/app-service.js:12-215` | High |
| Test-only runtime | `runtime-injections.ts`가 `NODE_ENV=test`에서 picker, trash, encryption, write failure, rename failure를 교체한다. Main runtime과 fixture path가 다르다. | `prototype/electron/runtime-injections.ts:16-145` | Critical |
| Persistence | schema와 repository에 Book/Wiki/Navigation/Practice/Workspace가 한 AppData로 섞여 있고, course normalization이 load 시 hidden migration으로 실행된다. | `prototype/electron/storage/app-schema.ts:1-286`; `app-repository.ts:237-288,676-686` | High |
| State | durable repository revision, hook model, `learning` state machine, tab session, workspace hook state가 중복 소유된다. | `prototype/src/hooks/useStudyBuilderState.js:4-123`; `StudyBuilderApp.jsx:38-143`; `useWorkspaceEditor.js:24-61` | High |
| Watcher | `WorkspaceService`는 owner와 무관하게 하나의 active watcher만 허용하고, `tree` 입력의 `maxDepth`는 service에서 전달되지 않는다. | `workspace-service.ts:146-153,215-256`; `workspace-files.ts:60-103` | Medium |
| Error handling | 최근 Workspace restore의 모든 비-ENOENT 오류가 `{ok:true,value:null}`로 바뀌어 corrupt/permission/IO 원인을 잃는다. `remember()` 저장 실패도 무시한다. | `workspace-service.ts:81-106,129-143` | High |
| Error handling | 일부 Renderer transient notice는 timer 기반이며, app-level error는 화면 이동 전까지 남을 수 있다. failure state와 success state의 소유가 화면별로 나뉜다. | `useWorkspaceEditor.js:56-61`; `StudyBuilderApp.jsx:526-528`; `TransientNotice.jsx` | Medium |
| Packaging | `electron-builder.yml`은 `identity: null`, `sign:false`로 unsigned macOS만 만들며 Windows/Linux 인증, 서명, 공증, installer update channel이 없다. | `prototype/electron-builder.yml:32-42`; `docs/release.md:39-50` | High |
| Packaging/build | Vite main chunk가 4 MB 이상이고 Monaco 관련 500 kB 경고가 있다. clean-install/package smoke의 cross-platform matrix가 없다. | `prototype/package.json:13-31`; latest observed `npm run build` output | Medium |

Course-specific data itself is allowed in `course/template/practice configuration`; the blocker is that common services import or interpret it directly. The new Production design must make a Course an input configuration, not a service dependency.

## Production Blockers

### Critical

1. Common Terminal cannot be a real general-purpose terminal while its approval store imports the Spring course command list. Interactive shell exists, but `approve/start` still require a course-shaped command tuple for non-shell actions.
2. Course-specific persistence and progress logic is embedded in `AppRepository`; a second course cannot safely define its own verification, progress, or document metadata.
3. Main runtime behavior is replaced by `NODE_ENV=test` injection, so Electron E2E does not prove the same picker, encryption, trash, or failure path a user runs.
4. The production source of truth does not exist outside `prototype/`; packaging and release scripts target the prototype package directly.

### High

1. Workspace initial selection and creation flows assume Spring/Java filenames and package paths.
2. The browser memory fallback can make Wiki features appear functional without the persistent Main repository; it is not a shared production service path.
3. Persistence has one giant course-aware schema/repository and hidden normalization rather than independent application state, course catalog, workspace session, and assistant session stores.
4. External Workspace changes, restore failures, and watcher events do not have one typed lifecycle/error model shared by Main and Renderer.
5. AI context selection uses Spring/Java heuristics and currently lacks a durable conversation/session owner in persistence; conversation is Renderer component state.
6. Release is unsigned macOS-only and has no CI clean-install/package gate or supported OS capability matrix.

### Medium

1. File tree depth and limits are fixed in several places; IPC accepts `maxDepth` but the service ignores its value.
2. `resolveWorkspacePath` and write/trash flows revalidate in multiple layers without one atomic operation contract; concurrent rename/delete races remain a design risk.
3. Provider/network error handling and UI feedback are distributed across adapters and dialogs; retry/dismiss semantics are not a single application policy.
4. Large renderer bundles and Monaco loading strategy raise startup/memory risk for installed users.

### Low

1. Existing runtime identifiers (`legacy`, `spring-wiki`) leak historical view names into the app state contract.
2. Documentation still describes the prototype as the operational package and must be redirected to `production/` after migration.
3. Existing test fixture names encode the Studymate course and will need generic workspace fixtures when Production paths are introduced.

## Architecture Problems

### Boundary ownership

- `main.mts` is a composition root, but it also owns template path selection and test runtime injection decisions.
- Preload exposes domain APIs, which is the correct direction, but uses `unknown` signatures and repeats parsing for events rather than importing one shared typed contract.
- Renderer service modules decide fallback behavior, default workspace/template IDs, and course-specific file selection. That is backend/domain responsibility.
- Course imports cross into repository, environment, terminal approval, assistant context, and renderer action hooks. This prevents deleting or replacing a course without changing common services.

### Recommended boundary rule

```text
production/main
  ApplicationComposition
  ├─ Persistence
  ├─ WorkspaceService       (generic root + filesystem policy)
  ├─ TerminalService        (generic PTY shell; no course import)
  ├─ AssistantService       (generic context/session/provider orchestration)
  ├─ ProviderService
  └─ CourseCatalog           (configuration/data only)

production/preload
  capability-specific typed bridge only

production/renderer
  UI, route state, dirty/transient state, explicit user actions

production/course
  manifest parser, lesson/practice data, expected files, Course Actions,
  recommended commands, template metadata
```

Course Action may request a command through a generic terminal capability, but the generic terminal does not know course IDs, expected test names, package names, or templates. The interactive shell path is always available once a Workspace is selected and never passes through Course approval data.

## State & Persistence Problems

Separate these categories:

| Category | Current owner | Production owner |
|---|---|---|
| Persistent app state | AppData fields plus renderer hooks | versioned repository: navigation, library, preferences, recent workspace metadata |
| Course data | seed imports and generated JS | immutable CourseCatalog loaded from manifest/configuration |
| Workspace session | `WorkspaceService.grant` + hook state + AppData metadata | Main WorkspaceSession with opaque ID, canonical root, lifecycle status; Renderer receives metadata only |
| Editor session | hook `file`, `dirty`, `conflict` | Renderer buffer keyed by file; Main owns revision/save conflict contract |
| Terminal session | Main PTY map plus PracticeScreen command state | Main TerminalSession per window/workspace; Renderer owns only output viewport and input UI |
| Assistant session | preview/request Main maps and component `messages` | Main request lifecycle + Renderer conversation display; optional bounded persisted conversation only after explicit product decision |
| Transient UI | mixed hooks/App-level state | Renderer only, with a shared dismissible notification model |

The first migration must not copy absolute Workspace paths into Renderer state or persist secrets/transcripts. Workspace restore reads and validates the path in Main; missing/moved roots become a typed recoverable state.

## Error Handling Problems

- `restore()` converts every malformed or inaccessible recent-workspace file into an apparently successful empty value. Users cannot distinguish “never selected” from “permission denied” or “corrupt state”.
- `remember()` silently discards persistence failure, so a successful pick can fail to restore without a visible reason.
- Renderer catches generic `Error` and often maps it to a screen-local Korean string, so retry and dismiss behavior varies.
- Course Action and generic terminal results are not clearly separated in the UI contract; a failed course command may be mistaken for a generic terminal failure.
- AI stream supersession/cancel is handled by owner/request maps, while messages live in a hook. Navigation and restart behavior therefore depends on cleanup timing rather than a single lifecycle owner.

Production error contract: boundary errors are typed, public-safe, retryable is explicit, state-changing operations commit UI state only after Main confirms success, and every persistent error exposes retry/dismiss or a clear recovery action.

## Test Coverage Problems

What exists and is useful:

- Unit coverage for path policy, schema, IPC validators, provider parsing, terminal lifecycle, watcher, and learning state.
- Integration coverage using a fake PTY and local provider fixtures.
- Electron E2E coverage for current course flows, persistence, workspace CRUD, assistant streaming, and packaged macOS smoke.
- Sites contract tests and a production build artifact check.

What is not yet Production evidence:

- Tests are concentrated around the Spring/Studymate fixture and prove the prototype's course behavior, not arbitrary normal projects.
- `runtime-injections.ts` changes Main dependencies under `NODE_ENV=test`; fixture launches do not exercise the native picker, native trash, or real encryption decision.
- There is no new-package clean install or production-path Electron E2E because `production/` did not exist at audit start.
- General terminal behavior (`pwd`, `ls`, `cd`, `npm test`, arbitrary project command) is not covered through the user-facing terminal path.
- No matrix proves Workspace restore after moved/deleted directory, permission failure, watcher recreation after directory replacement, or process cleanup on every supported OS.
- No packaging smoke exists for the future production package or signed/notarized release.

Required test split for Production: pure unit, Main service integration against real temporary filesystem, IPC contract, real Electron E2E with the same production composition, real PTY input/output, restart/persistence, and packaged smoke. Test fixtures may inject narrow adapters, but `NODE_ENV=test` must not select a different product path.

## Packaging / Release Problems

- `prototype/package.json` is both prototype and release package; no production package/version boundary exists.
- `package:mac` explicitly disables signing and `electron-builder.yml` sets a null identity. This is an internal artifact, not an installable public release.
- Only macOS current-architecture behavior is certified. Windows/Linux are documented as unsupported rather than capability-tested.
- There is no release CI pipeline that starts from clean install, rebuilds native `node-pty`, builds the new production package, inspects ASAR/resources, and launches the packaged app.
- Course assets are bundled by direct Spring archive path from `main.mts`, which makes a second course or user-provided course impossible without code changes.
- Existing Sites build scripts are part of the prototype handoff and should not be copied into the desktop production package unless the production product still requires that deployment surface.

## Recommended Architecture

1. Create `production/` as the only new application package. Do not import `prototype/src` or `prototype/electron` at runtime; migrate behavior by bounded domain slice.
2. Define shared typed contracts in `production/shared/` for result/error, workspace IDs/relative paths, terminal sessions, assistant events, and app lifecycle events.
3. Keep Electron Main as the only owner of filesystem, PTY, provider network calls, secret storage, and persistence.
4. Make Preload a minimal typed capability bridge. Renderer gets opaque IDs and safe metadata, never absolute paths, Node/Electron objects, raw IPC, API keys, or provider response bodies.
5. Implement generic Workspace/FileSystem first: picker, canonical root, symlink/traversal policy, file tree, CRUD, revision conflict, trash, watcher lifecycle. It must accept arbitrary normal projects and text files.
6. Implement generic Editor and interactive Terminal independently. Course Actions are separate configuration-driven requests that call these capabilities.
7. Represent Course as parsed manifest/configuration: lessons, practice units, expected files, recommended commands, template metadata, completion rules. No common service imports a specific course.
8. Implement Assistant around a generic conversation request: current file, selection/cursor, related files from generic project structure, build configuration, bounded terminal output, course context, and history. Sensitive files remain excluded at Main boundary.
9. Add persistent app state and restart recovery only after ownership is explicit. Schema migration is visible, versioned, and testable.
10. Package from `production/`, with clean install, native rebuild, ASAR/resource audit, unsigned internal smoke first, and signing/notarization as a separate release gate.

## Migration Plan

Detailed phase gates are in [`PRODUCTION_PLAN.md`](./PRODUCTION_PLAN.md). The migration is intentionally additive: existing prototype behavior remains available for comparison while `production/` gains one complete vertical slice at a time.
