# Study Builder Production Migration Plan

기준일: 2026-08-09
원칙: `prototype/`은 보존하고, 실제 Production 코드는 새 `production/`에서만 만든다.

## Current Implementation Status

| Area | Status | Evidence |
|---|---|---|
| Workspace and persistence | Complete | Main `WorkspaceSession`, versioned JSON restore, missing/corrupt state tests |
| Filesystem and Explorer boundary | Complete | Main-scoped CRUD, revision checks, trash delegation, watcher tests |
| Editor and external changes | Complete | Renderer dirty/revision flow and clean-buffer watcher reload |
| Interactive terminal | Complete | Real `node-pty` workspace shell and PTY input/resize/exit tests |
| Course abstraction | Complete | Generic catalog/action runner with two structurally different course tests |
| Assistant/provider | Complete | Bounded generic context, follow-up history, SSE streaming, Main-only provider key |
| Error UX | Complete | Dismissible errors and auto-expiring success status |
| Packaging gate | Complete for Linux unpacked artifact | `package:dir` plus ASAR/native `node-pty` inspection |
| Real Electron smoke | Complete | Playwright Electron restore + PTY flow; PNG/WebM artifacts verified |
| Signing, installers, OS matrix | Pending | Requires release credentials and platform runners |

## Production Definition

Production Ready는 다음을 모두 실제 Electron artifact에서 확인한 상태다.

- 임의의 사용자가 선택한 로컬 Workspace를 재실행 후 복원하고, 이동/삭제/권한 오류를 복구 가능한 상태로 표시한다.
- Explorer가 실제 파일 시스템을 기준으로 create file/directory, rename, trash, refresh, external change를 반영한다.
- Editor가 실제 파일을 읽고 쓰며 dirty/revision/conflict를 정확히 표시하고 외부 변경으로 데이터를 덮어쓰지 않는다.
- Terminal이 선택된 Workspace cwd의 interactive PTY로 `pwd`, `ls`, `cd`, `./gradlew test`, `npm test`, `git status` 같은 사용자 입력을 처리한다. 일반 터미널에는 Course whitelist가 없다.
- Course Action의 명시적 명령만 별도 configuration으로 제한할 수 있다.
- Assistant가 자유 질문, 후속 conversation, 열린 파일/선택 영역/관련 Workspace 파일/구성/최근 terminal output/course context/history를 bounded context로 사용한다. `.env`, credential, private key, binary는 제외한다.
- Course가 Workspace/Editor/Terminal/Assistant 소유자가 아니라 configuration/data layer다.
- persistent app state, session state, transient UI state가 분리되고 재시작 복구가 Main persistence에서 일어난다.
- 오류가 safe typed result로 전달되고 retry/dismiss/recovery가 가능하다.
- clean install, unit/integration, IPC, real filesystem, real PTY, Electron E2E, restart, packaging smoke가 통과한다.

## Target Repository Layout

```text
production/
  package.json
  tsconfig*.json
  electron/
    main.ts
    preload.cts
    ipc/
    persistence/
    workspace/
    terminal/
    assistant/
    provider/
  shared/
    contracts/
    errors/
  renderer/
    app/
    workspace/
    editor/
    terminal/
    assistant/
    course/
  course/
    manifest/
    actions/
  tests/
    unit/
    integration/
    ipc/
    e2e/
    packaging/
```

No production module may import from `../prototype`. Course-specific files live under `production/course/` or external course resources and are injected into generic services through typed configuration.

## Phase 0 — Baseline / Regression Protection

### Goal

Create an independently testable `production/` package and lock the prototype baseline without changing the prototype. Establish the boundary that prevents production code from silently importing prototype implementation or course fixtures.

### Files

- `production/package.json`
- `production/README.md`
- `production/tests/production-boundary.test.mjs`
- `docs/production/PRODUCTION_AUDIT.md`
- `docs/production/PRODUCTION_PLAN.md`

### New abstraction

Only a package boundary and a Node built-in test entrypoint. No placeholder Workspace/Terminal/AI implementation is accepted as product behavior.

### Remove prototype assumption

Do not copy Spring fixtures, generated course seed, `runtime-injections.ts`, or browser memory fallback into Production.

### Migration risk

The new package can be mistaken for a runnable app before its first vertical slice exists. README and test output must state that Phase 0 is a non-runnable foundation.

### Tests

- Production package test runs without importing `prototype/`.
- Required production boundary directories and docs exist.
- `prototype` baseline remains independently verifiable with the recorded typecheck, unit, build, and Sites checks.

### Done when

`node --test production/tests`, `git diff --check`, and the prototype baseline checks pass; no `prototype/` file is modified by Phase 0.

## Phase 1 — Workspace + Persistence Normalization

### Goal

Build the first real generic Main vertical slice: user-selected Workspace grant plus durable recent-workspace metadata and typed lifecycle errors.

### Files

- `production/electron/persistence/*`
- `production/electron/workspace/workspace-session.ts`
- `production/electron/workspace/workspace-picker.ts`
- `production/electron/ipc/*`
- `production/shared/contracts/*`
- unit/integration/Electron restart tests

### New abstraction

`WorkspaceSession` owns canonical root, opaque workspace ID, lifecycle (`empty`, `ready`, `missing`, `permission-error`, `closed`). `PersistentAppState` stores only opaque metadata and validated restore input.

### Remove prototype assumption

No Spring course import; no silent restore fallback for corrupt/permission errors; no renderer absolute path.

### Migration risk

Existing recent workspace format may be present in userData. Production uses a new namespace/version and must not overwrite prototype data.

### Tests

Real temporary directories: pick, restart restore, missing root, moved root, permission failure, invalid/corrupt state, canonical/symlink escape.

### Done when

The same Main service handles an arbitrary empty Node, Python, Java, or plain-text project through Electron IPC and restores it after restart.

## Phase 2 — File System + Explorer

### Goal

Expose generic filesystem operations for files and directories under the canonical Workspace.

### Files

- `production/electron/workspace/filesystem-service.ts`
- `production/electron/workspace/path-policy.ts`
- `production/renderer/workspace/Explorer.*`
- `production/shared/contracts/workspace.*`

### New abstraction

`FileSystemService` has explicit operations: list, read, create file, create directory, write with revision, rename, trash, refresh, watch.

### Remove prototype assumption

No `.study-builder-template.json` filtering in the common explorer, no Java filename defaults, no course-specific ignore list beyond generic sensitive/binary policy.

### Migration risk

Symlink and rename races can escape the root or leave duplicate destination state. Revalidate within Main and use atomic same-directory writes.

### Tests

Real filesystem CRUD, traversal/symlink denial, external watcher create/change/remove, rename collision, stale revision, large/binary/sensitive file denial.

### Done when

A user can open and modify a normal project with no Spring marker, and every explorer action is observable in the real filesystem.

## Phase 3 — Editor

### Goal

Connect a generic text editor to real Workspace files with honest dirty and conflict state.

### Files

- `production/renderer/editor/*`
- `production/renderer/workspace/use-editor-session.*`
- IPC write contract and Electron E2E

### New abstraction

`EditorBuffer` is Renderer session state keyed by relative path; Main owns `revision` and atomic write outcome.

### Remove prototype assumption

No automatic `StudyController.java`/`NewClass.java` selection or Java-only snippets in the generic editor.

### Migration risk

Watcher event ordering can race with save. Revision checks and explicit reload/overwrite choice must be tested through the UI.

### Tests

Open/edit/save, dirty navigation guard, external clean reload, external dirty conflict, save failure, unsupported file isolation, restart selected-file restore.

### Done when

Disk content changes only after a successful explicit save and stale writes never overwrite external bytes.

## Phase 4 — Interactive Terminal

### Goal

Make the normal Terminal a real interactive shell for the current Workspace.

### Files

- `production/electron/terminal/terminal-service.ts`
- `production/electron/terminal/process-lifecycle.ts`
- `production/electron/ipc/terminal-handlers.ts`
- `production/renderer/terminal/*`

### New abstraction

`TerminalSession` owns shell executable, cwd, PTY, owner window, input, output, resize, cancel, exit and cleanup. Course actions use a separate `CourseCommandRunner` that accepts parsed configuration.

### Remove prototype assumption

Remove the common import of `course-approved-commands.ts`; never require `gradlew` for shell startup; never execute arbitrary input through `shell: true` string interpolation.

### Migration risk

Shell executable and environment differ by OS. Resolve an existing user shell, reduce inherited secrets, and test Ctrl+C, resize, EOF, exit, window close, and child cleanup per supported OS.

### Tests

Real PTY input/output for `pwd`, `printf`, `cd`, `ls`, exit, Ctrl+C, resize, cancellation, and process cleanup. One Course Action test proves configuration remains separate.

### Done when

The terminal accepts normal user input in a generic Workspace without consulting course metadata, and no process remains after close/cancel.

## Phase 5 — Course Abstraction

### Goal

Move lessons, practice units, expected files, recommended commands, templates, and completion rules into parsed course configuration.

### Files

- `production/course/manifest/*`
- `production/course/actions/*`
- `production/renderer/course/*`
- migration fixtures for two distinct sample courses

### New abstraction

`CourseCatalog` and `PracticeConfiguration` are data-only inputs. `CourseAction` references a configured command/template/expected file but calls generic Workspace/Terminal services.

### Remove prototype assumption

No `SPRING_*` imports from common persistence, no hard-coded 18-step count, test class, package name, or template ID in generic services.

### Migration risk

Progress semantics can drift during migration. Keep completion events typed and define per-course completion predicates in configuration.

### Tests

Load two structurally different courses, render both through the same shell, run course action with different commands, and prove common services never inspect course IDs.

### Done when

Adding a second normal course changes only course resources/configuration and its Course Action tests, not Workspace, Editor, Terminal, or Assistant services.

## Phase 6 — AI Assistant Conversation + Project Context

### Goal

Provide generic free-form Assistant conversations with bounded, user-visible project context and continuation.

### Files

- `production/electron/assistant/context-policy.ts`
- `production/electron/assistant/conversation-service.ts`
- `production/electron/provider/*`
- `production/renderer/assistant/*`

### New abstraction

`ConversationSession` stores request lifecycle in Main and receives explicit context selections. `ContextPolicy` uses file type/size/sensitivity/project structure, not Spring package heuristics.

### Remove prototype assumption

Remove fixed failure question as the only path, Java/Spring scoring from common context, and one-response component-only history.

### Migration risk

Context leakage and stale stream events are the primary risk. Main builds a preview snapshot, excludes sensitive files, binds request/window IDs, and revalidates before send.

### Tests

Free question, follow-up question, selected text/cursor context, generic build configuration, terminal output, secret/binary exclusion, cancellation/supersession, provider failure/retry, restart behavior.

### Done when

The same Assistant handles at least two different project shapes and never claims an unobserved test failure or mutation.

## Phase 7 — Error Handling + UX State Cleanup

### Goal

Unify safe errors, retry/dismiss behavior, and transient UI state across Home/Wiki/Workspace/Terminal/Assistant.

### Files

- `production/shared/errors/*`
- `production/renderer/app/notifications/*`
- screen hooks and lifecycle cleanup

### New abstraction

`AppError` is a discriminated union with code, safe message, retryability, recovery action, and operation ID. A single notification host owns transient success/error dismissal.

### Remove prototype assumption

No screen-local permanent error strings, silent restore errors, or optimistic success before Main commits.

### Migration risk

Over-centralizing UI state can reintroduce duplicated ownership. Keep domain/session state near its capability and centralize only notifications and operation status.

### Tests

Retry/dismiss every major failure, navigate while error exists, cancel pending operation, and verify success notices auto-dismiss without hiding errors.

### Done when

Every user-visible failure identifies cause and recovery, and route changes do not leak stale errors or success messages.

## Phase 8 — Packaging + Production Hardening

### Goal

Ship an installable production application from `production/` with reproducible package and release gates.

### Files

- `production/electron-builder.yml`
- production package lock/configuration
- `production/scripts/inspect-package.mjs`
- `production/tests/e2e/packaged.spec.ts`
- CI/release documentation

### New abstraction

Release pipeline stages: clean install → typecheck → unit/integration → real Electron E2E → build → ASAR/resource/native audit → packaged smoke → optional signing/notarization.

### Remove prototype assumption

Release commands and resources no longer target `prototype/`; no test fixture, credential, userData, prototype source, or secrets enter ASAR.

### Migration risk

Native `node-pty`, OS shell behavior, template/resource paths, and signing credentials can diverge between local and CI. Inspect the packaged artifact and run it, not just the build.

### Tests

Clean package install, native rebuild, ASAR negative scan, launch, real filesystem CRUD, real PTY, restart restore, child cleanup, and supported platform matrix.

### Done when

An external tester can install and use the production artifact without the prototype directory, and the release report names any unsigned/notarized ceiling honestly.

## Commit Sequence

Commits remain small and scoped:

1. `docs(production): add audit and migration plan`
2. `chore(production): establish independent phase-zero package`
3. `feat(workspace): add generic persistent workspace session`
4. `feat(files): connect real filesystem explorer`
5. `feat(editor): add revision-safe editor buffer`
6. `feat(terminal): add interactive workspace shell`
7. `refactor(course): move lesson behavior into configuration`
8. `feat(assistant): add generic persistent conversation context`
9. `fix(ui): unify recoverable operation errors`
10. `build(release): package production application`

Do not combine the existing dirty prototype changes with any Production commit. Do not commit secrets, userData, Workspace files, generated releases, or screenshot/video artifacts unless a specific visual baseline policy requires them.
