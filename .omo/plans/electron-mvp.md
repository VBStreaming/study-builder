# electron-mvp - Work Plan

## TL;DR (For humans)

**What you'll get:** The existing Study Builder React prototype becomes a local macOS Electron application without losing its Figma-aligned Home, Wiki, and Learning Mode experience. Wiki content, application state, a user-selected project, text editing, approved test execution, and a user-configured OpenAI-compatible assistant work locally and survive restarts.

**Why this approach:** The proven React/CSS prototype remains the renderer, while a small Electron main/preload boundary owns every privileged operation. Versioned JSON is sufficient for the MVP data model; filesystem, terminal, secrets, and provider traffic stay outside the renderer and are exposed only through validated capability-specific calls.

**What it will NOT do:** It will not add accounts, cloud sync, autonomous commands or file edits, a plugin system, a full IDE/LSP/debugger, auto-update infrastructure, or signed/notarized cross-platform releases.

**Effort:** XL
**Risk:** High - local filesystem writes, native PTY packaging, secret storage, and AI streaming all cross security or data-loss boundaries.
**Decisions to sanity-check:** macOS-first unsigned local packaging; versioned atomic JSON instead of SQLite; Monaco for the explicit code-editor requirement; `node-pty` for one approved argv-based process at a time; OpenAI-compatible chat-completions streaming as the only provider protocol.

Your next move: run the required high-accuracy review, then execute in a separate worker session only after both review lanes approve.

---

> TL;DR (machine): XL/high-risk 7-phase plan preserving the current React/Figma surface while adding a secure Electron shell, local persistence, workspace/editor/PTY capabilities, scoped AI streaming, automated desktop QA, and macOS packaging.

## Scope

### Must have

- Preserve the current React 19/Vite renderer, CSS tokens, Korean copy, Home/Wiki/Learning information architecture, Figma node semantics, shared book/page/practice state, resizable panels, and the file tree at 1440px, 1280px, and 1024px.
- Make the approved `.omo` plan and its byte-identical `docs/development-plan.md` copy the first documentation-only commit, then capture the pre-existing untracked design/prototype/reference tree in a distinct baseline import commit before functional changes.
- Add a macOS-first Electron application with a TypeScript main process, sandbox-compatible preload, `contextIsolation: true`, `nodeIntegration: false`, renderer sandboxing, restrictive navigation/window/CSP rules, and no raw Electron/Node object exposed to React.
- Define a typed, capability-specific `window.studyBuilder` API. Every request must validate sender, argument count/type/length/enums, filesystem scope, and state transitions in main before side effects.
- Use a stable result envelope: `{ ok: true, value }` or `{ ok: false, error: { code, message, retryable } }`. Allowed error codes are `INVALID_INPUT`, `CANCELLED`, `PERMISSION_DENIED`, `NOT_FOUND`, `CONFLICT`, `IO_ERROR`, `PROCESS_ERROR`, `PROVIDER_ERROR`, and `UNAVAILABLE`; renderer-visible errors must never contain stacks, secrets, raw provider bodies, or unrestricted host paths.
- Store application data as schema-versioned, atomically replaced JSON under `app.getPath("userData")/study-builder/`, with a last-known-good backup and deterministic corrupt-file recovery. Store provider metadata separately and store its key only as a `safeStorage` encrypted blob; if OS encryption is unavailable, refuse persistence and keep the key in memory for that process.
- Let the user grant one workspace through the native directory picker. Use a canonical real path as the grant, accept only workspace-relative paths, reject absolute/traversal/NUL paths and symlink escapes, skip binary/sensitive/generated directories, cap reads/writes, and detect external-change conflicts before saving.
- Replace the mock file tree/editor with the selected workspace tree and Monaco text editing while retaining the current light visual hierarchy, modified indicators, keyboard access, and 1024px file-tree rule.
- Replace the fake timeout terminal with `node-pty`/xterm. Execute only the exact executable-plus-argv tuple shown in `CommandApproval`, with no shell interpolation, selected-workspace cwd, a reduced environment, one process per window, resize/cancel/exit handling, and explicit approval on every run.
- Support one OpenAI-compatible `/chat/completions` streaming adapter. Validate endpoint/model/key, allow HTTPS or loopback HTTP only, keep network traffic and authorization in main, parse SSE incrementally, support cancellation/timeouts, and normalize provider errors.
- Build assistant context only from user-visible page/step metadata, the selected text file, and the latest bounded terminal result. Show the included context before sending; exclude binary, oversized, secret-named, ignored, or outside-workspace files. The assistant may explain or propose a bounded replacement; only the user-confirmed Figma Diff Review may copy it into the dirty editor buffer, and only a second normal conflict-safe editor Save may write it to disk. The assistant itself never invokes terminal/file-write capabilities.
- Keep command approval, assistant proposals, editor saves, and Save-to-Wiki preview as separate explicit approval boundaries. Mode switches, panel changes, process completion, and assistant cancellation must preserve unrelated state.
- Add TDD unit/integration coverage plus real Electron Playwright scenarios for restart recovery, denied paths, write conflicts, PTY failure/cancel, provider failure/cancel, approval enforcement, and renderer security.
- Preserve the existing Sites worker/build artifacts and four `node:test` checks. Add deterministic desktop build/package scripts and an unsigned macOS `dir`/DMG/ZIP build whose contents include main/preload/client/native PTY assets but exclude tests, audit media, source secrets, and local user data.
- Update runnable project documentation and the accepted-debt section to match the shipped state, then remove only obsolete mock/runtime paths proven unused.

### Must NOT have (guardrails, anti-slop, scope boundaries)

- Do not rewrite the renderer, introduce a router/state framework, replace the current design system, paste generated Figma/Tailwind code, or make Figma the only interactive artifact.
- Do not change or remove `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, `tests/sites-worker.test.mjs`, or the existing meaning of `npm run build` as the Sites-compatible build.
- Do not commit `node_modules/`, `dist/`, `release/`, Playwright output, `.omo/evidence/`, provider keys, local user data, temporary workspaces, or generated package artifacts.
- Do not expose `ipcRenderer`, `ipcMain`, `shell`, `fs`, `child_process`, `process`, generic `send`/`invoke`, arbitrary channels, or a generic filesystem/command API to the renderer.
- Do not use `webSecurity: false`, `allowRunningInsecureContent`, remote content in BrowserWindow, `shell: true`, command-string interpolation, unrestricted inherited environment variables, or renderer-originated absolute paths.
- Do not follow workspace symlinks, edit binary/oversized/secret files, silently overwrite a file changed on disk, write outside the granted workspace, or persist an API key in plaintext/logs/JSON.
- Do not let AI automatically run a command, write/apply a patch, choose additional context, or bypass `CommandApproval`, editor save confirmation/conflict handling, `LearningDiffView`, or `SaveToWikiPreview`.
- Do not add SQLite, an ORM, a backend server, accounts, cloud sync, collaboration, payments, API-key issuance, telemetry, update server, plugin marketplace, mobile targets, LSP/debugger/Git GUI, multi-provider abstraction, or cross-platform release certification.
- Do not claim signed/notarized distribution; the MVP produces unsigned local macOS artifacts and documents that ceiling.
- Do not resolve the 1024px handoff contradiction by hiding the file tree: the newer durable decision in `design.md` and `prototype/AGENTS.md` wins.

## Verification strategy

> Zero human intervention - all verification is agent-executed.

- Test decision: TDD with Vitest in a Node environment for pure/main/preload/services, the existing `node:test` Sites suite for its unchanged contract, and Playwright's Electron API for real-shell flows. Each task adds its smallest failing test first and commits implementation plus its tests together.
- Required aggregate commands from `prototype/`: `npm ci`, `npm run typecheck`, `npm run test`, `npm run test:sites`, `npm run build`, `npm run build:desktop`, `npm run test:e2e`, `npm run package:dir`, and `npm run package:mac`.
- Security negatives are first-class: untrusted IPC sender, malformed payload, traversal, symlink escape, oversized/binary/secret file, stale write, unapproved PTY launch, unsafe provider URL, unavailable `safeStorage`, malformed SSE, cancellation, and renderer access to Node/Electron globals must all be exercised.
- Real UI evidence must be captured from Electron, not a browser-only preview, at 1440×900, 1280×800, and 1024×768. The file tree, approval states, focus path, Korean status text, and visible error/success treatments are binary assertions.
- Evidence: `<attemptDir>/task-<N>-<slug>.<ext>` — under ulw-loop, `<attemptDir>` is `currentAttemptDir` from `omo ulw-loop status --json` (`.omo/evidence/ulw/<session>/<goalId>/a<attempt>`); outside ulw-loop use `.omo/evidence/`.

### Authoritative preload API contract

`window.studyBuilder` exposes exactly the methods/events below and nothing else. Every method uses `ipcRenderer.invoke` through its fixed channel and resolves to `IpcResult<T>`; it never throws a main-process exception into React. Main validates the top-level object with an exact-key allowlist, the sender's main frame/origin, the state prerequisite, and every bound before touching a service. IDs match `^[A-Za-z0-9_-]{1,64}$`; user-visible names are 1-80 Unicode characters; titles are 1-200; every relative path is 1-1024 characters and contains neither NUL nor an absolute/drive/UNC prefix, with exactly one exception: `workspace.tree({ relativePath: "" })` means list the granted workspace root. `file.read`, `file.write`, `assistant.preview`, proposal paths, and non-root `workspace.tree` paths always require 1-1024 characters. Text files are at most 2 MiB; a tree is at most 20 levels/10,000 entries; prompts are at most 16,000 characters; terminal dimensions are 20-400 columns and 5-200 rows; provider URLs are at most 2,048 characters; models are 1-200; API keys are at most 8,192; and revision numbers are non-negative safe integers.

| Preload member | Fixed IPC channel | Payload | Success value | State prerequisite | Allowed failures / cancellation |
| --- | --- | --- | --- | --- | --- |
| `appState.get()` | `sb:app-state:get` | none | `{ revision, state }` | app ready | `IO_ERROR`, `UNAVAILABLE` |
| `appState.update(input)` | `sb:app-state:update` | `{ expectedRevision, patch }`; patch keys limited to screen/book/page/mode/step/workspace/file/run/layout | `{ revision, state }` | loaded revision | `INVALID_INPUT`, `CONFLICT`, `IO_ERROR` |
| `wiki.list(input)` | `sb:wiki:list` | `{ bookId }` | document summaries | app ready | `INVALID_INPUT`, `NOT_FOUND`, `IO_ERROR` |
| `wiki.get(input)` | `sb:wiki:get` | `{ documentId }` | `{ revision, document }` | document exists | `INVALID_INPUT`, `NOT_FOUND`, `IO_ERROR` |
| `wiki.create(input)` | `sb:wiki:create` | `{ bookId, title, blocks }`; at most 500 blocks/1 MiB document | `{ revision, document }` | selected book exists | `INVALID_INPUT`, `NOT_FOUND`, `IO_ERROR` |
| `wiki.update(input)` | `sb:wiki:update` | `{ documentId, expectedRevision, title, blocks }` | `{ revision, document }` | loaded document revision | `INVALID_INPUT`, `NOT_FOUND`, `CONFLICT`, `IO_ERROR` |
| `wiki.remove(input)` | `sb:wiki:remove` | `{ documentId, expectedRevision, confirmed: true }` | `{ documentId }` | loaded document; explicit delete confirmation | `INVALID_INPUT`, `NOT_FOUND`, `CONFLICT`, `IO_ERROR` |
| `wiki.savePracticeNote(input)` | `sb:wiki:save-practice-note` | `{ documentId, expectedRevision, anchorId, note, runSummary }`; note/run summary each <=64 KiB | `{ revision, document }` | Save-to-Wiki preview confirmed | `INVALID_INPUT`, `NOT_FOUND`, `CONFLICT`, `IO_ERROR` |
| `workspace.pick()` | `sb:workspace:pick` | none | grant metadata or `null` | no dirty-buffer/process/stream transition in progress | dialog cancel is success-with-`null`; otherwise `IO_ERROR` |
| `workspace.tree(input)` | `sb:workspace:tree` | `{ relativePath, maxDepth: 20 }`; `relativePath` is `""` only for the grant root, otherwise 1-1024 | bounded tree entries | canonical workspace grant | `INVALID_INPUT`, `PERMISSION_DENIED`, `NOT_FOUND`, `IO_ERROR` |
| `file.read(input)` | `sb:file:read` | `{ relativePath }`; path is always 1-1024, never empty | `{ relativePath, content, revision }` | canonical workspace grant | `INVALID_INPUT`, `PERMISSION_DENIED`, `NOT_FOUND`, `IO_ERROR` |
| `file.write(input)` | `sb:file:write` | `{ relativePath, content, expectedRevision, confirmed: true }`; path is always 1-1024, never empty | `{ relativePath, revision }` | dirty editor plus explicit Save confirmation | `INVALID_INPUT`, `PERMISSION_DENIED`, `NOT_FOUND`, `CONFLICT`, `IO_ERROR` |
| `terminal.approve(input)` | `sb:terminal:approve` | `{ commandId, display, executable, args }`; args <=32, each <=1,024 | `{ approvalToken, expiresAt }` | selected workspace; no active PTY; CommandApproval confirmed | `INVALID_INPUT`, `PERMISSION_DENIED`, `CONFLICT` |
| `terminal.start(input)` | `sb:terminal:start` | `{ approvalToken, cols, rows }` | `{ sessionId }` | matching unexpired one-use approval | `INVALID_INPUT`, `PERMISSION_DENIED`, `CONFLICT`, `PROCESS_ERROR` |
| `terminal.resize(input)` | `sb:terminal:resize` | `{ sessionId, cols, rows }` | `{ sessionId }` | active owned session | `INVALID_INPUT`, `NOT_FOUND`, `PROCESS_ERROR` |
| `terminal.cancel(input)` | `sb:terminal:cancel` | `{ sessionId }` | `{ sessionId, stopped }` | owned session or already ended | idempotent; `INVALID_INPUT`, `PROCESS_ERROR` |
| `terminal.onData(listener)` | `sb:terminal:data` | fixed event `{ sessionId, chunk }`; chunk <=64 KiB | unsubscribe function | listener filters owned session ID | unsubscribe removes only that callback; no replay after unsubscribe |
| `terminal.onExit(listener)` | `sb:terminal:exit` | fixed event `{ sessionId, exitCode, signal, summary }`; summary <=64 KiB | unsubscribe function | listener filters owned session ID | exactly one terminal event; unsubscribe removes only that callback |
| `provider.list()` | `sb:provider:list` | none | metadata list with `hasKey`/`maskedKey`, never key bytes | app ready | `IO_ERROR`, `UNAVAILABLE` |
| `provider.save(input)` | `sb:provider:save` | `{ id?, name, type: "openai-compatible", baseUrl, model, apiKey?, persistKey, sessionOnlyConfirmed }` | redacted metadata | add/edit form confirmed; session-only confirmation if encryption unavailable | `INVALID_INPUT`, `CONFLICT`, `IO_ERROR`, `UNAVAILABLE` |
| `provider.test(input)` | `sb:provider:test` | `{ providerId, requestId }` | `{ requestId, latencyMs, model }` | saved provider with usable key | `INVALID_INPUT`, `NOT_FOUND`, `PROVIDER_ERROR`, `UNAVAILABLE`; 15s timeout |
| `provider.cancelTest(input)` | `sb:provider:cancel-test` | `{ requestId }` | `{ requestId, cancelled }` | owned in-flight test or already ended | idempotent; `INVALID_INPUT` |
| `provider.setDefault(input)` | `sb:provider:set-default` | `{ providerId }` | redacted metadata | saved provider | `INVALID_INPUT`, `NOT_FOUND`, `IO_ERROR` |
| `provider.remove(input)` | `sb:provider:remove` | `{ providerId, confirmed: true }` | `{ providerId }` | delete confirmation; replacement default selected when needed | `INVALID_INPUT`, `NOT_FOUND`, `CONFLICT`, `IO_ERROR` |
| `provider.replaceKey(input)` | `sb:provider:replace-key` | `{ providerId, apiKey, persistKey, sessionOnlyConfirmed }` | redacted metadata | replace-key confirmation | `INVALID_INPUT`, `NOT_FOUND`, `IO_ERROR`, `UNAVAILABLE` |
| `provider.clearKey(input)` | `sb:provider:clear-key` | `{ providerId, confirmed: true }` | redacted metadata with `hasKey: false` | clear-key confirmation | `INVALID_INPUT`, `NOT_FOUND`, `IO_ERROR` |
| `assistant.preview(input)` | `sb:assistant:preview` | `{ relativePath, prompt }`; path is always 1-1024, never empty | `{ previewToken, expiresAt, manifest, byteCount }` | selected supported text file and latest bounded run state | `INVALID_INPUT`, `PERMISSION_DENIED`, `NOT_FOUND`, `UNAVAILABLE` |
| `assistant.start(input)` | `sb:assistant:start` | `{ previewToken, requestId }` | `{ requestId }` | unchanged context snapshot; default provider/key; context confirmation | `INVALID_INPUT`, `PERMISSION_DENIED`, `CONFLICT`, `PROVIDER_ERROR`, `UNAVAILABLE` |
| `assistant.cancel(input)` | `sb:assistant:cancel` | `{ requestId }` | `{ requestId, cancelled }` | owned request or already ended | idempotent; `INVALID_INPUT` |
| `assistant.onChunk(listener)` | `sb:assistant:chunk` | fixed event `{ requestId, sequence, text }`; chunk <=64 KiB, total <=2 MiB | unsubscribe function | listener filters owned request ID and monotonic sequence | unsubscribe removes only that callback; late/duplicate chunks ignored |
| `assistant.onEnd(listener)` | `sb:assistant:end` | fixed event `{ requestId, outcome, proposal? }`; proposal `{ relativePath, baseRevision, replacement }` <=2 MiB and path is always 1-1024, never empty | unsubscribe function | owned request | exactly one `completed|cancelled|failed` event; unsubscribe removes only that callback |

Authoritative error mapping: malformed type/unknown field/empty path outside the single `workspace.tree` root exception/absolute/NUL/over-bound input is `INVALID_INPUT` (`retryable: false`); syntactically valid traversal, symlink escape, outside-grant, ignored/secret path, sender/origin, or missing approval is `PERMISSION_DENIED` (`false`); missing owned resource is `NOT_FOUND` (`false`); stale revision, active-resource collision, or changed preview is `CONFLICT` (`true`); user cancellation is `CANCELLED` (`true`) except the explicitly idempotent/null contracts above; filesystem faults are `IO_ERROR` (`true`); PTY faults are `PROCESS_ERROR` (`true`); provider HTTP/network/protocol faults are `PROVIDER_ERROR` (`true` only for timeout/429/5xx/network); unavailable OS encryption/config/native capability is `UNAVAILABLE` (`false`). Public messages are fixed Korean copy per code, while diagnostic cause/stack/raw body/path/key remains main-only. Event subscriptions are registered once in preload, filter by the owning window and request/session ID, and return a synchronous idempotent unsubscribe; app/window teardown unsubscribes all callbacks and cancels every owned request/process.

## Execution strategy

### Parallel execution waves

> The first three waves are intentionally serial provenance gates: the plan commit must precede the baseline import, and the baseline import must precede dependency/tooling changes. Main implementation waves target independent files; the security-sensitive integration tail remains serial where real dependencies require it.

Wave 1 (documentation gate):
- Task 1: commit exactly the canonical `.omo` plan and byte-identical `docs/development-plan.md`.

Wave 2 (baseline gate, after Wave 1):
- Task 2: import the pre-existing untracked baseline without generated/runtime files.

Wave 3 (toolchain gate, after Wave 2):
- Task 3: add the minimal Electron/TypeScript/test toolchain and scripts.

Wave 4 (four independent foundations, after Wave 3):
- Task 4: typed IPC contract, validators, and safe error model.
- Task 6: versioned atomic application storage.
- Task 8: canonical workspace permission/path policy.
- Task 11: provider vault and OpenAI-compatible streaming primitives.

Wave 5 (desktop composition gate, after Wave 4):
- Task 5: hardened Electron main window, sandboxed preload, and domain-handler composition; depends [4].

Wave 6 (four capability integrations, after their foundations):
- Task 7: persisted books/wiki/app-state renderer integration; depends [4, 5, 6].
- Task 9: real workspace tree and Monaco editor; depends [4, 5, 8].
- Task 10: approved PTY terminal; depends [4, 5, 8].
- Task 12: scoped contextual assistant; depends [4, 5, 8, 11].

Wave 7 (cross-surface state machine):
- Task 13: unify approval boundaries and durable navigation/state; depends [7, 9, 10, 12].

Wave 8 (real desktop flow):
- Task 14: complete real-Electron end-to-end and recovery QA; depends [13].

Wave 9 (parallel release gates):
- Task 15: Figma-aligned visual/accessibility QA; depends [13, 14].
- Task 16: macOS packaging and packaged-app smoke; depends [5, 10, 11, 14].

Wave 10 (parallel handoff cleanup, after release gates):
- Task 17: operator/developer/security documentation; depends [15, 16].
- Task 18: remove stale mocks and run the full regression matrix; depends [15, 16].

Critical path: Task 1 -> Task 2 -> Task 3 -> Task 4 -> Task 5 -> Task 7 -> Task 13 -> Task 14 -> Task 16 -> Task 18

### Dependency matrix

| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1 | none | 2 | none |
| 2 | 1 | 3 | none |
| 3 | 2 | 4, 6, 8, 11 | none |
| 4 | 3 | 5, 7, 9, 10, 12 | 6, 8, 11 |
| 5 | 4 | 7, 9, 10, 12, 16 | none |
| 6 | 3 | 7 | 4, 5, 8, 11 |
| 7 | 4, 5, 6 | 13 | 9, 10, 12 |
| 8 | 3 | 9, 10, 12 | 4, 5, 6, 11 |
| 9 | 4, 5, 8 | 13 | 7, 10, 12 |
| 10 | 4, 5, 8 | 13, 16 | 7, 9, 12 |
| 11 | 3 | 12, 16 | 4, 5, 6, 8 |
| 12 | 4, 5, 8, 11 | 13 | 7, 9, 10 |
| 13 | 7, 9, 10, 12 | 14, 15 | none |
| 14 | 13 | 15, 16 | none |
| 15 | 13, 14 | 17, 18 | 16 |
| 16 | 5, 10, 11, 14 | 17, 18 | 15 |
| 17 | 15, 16 | final verification | 18 |
| 18 | 15, 16 | final verification | 17 |

## Todos

> Implementation + Test = ONE todo. Never separate.

### Phase 1 of 7 - Provenance, baseline, and toolchain

- [x] 1. Commit both approved plan artifacts as the documentation-only first commit

  What to do: Verify the live Omo checklist and Korean repository-facing plan are complete, then stage and commit exactly those two complementary planning artifacts. Record the pre-commit `git status --short` as evidence so the later baseline task can distinguish pre-existing untracked product/reference files from planning artifacts.

  Must NOT do: Do not stage `.omo/drafts/`, `.omo/evidence/`, `.figma-state/`, `audit*/`, `design*.md`, `prototype/`, `research/`, `untitled.md`, or any product/source file in this commit. Do not clean, reset, or delete the dirty worktree.

  Parallelization: Can parallel: NO | Wave 1 | Blocks: [2] | Blocked by: []

  References (executor has NO interview context - be exhaustive):
  - Source plan: `.omo/plans/electron-mvp.md` - canonical Omo execution plan.
  - Required documentation plan: `docs/development-plan.md` - Korean repository-facing plan with the same decisions and phases.
  - Git state: `.omo/drafts/electron-mvp.md:58-79` - records that all product/design trees predate implementation and the documentation-only plan commit must lead.
  - Guardrail: `prototype/AGENTS.md:13-19` - product decisions that must remain untouched by this provenance commit.

  Acceptance criteria (agent-executable only):
  - [x] `test -s .omo/plans/electron-mvp.md`, `test -s docs/development-plan.md`, `rg -q '^# Study Builder Electron MVP 개발 계획$' docs/development-plan.md`, and `git diff --check -- .omo/plans/electron-mvp.md docs/development-plan.md` all exit 0.
  - [x] After commit, `git diff-tree --no-commit-id --name-only -r HEAD | sort` prints exactly two lines: `.omo/plans/electron-mvp.md` and `docs/development-plan.md`.
  - [x] `git status --short` still lists the pre-existing product/reference trees as untracked and no tracked product file is modified.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: documentation-only commit contains exactly both plan artifacts
    Tool:     bash
    Steps:    Run `test -s .omo/plans/electron-mvp.md && test -s docs/development-plan.md && rg -q '^# Study Builder Electron MVP 개발 계획$' docs/development-plan.md && git show --format=fuller --stat HEAD && git diff-tree --no-commit-id --name-only -r HEAD | sort | tee <attemptDir>/task-1-plan-only.txt`.
    Expected: The sorted name list is exactly `.omo/plans/electron-mvp.md` and `docs/development-plan.md`; both complementary planning artifacts are non-empty and the repository-facing document has its Korean title; commit subject is exactly `docs: add Electron MVP development plan`.
    Evidence: <attemptDir>/task-1-plan-only.txt

  Scenario: accidental baseline staging is rejected before commit
    Tool:     bash
    Steps:    Run `test "$(git diff --cached --name-only | wc -l | tr -d ' ')" = "2" && test "$(git diff --cached --name-only | sort)" = "$(printf '.omo/plans/electron-mvp.md\ndocs/development-plan.md')"` before committing; if it fails, unstage only the unintended paths and rerun.
    Expected: The guard exits 0; no product/design/reference path is staged.
    Evidence: <attemptDir>/task-1-plan-only-error.txt
  ```

  Commit: YES | Message: `docs: add Electron MVP development plan` | Files: [`.omo/plans/electron-mvp.md`, `docs/development-plan.md`]

- [ ] 2. Import the existing prototype and design evidence as a clean baseline

  What to do: Add a root `.gitignore` that excludes `node_modules/`, `dist/`, `release/`, Playwright output, logs, local env/secrets, OS files, `.omo/drafts/`, `.omo/evidence/`, and the existing root scratch path `/untitled.md`. Stage the existing source/reference baseline: `.figma-state/`, `audit/`, `audit-alignment/`, `design.md`, `design-qa.md`, `prototype/` excluding ignored output, and `research/`. Preserve the current zero-byte untracked `untitled.md` in place; it belongs to the user and must not be removed or committed. Run the existing build/Sites tests, then create a distinct baseline commit before Electron changes.

  Must NOT do: Do not include `prototype/node_modules/`, `prototype/dist/`, `.omo/evidence/`, future Electron changes, credentials, generated packages, or unrelated machine files. Do not rewrite the prototype to make baseline checks pass.

  Parallelization: Can parallel: NO | Wave 2 | Blocks: [3] | Blocked by: [1]

  References (executor has NO interview context - be exhaustive):
  - Package: `prototype/package.json:6-23` - current scripts and dependency baseline.
  - Sites contract: `prototype/AGENTS.md:3-9` - required local preview and build outputs.
  - Test: `prototype/tests/sites-worker.test.mjs:1-68` - four existing baseline checks.
  - Worker: `prototype/worker/index.js:1-14` and `prototype/scripts/prepare-sites-build.mjs:1-21` - must enter history unchanged.
  - Visual registry: `.figma-state/study-builder-learning-v1.json:1-121` and `research/learning-mode/handoff.md:84-90` - evidence assets belong to the baseline, not later functional commits.

  Acceptance criteria (agent-executable only):
  - [ ] From `prototype/`, `npm run build && npm run test:sites` exits 0 and produces `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.
  - [ ] `git show --name-status --format= HEAD` for the baseline commit contains only `.gitignore` and the enumerated baseline paths.
  - [ ] `git ls-tree -r --name-only HEAD | rg '(^|/)(node_modules|dist|release|playwright-report|test-results)(/|$)|\\.env($|\\.)|\\.omo/evidence/'` returns no matches.
  - [ ] `test -e untitled.md && test ! -s untitled.md && git check-ignore -q untitled.md` exits 0, proving the user scratch file remains intact but outside the baseline commit; `git status --short --untracked-files=all` has no unexplained untracked product/reference path.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: imported baseline builds and keeps the Sites handoff
    Tool:     bash
    Steps:    Run `cd prototype && npm ci && npm run build && npm run test:sites`, then save stdout/stderr.
    Expected: Vite build succeeds; all four Sites tests pass; the three required dist artifacts exist.
    Evidence: <attemptDir>/task-2-baseline.txt

  Scenario: generated and secret paths cannot enter the baseline
    Tool:     bash
    Steps:    Run `git ls-tree -r --name-only HEAD | rg '(^|/)(node_modules|dist|release|playwright-report|test-results)(/|$)|(^|/)\\.env($|\\.)|\\.omo/evidence/'`.
    Expected: `rg` exits 1 with no output; no ignored runtime/generated/secret path is committed.
    Evidence: <attemptDir>/task-2-baseline-error.txt
  ```

  Commit: YES | Message: `chore(baseline): import Study Builder prototype and design evidence` | Files: [`.gitignore`, `.figma-state/**`, `audit/**`, `audit-alignment/**`, `design.md`, `design-qa.md`, `prototype/**`, `research/**`]

- [ ] 3. Add the minimum desktop, typecheck, and test toolchain without breaking Sites

  What to do: Update `prototype/package.json` and lockfile to add Electron, TypeScript, Vitest, `@playwright/test`, Electron Builder, Monaco, xterm, and `node-pty` at current mutually supported stable versions, then replace every direct dependency range with the exact resolved version recorded in `package-lock.json`. Add `tsconfig.json`, `tsconfig.electron.json`, `vitest.config.mjs`, and `playwright.config.mjs`. Preserve `npm run build` and `test:sites`; add explicit `typecheck`, `test`, `build:desktop`, `dev:desktop`, `test:e2e`, `package:dir`, and `package:mac` scripts. Use a small Node orchestration script for desktop dev startup rather than another concurrency dependency. Pin the verified workspace runtime `22.23.1` in `.nvmrc` and `>=22.23.1 <23` in `engines.node`, and make native-module rebuild part of install/package verification.

  Must NOT do: Do not replace Vite, switch package manager, add an Electron framework/scaffold, rename `build`, remove Sites dependencies, or migrate untouched renderer JSX to TypeScript.

  Parallelization: Can parallel: NO | Wave 3 | Blocks: [4, 6, 8, 11] | Blocked by: [2]

  References (executor has NO interview context - be exhaustive):
  - Package pattern: `prototype/package.json:1-24` - npm/Vite/React baseline and scripts to extend.
  - Vite output: `prototype/vite.config.mjs:4-18` - keep `dist/client` and current dev settings.
  - Renderer entry: `prototype/src/main.jsx:1-24` - untouched Vite renderer entry.
  - Sites invariant: `prototype/AGENTS.md:9` - build and test commands that must continue to pass.
  - External: `https://vitest.dev/guide/` - Vite-compatible unit test runner and file conventions.
  - External: `https://playwright.dev/docs/api/class-electron` - real Electron launch API.
  - External: `https://www.electron.build/docs/configuration/` - supported packaging configuration.

  Acceptance criteria (agent-executable only):
  - [ ] `cd prototype && npm ci && npm run typecheck && npm run test && npm run test:sites && npm run build` exits 0.
  - [ ] `npm ls electron typescript vitest @playwright/test electron-builder monaco-editor @monaco-editor/react @xterm/xterm node-pty` exits 0 with one resolved version of each direct dependency.
  - [ ] `npm run build` still prepares the three Sites artifacts and does not invoke Electron packaging.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: clean install supports both browser and desktop lanes
    Tool:     bash
    Steps:    Run `cd prototype && npm ci && npm run typecheck && npm run test && npm run test:sites && npm run build` from a clean dependency install and capture the log.
    Expected: Every command exits 0; four Sites tests run; no desktop package is produced by `npm run build`.
    Evidence: <attemptDir>/task-3-toolchain.txt

  Scenario: lockfile drift or missing native dependency is detected
    Tool:     bash
    Steps:    Run `cd prototype && npm ci --ignore-scripts && npm ls electron typescript vitest @playwright/test electron-builder monaco-editor @monaco-editor/react @xterm/xterm node-pty`.
    Expected: The command exits 0 only when package.json and package-lock.json agree and every required package resolves; any mismatch fails the task.
    Evidence: <attemptDir>/task-3-toolchain-error.txt
  ```

  Commit: YES | Message: `build(desktop): add Electron TypeScript and test toolchain` | Files: [`prototype/package.json`, `prototype/package-lock.json`, `prototype/.nvmrc`, `prototype/tsconfig.json`, `prototype/tsconfig.electron.json`, `prototype/vitest.config.mjs`, `prototype/playwright.config.mjs`, `prototype/scripts/dev-electron.mjs`]

### Phase 2 of 7 - Electron shell and trust boundary

- [ ] 4. Define typed IPC capabilities, validation, and safe errors

  What to do: Create `electron/ipc/contracts.cts` as the executable single source for every row, literal channel, field, bound, prerequisite, error, cancellation rule, event filter, and unsubscribe semantic in this plan's **Authoritative preload API contract** table. Define `IpcResult<T>`, public error codes, and the exact `window.studyBuilder` shape from that table. Create pure validation/error helpers that reject extra/missing fields, absolute or NUL-containing paths, invalid IDs/enums/dimensions/limits, overlong strings, unsafe URLs, and unknown error objects. Fixed event channels carry an owned request/session ID and preload returns a synchronous idempotent unsubscribe.

  Must NOT do: Do not expose generic `send`, `invoke`, arbitrary channels, Electron event objects, exceptions/stacks, or a catch-all filesystem/process method. Do not add a schema library for these small fixed contracts.

  Parallelization: Can parallel: YES | Wave 4 | Blocks: [5, 7, 9, 10, 12] | Blocked by: [3]

  References (executor has NO interview context - be exhaustive):
  - State names: `research/learning-mode/handoff.md:10-19` - durable mode/run/agent states to type without merging wiki/edit toggles.
  - Existing runtime states: `prototype/src/practice/PracticeScreen.jsx:17-36` and `prototype/src/practice/PracticeScreen.jsx:52-70` - preserve UI semantics while moving effects behind capabilities.
  - Approval UI: `prototype/src/practice/CodeWorkspace.jsx:56-71` and `prototype/src/practice/AgentPanel.jsx:26-47` - contracts must keep preview/approval distinct from effects.
  - External: `https://www.electronjs.org/docs/latest/api/ipc-main` - `handle`/`invoke` behavior and error serialization limitation.
  - External: `https://www.electronjs.org/docs/latest/api/context-bridge` - expose one narrow wrapper per capability, never raw `ipcRenderer`.

  Acceptance criteria (agent-executable only):
  - [ ] `npm run test -- tests/unit/ipc-contracts.test.ts` exits 0 and table-driven tests assert every public method/event, exact channel literal, payload/result field, numeric bound, prerequisite error, cancellation behavior, event ownership/ordering, and unsubscribe behavior in the authoritative table.
  - [ ] Invalid payload table tests cover unknown fields, wrong primitives, invalid enums, out-of-range PTY sizes, unsafe URL schemes, NUL/absolute/traversal paths, and over-limit strings.
  - [ ] `rg 'ipcRenderer|ipcMain|child_process|node-pty|node:fs' prototype/src` returns no matches outside the type-only global declaration.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: valid capability payloads normalize deterministically
    Tool:     bash
    Steps:    Run `cd prototype && npx vitest run tests/unit/ipc-contracts.test.ts -t "accepts valid capability payloads"`.
    Expected: All valid payload assertions pass and return the declared normalized values/result envelope.
    Evidence: <attemptDir>/task-4-ipc-contracts.txt

  Scenario: malformed or oversized IPC input is rejected safely
    Tool:     bash
    Steps:    Run `cd prototype && npx vitest run tests/unit/ipc-contracts.test.ts -t "rejects malformed payloads without leaking internals"`.
    Expected: Every case returns `INVALID_INPUT`; serialized output has no stack, secret, or raw host path.
    Evidence: <attemptDir>/task-4-ipc-contracts-error.txt
  ```

  Commit: YES | Message: `feat(ipc): define narrow validated desktop capabilities` | Files: [`prototype/electron/ipc/contracts.cts`, `prototype/electron/ipc/validate.ts`, `prototype/electron/ipc/errors.ts`, `prototype/src/electron-api.d.ts`, `prototype/tests/unit/ipc-contracts.test.ts`]

- [ ] 5. Create the hardened Electron main window and sandboxed preload

  What to do: Add `electron/main.mts`, `electron/preload.cts`, `electron/ipc/register-handlers.ts`, and `electron/ipc/security.ts`. In main, create one BrowserWindow after `app.whenReady()`, load only the localhost Vite URL supplied by the controlled dev script or the packaged `dist/client/index.html`, enforce a single instance, deny new windows/navigation/downloads, validate the main frame and expected origin on every IPC event, and dispose services on window/app shutdown. Set `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, a fixed preload path, and no deprecated remote module. Preload exposes only `window.studyBuilder` wrapper functions from Task 4. Add a restrictive CSP that permits Vite loopback/WebSocket only for local development and never provider endpoints.

  Must NOT do: Do not load remote application content, accept an arbitrary dev URL, open external URLs automatically, disable web security, enable Node in renderer, expose raw Electron objects, or keep handlers/listeners after a window closes.

  Parallelization: Can parallel: NO | Wave 5 | Blocks: [7, 9, 10, 12, 16] | Blocked by: [4]

  References (executor has NO interview context - be exhaustive):
  - HTML entry: `prototype/index.html` and `prototype/src/main.jsx:6-24` - renderer remains Vite/React.
  - Current dev config: `prototype/vite.config.mjs:11-18` - controlled local server that desktop dev orchestration starts.
  - App shell: `prototype/src/StudyBuilderApp.jsx:10-58` - Electron wraps this surface rather than replacing it.
  - External: `https://www.electronjs.org/docs/latest/tutorial/security` - security checklist, navigation/window and IPC sender validation.
  - External: `https://www.electronjs.org/docs/latest/api/browser-window` - BrowserWindow lifecycle/webPreferences.
  - External: `https://www.electronjs.org/docs/latest/api/context-bridge` - isolated preload exposure.

  Acceptance criteria (agent-executable only):
  - [ ] `npm run typecheck && npm run build:desktop` exits 0 and produces `dist/electron/main.mjs`, a sandbox-loadable preload `.cjs`, and `dist/client/index.html`.
  - [ ] `npx vitest run tests/unit/electron-security.test.ts` asserts the exact BrowserWindow preferences, allowed origin/main-frame checks, fixed channel registration, listener cleanup, and normalized failures.
  - [ ] A real Electron smoke asserts `window.process`, `window.require`, and `window.electron` are `undefined`, `window.studyBuilder` contains only the declared methods, and `window.open("https://example.com")` creates no window.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: hardened Electron shell loads the existing renderer
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/shell.spec.ts -g "loads the Study Builder shell with isolation"`; the test launches `_electron`, awaits the first window, and evaluates globals/webPreferences through the app process.
    Expected: Home renders; isolation/sandbox/security assertions pass; only the typed API is present.
    Evidence: <attemptDir>/task-5-shell.txt

  Scenario: untrusted origin/frame and popup navigation are denied
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/shell.spec.ts -g "rejects untrusted sender and navigation"`.
    Expected: forged subframe/untrusted-origin calls return `PERMISSION_DENIED`; popup/navigation is blocked; the main window remains on the app origin.
    Evidence: <attemptDir>/task-5-shell-error.txt
  ```

  Commit: YES | Message: `feat(desktop): add isolated Electron shell and preload` | Files: [`prototype/electron/main.mts`, `prototype/electron/preload.cts`, `prototype/electron/ipc/register-handlers.ts`, `prototype/electron/ipc/security.ts`, `prototype/electron/services/create-services.ts`, `prototype/index.html`, `prototype/tests/unit/electron-security.test.ts`, `prototype/tests/unit/ipc-registration.test.ts`, `prototype/tests/e2e/shell.spec.ts`]

### Phase 3 of 7 - Local application data and restart recovery

- [ ] 6. Implement schema-versioned atomic application storage

  What to do: Add a main-only JSON store under `app.getPath("userData")/study-builder/`. Define schema version 1 for books, wiki documents/notes, recent learning entries, current book/page/mode/practice step, selected workspace metadata, selected file, latest bounded run summary, and panel layout. Validate on read; write UTF-8 to a same-directory unique temp file, flush/close, rotate the previous valid file to `.bak`, then rename atomically. Serialize writes through one promise chain. On missing data, seed from the current Spring/economics prototype content; on invalid primary, preserve it with a timestamped `.corrupt` suffix and recover the validated backup or seed. Expose dependency injection for the userData root/clock so tests never touch real user data.

  Must NOT do: Do not use cwd/resources/localStorage as the source of truth, add SQLite/ORM, silently discard a corrupt file, perform concurrent blind writes, or store secrets/terminal transcripts/full workspace content in app state.

  Parallelization: Can parallel: YES | Wave 4 | Blocks: [7] | Blocked by: [3]

  References (executor has NO interview context - be exhaustive):
  - Current volatile state: `prototype/src/StudyBuilderApp.jsx:10-12` and `prototype/src/practice/PracticeScreen.jsx:17-27`.
  - Seed wiki seam: `prototype/src/wiki/SpringWikiScreen.jsx:115-189` and `prototype/src/practice/practiceData.js:1-46`.
  - State continuity: `prototype/AGENTS.md:19` and `research/learning-mode/handoff.md:10-19`.
  - External: `https://www.electronjs.org/docs/latest/api/app#appgetpathname` - canonical per-user `userData` location.
  - External: `https://nodejs.org/api/fs.html#fspromisesrenameoldpath-newpath` - same-filesystem rename used for atomic replacement.

  Acceptance criteria (agent-executable only):
  - [ ] `npx vitest run tests/unit/json-store.test.ts` passes first-run seed, update, restart reload, serialized concurrent writes, backup rotation, corrupt-primary recovery, corrupt-primary-and-backup seed recovery, and no-real-userData assertions.
  - [ ] Every persisted document has `schemaVersion: 1`; unknown schema versions return `UNAVAILABLE` without overwriting the file.
  - [ ] No persisted fixture contains `apiKey`, `Authorization`, unbounded terminal output, or workspace file content.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: data survives a new repository instance
    Tool:     bash
    Steps:    Run `cd prototype && npx vitest run tests/unit/json-store.test.ts -t "persists atomically and reloads after restart"`.
    Expected: The second instance reads the exact saved note/navigation/layout state and no temp file remains.
    Evidence: <attemptDir>/task-6-json-store.txt

  Scenario: corrupt primary data is preserved and recovered
    Tool:     bash
    Steps:    Run `cd prototype && npx vitest run tests/unit/json-store.test.ts -t "preserves corrupt primary and restores last-known-good data"`.
    Expected: A `.corrupt-*` artifact contains the bad bytes; validated backup data is loaded; no silent overwrite occurs.
    Evidence: <attemptDir>/task-6-json-store-error.txt
  ```

  Commit: YES | Message: `feat(storage): persist versioned app data atomically` | Files: [`prototype/electron/storage/app-schema.ts`, `prototype/electron/storage/json-store.ts`, `prototype/electron/storage/seed-data.ts`, `prototype/tests/unit/json-store.test.ts`]

- [ ] 7. Replace volatile books, wiki notes, and app state with persisted repositories

  What to do: Build main-only repositories over Task 6 and register the Task 4 IPC methods. Add a small renderer adapter/hook that loads app state before rendering, persists only successful state transitions, and keeps optimistic UI recoverable on errors. Convert the `savedNote` boolean into a stable note record linked to book/page/practice/run IDs. Persist Home/Wiki/Learning navigation, current practice step, resizable layout, and bounded run summary; preserve existing screen names and Korean copy. Keep Sites/browser preview usable by providing an in-memory adapter when `window.studyBuilder` is absent.

  Must NOT do: Do not add Redux/router/context framework, persist transient dialog/stream/PTY handles, erase data after a failed write, or make browser-only preview depend on Electron.

  Parallelization: Can parallel: YES | Wave 6 | Blocks: [13] | Blocked by: [4, 5, 6]

  References (executor has NO interview context - be exhaustive):
  - App flow: `prototype/src/StudyBuilderApp.jsx:10-58` - preserve screen transitions.
  - Practice state: `prototype/src/practice/PracticeScreen.jsx:17-36` - split durable from transient state.
  - Wiki note render: `prototype/src/wiki/SpringWikiScreen.jsx:163-169`.
  - Preview boundary: `prototype/src/practice/SaveToWikiPreview.jsx:10-58`.
  - Shared-state rule: `prototype/AGENTS.md:13-19`.
  - Prior output: `prototype/electron/storage/app-schema.ts`, `prototype/electron/ipc/contracts.cts` - Task 6/4 contracts.

  Acceptance criteria (agent-executable only):
  - [ ] Unit/component tests prove first load, save-to-wiki preview cancel, approved note save, write failure rollback, and browser in-memory fallback.
  - [ ] A real Electron restart returns to the same book/page/mode/practice step/layout and shows the saved note exactly once.
  - [ ] `npm run build && npm run test:sites` remains green with no `window.studyBuilder` available.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: approved note and navigation survive Electron restart
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/persistence.spec.ts -g "restores approved wiki note and learning position"`.
    Expected: After app relaunch with the same temporary userData, the saved note is visible once and the prior mode/step/layout are restored.
    Evidence: <attemptDir>/task-7-persisted-ui.txt

  Scenario: cancelled preview or failed write changes nothing
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/persistence.spec.ts -g "keeps prior state when note save is cancelled or fails"`.
    Expected: Cancel causes zero persisted mutation; injected write failure displays a normalized error and old state remains after restart.
    Evidence: <attemptDir>/task-7-persisted-ui-error.txt
  ```

  Commit: YES | Message: `feat(wiki): persist books notes and learning position` | Files: [`prototype/electron/storage/app-repository.ts`, `prototype/src/services/app-service.js`, `prototype/src/hooks/useStudyBuilderState.js`, `prototype/src/StudyBuilderApp.jsx`, `prototype/src/home/**`, `prototype/src/wiki/SpringWikiScreen.jsx`, `prototype/src/practice/PracticeScreen.jsx`, `prototype/src/practice/SaveToWikiPreview.jsx`, `prototype/tests/unit/app-repository.test.ts`, `prototype/tests/e2e/persistence.spec.ts`]

### Phase 4 of 7 - Workspace, editor, and approved terminal

- [ ] 8. Implement the workspace grant and canonical path policy

  What to do: Add a native directory-picker service and pure path guard. A successful pick stores only a display name and canonical root grant in app state. Normalize separators; allow `relativePath: ""` only for `workspace.tree` root listing; require 1-1024 characters for every non-root tree path and every file/assistant/proposal path; reject absolute/drive/UNC/NUL/traversal input; walk components with `lstat`; and require the final `realpath` to remain inside the granted root. Treat symlinks as non-traversable entries. Define ignored names (`.git`, `node_modules`, `dist`, `build`, `.gradle`, `target`, hidden secret files), supported text extensions, 2 MiB per-file read/write cap, 10,000 tree-entry cap, and 128 KiB AI-context total cap. Return cancellation as `{ ok: true, value: null }`.

  Must NOT do: Do not accept a renderer absolute path, persist security-scoped bookmarks outside macOS needs, follow symlinks, show secret files, grant multiple roots, or use a broad OS permission prompt.

  Parallelization: Can parallel: YES | Wave 4 | Blocks: [9, 10, 12] | Blocked by: [3]

  References (executor has NO interview context - be exhaustive):
  - Prototype file tree: `prototype/src/practice/ProjectFileTree.jsx:9-46`.
  - Mock file identifiers: `prototype/src/practice/practiceData.js:9-19`.
  - UI path rule: `design.md:117-127` and `design.md:185-196`.
  - External: `https://www.electronjs.org/docs/latest/api/dialog` - main-process directory picker and cancellation contract.
  - External: `https://nodejs.org/api/fs.html#fspromiseslstatpath-options` and `https://nodejs.org/api/fs.html#fspromisesrealpathpath-options` - symlink and canonical containment checks.

  Acceptance criteria (agent-executable only):
  - [ ] `npx vitest run tests/unit/workspace-policy.test.ts` covers valid nested paths plus POSIX/Windows absolute paths, `..`, encoded-looking segments, NUL, sibling-prefix collision, symlink file/dir escape, missing component, hidden secret, ignored/generated path, and size/entry caps.
  - [ ] Picker cancellation returns success-with-null; picker/service errors return normalized results without revealing unrestricted paths.
  - [ ] The canonical grant is established only by main from the dialog result, never from a renderer-supplied root.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: selected temporary workspace grants safe relative files
    Tool:     bash
    Steps:    Run `cd prototype && npx vitest run tests/unit/workspace-policy.test.ts -t "grants canonical root and accepts contained text paths"`.
    Expected: Contained supported text files resolve under the canonical root; ignored entries are omitted.
    Evidence: <attemptDir>/task-8-workspace-policy.txt

  Scenario: traversal and symlink escapes are denied
    Tool:     bash
    Steps:    Run `cd prototype && npx vitest run tests/unit/workspace-policy.test.ts -t "rejects traversal absolute and symlink escape paths"`.
    Expected: Every attempt returns `PERMISSION_DENIED`; the outside target is never opened or modified.
    Evidence: <attemptDir>/task-8-workspace-policy-error.txt
  ```

  Commit: YES | Message: `feat(workspace): enforce canonical local folder grants` | Files: [`prototype/electron/workspace/workspace-policy.ts`, `prototype/electron/workspace/workspace-picker.ts`, `prototype/tests/unit/workspace-policy.test.ts`]

- [ ] 9. Replace the mock file tree and code frame with safe workspace editing

  What to do: Add main filesystem capabilities for bounded tree listing, UTF-8 text reads, and atomic writes. A read returns content plus a revision token derived from canonical path metadata/content hash; save requires the prior token and returns `CONFLICT` if the file changed externally. Write through a same-directory temp file, preserve existing mode where possible, and never overwrite on validation or rename failure. Replace `practiceData.fileTree`/`CodeEditor` with the real tree and a Monaco light editor while preserving current layout, tab, line/problem/modified affordances, title tooltips, keyboard focus, and 1024px tree visibility. Keep unsaved content when panels/modes change; ask before switching away from a modified file.

  Must NOT do: Do not implement create/rename/delete, multi-root, binary editor, autosave, watcher service, Git status, LSP, arbitrary encoding, or silent conflict overwrite.

  Parallelization: Can parallel: YES | Wave 6 | Blocks: [13] | Blocked by: [4, 5, 8]

  References (executor has NO interview context - be exhaustive):
  - File-tree component: `prototype/src/practice/ProjectFileTree.jsx:9-46`.
  - Code-frame component: `prototype/src/practice/CodeWorkspace.jsx:20-54`.
  - Layout ownership: `prototype/src/practice/PracticeScreen.jsx:29-42` and `prototype/src/practice/PracticeScreen.jsx:113-138`.
  - Durable layout: `design.md:65-70`, `design.md:117-132`, and `prototype/AGENTS.md:17-18`.
  - Prior output: `prototype/electron/workspace/workspace-policy.ts` and `prototype/electron/ipc/contracts.cts`.

  Acceptance criteria (agent-executable only):
  - [ ] Unit tests cover stable sorted tree output, ignored/symlink entries, UTF-8/size rejection, successful revisioned save, external-change conflict, and atomic-write failure without data loss.
  - [ ] Electron UI can select a stubbed temporary workspace, expand folders, open a Java file in Monaco, edit/save it, and clear the modified marker only after main confirms the write.
  - [ ] At 1024×768, `.project-file-tree` is visible and at least 168px wide while navigation is a rail and guide is compact.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: user opens edits and safely saves a workspace file
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/workspace-editor.spec.ts -g "opens edits and saves a revisioned text file"`.
    Expected: The selected Java file appears in Monaco; edit sets `M`; save updates the temp file and clears `M` after success.
    Evidence: <attemptDir>/task-9-workspace-editor.png

  Scenario: external file change blocks overwrite
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/workspace-editor.spec.ts -g "reports conflict without overwriting an external change"`.
    Expected: Save returns/displays `CONFLICT`; disk retains the externally changed bytes; editor retains the user's unsaved text.
    Evidence: <attemptDir>/task-9-workspace-editor-error.png
  ```

  Commit: YES | Message: `feat(editor): connect workspace tree and conflict-safe editing` | Files: [`prototype/electron/workspace/workspace-service.ts`, `prototype/src/services/workspace-service.js`, `prototype/src/practice/ProjectFileTree.jsx`, `prototype/src/practice/CodeWorkspace.jsx`, `prototype/src/practice/practice-editor.css`, `prototype/src/practice/practice-guide-tree.css`, `prototype/tests/unit/workspace-service.test.ts`, `prototype/tests/e2e/workspace-editor.spec.ts`]

- [ ] 10. Replace the fake test timeout with an approved PTY terminal

  What to do: Model the practice command as `{ commandId, display, executable, args }`, preserving `./gradlew test --tests PostControllerTest`. For this MVP, `executable` must be exactly the workspace-root regular non-symlink file `gradlew`; PATH executables and every other executable are forbidden. `args` must exactly equal `["test", "--tests", "PostControllerTest"]`, with no empty item and the Task-4 count/length caps. `CommandApproval` displays the exact tuple and creates a cryptographically random 32-byte base64url, one-use token bound to window ID, canonical workspace root, command ID, executable, args, and a 60-second TTL. Main consumes it atomically once and starts `node-pty` with executable `<workspace>/gradlew`, no shell/string interpolation, cwd equal to the canonical workspace root, one active session per window, initial/default 120×30, and Task-4 resize bounds 20-400×5-200. Construct the child environment from only `PATH`, `HOME`, `TMPDIR`, `LANG`, `LC_ALL`, `JAVA_HOME`, `TERM=xterm-256color`, and `COLORTERM=truecolor` when the source value is present; never forward any other variable. Emit chunks of at most 64 KiB and retain a 1 MiB tail ring plus a 64 KiB persisted run summary, dropping oldest complete UTF-8 code points and setting `truncated: true` when capped. Cancel sends SIGINT, waits 2 seconds, sends SIGTERM, waits 2 seconds, then SIGKILL; exit/window/app close clears timers/listeners/token/session exactly once. Derive `running/failed/passed` from real process exit, not timers or output text.

  Must NOT do: Do not search or execute from PATH, open a general/login shell, allow any executable other than the granted root `gradlew`, accept an AI-originated/free-form command string or different args, reuse/extend approval tokens, inherit any non-allowlisted environment variable/provider secret, run outside the workspace, run concurrently, infer success from output text, or auto-run/re-run.

  Parallelization: Can parallel: YES | Wave 6 | Blocks: [13, 16] | Blocked by: [4, 5, 8]

  References (executor has NO interview context - be exhaustive):
  - Current command: `prototype/src/practice/practiceData.js:43-46`.
  - Approval anatomy: `prototype/src/practice/CodeWorkspace.jsx:56-71`.
  - Fake runtime to remove: `prototype/src/practice/PracticeScreen.jsx:44-60` and `prototype/src/practice/CodeWorkspace.jsx:74-115`.
  - Approval boundary: `research/learning-mode/handoff.md:50-55`.
  - External: `https://nodejs.org/api/child_process.html` - no-shell executable-plus-argv principle and abort/timeout behavior.
  - External: `https://github.com/microsoft/node-pty` - PTY spawn/resize/data/exit and native build requirements.

  Acceptance criteria (agent-executable only):
  - [ ] Unit/integration tests run a deterministic fixture command through PTY and cover exact `gradlew`/argv enforcement, PATH-executable denial, output ordering/chunk/ring truncation, zero/nonzero exit, 20/400/5/200 resize edges and out-of-range rejection, SIGINT→SIGTERM→SIGKILL cancellation timing, duplicate session, 60-second token expiry/reuse/mismatch, exact environment allowlist, and cleanup.
  - [ ] `rg 'setTimeout|BUILD SUCCESSFUL' prototype/src/practice/PracticeScreen.jsx` finds no fake completion logic.
  - [ ] Real Electron UI never starts a PTY before the exact approval button is activated and shows real exit-derived Korean success/failure state.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: exact approved argv runs once and reports its real exit
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/terminal.spec.ts -g "runs one approved command and reports real output"` against a temp executable fixture.
    Expected: No process exists before approval; after approval xterm shows fixture output; exit 0 produces `통과`; the token cannot run again.
    Evidence: <attemptDir>/task-10-terminal.png

  Scenario: unapproved or mismatched command is blocked and cancel cleans up
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/terminal.spec.ts -g "blocks mismatched approval and cancels active PTY"`.
    Expected: Mismatched argv returns `PERMISSION_DENIED` without spawn; cancel terminates the fixture, reports cancellation, and leaves no active PTY/listener.
    Evidence: <attemptDir>/task-10-terminal-error.png
  ```

  Commit: YES | Message: `feat(terminal): run explicitly approved workspace commands` | Files: [`prototype/electron/terminal/approval-store.ts`, `prototype/electron/terminal/terminal-service.ts`, `prototype/src/services/terminal-service.js`, `prototype/src/practice/CodeWorkspace.jsx`, `prototype/src/practice/PracticeScreen.jsx`, `prototype/src/practice/practiceData.js`, `prototype/src/practice/practice-editor.css`, `prototype/tests/integration/terminal-service.test.ts`, `prototype/tests/e2e/terminal.spec.ts`]

### Phase 5 of 7 - Provider vault and contextual assistant

- [ ] 11. Add Provider Settings UI, encrypted profiles, and a cancellable OpenAI-compatible stream

  What to do: Implement provider metadata validation plus a secret vault and an Electron-backed `ProviderSettingsDialog`. The dialog owns a profile list and add/edit form with exactly provider name, fixed type `OpenAI 호환`, base URL, model, masked key state, and replace/clear-key actions. It exposes explicit `추가`, `저장`, `연결 테스트`, `기본값으로 설정`, and confirmed `삭제` actions; raw keys never return to the renderer after submission. Permit only HTTPS endpoints or HTTP loopback hosts, reject credentials/query/fragment in the base URL, and normalize exactly one `/v1` base. Persist multiple redacted profiles and one default provider. Encrypt/decrypt each profile key through `safeStorage`; when unavailable, disable persistent-key save and require an explicit `이 세션에서만 사용` confirmation before holding the key in main-process memory. Implement main-process `fetch` to `/chat/completions` with `stream: true`, AbortController timeout/cancel, bounded SSE parsing, terminal done/error events, and safe error mapping. Register the exact Task-4 provider channels and expose them only through `src/services/provider-service.js`. Tests use a local fake server and injected safeStorage; no external API call is required.

  Must NOT do: Do not call a provider from renderer, reveal a stored key beyond a fixed mask/`hasKey`, log request credentials/body/key, accept `file:` or non-loopback HTTP, add another provider type/OAuth, depend on OpenAI's SDK, assume `response_format`, retry non-idempotently, or persist plaintext when encryption is unavailable.

  Parallelization: Can parallel: YES | Wave 4 | Blocks: [12, 16] | Blocked by: [3]

  References (executor has NO interview context - be exhaustive):
  - Agent boundary: `prototype/src/practice/AgentPanel.jsx:73-134`.
  - Context state: `research/learning-mode/handoff.md:14-19`.
  - External: `https://www.electronjs.org/docs/latest/api/safe-storage` - OS-backed string encryption and availability.
  - External: `https://www.electronjs.org/docs/latest/api/app#appgetpathname` - metadata/blob location under userData.
  - External: `https://platform.openai.com/docs/api-reference/chat/create` - OpenAI-compatible chat-completions request/stream baseline.
  - External: `https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events#event_stream_format` - SSE framing rules.

  Acceptance criteria (agent-executable only):
  - [ ] Unit/component tests cover add/edit/save/list/default/delete, masked key, replace/clear key, exact form/IPC field allowlists, endpoint normalization, unsafe schemes/hosts/userinfo/query rejection, metadata-without-secret persistence, encrypted blob round-trip, encryption unavailable, missing/corrupt blob, and key redaction.
  - [ ] Fake-server tests cover split UTF-8/SSE chunks, comments/multi-line data, `[DONE]`, 401/429/500, malformed JSON, oversized stream, timeout, user cancel, and exactly one terminal event.
  - [ ] A real Electron test configures a profile through the dialog, tests it, makes it default, restarts with only redacted metadata visible, replaces then clears the key, and deletes the profile; an encryption-unavailable test can proceed only after the session-only confirmation and proves no key file/JSON entry exists.
  - [ ] `rg -i 'api.?key|authorization' prototype/electron prototype/src` finds no literal secret value/test fixture outside explicitly redacted test data.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: encrypted key drives a bounded local streaming response
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && EVIDENCE_DIR=<attemptDir> npx playwright test tests/e2e/provider-settings.spec.ts -g "adds tests defaults replaces clears and deletes an encrypted provider"`; the spec writes its screenshot and redacted fake-server receipt.
    Expected: Every named UI action succeeds; only masked key state returns; restart preserves metadata/default; fake server receives normalized configuration; replace/clear/delete update both metadata and encrypted blob.
    Evidence: <attemptDir>/task-11-provider-settings.png

  Scenario: unsafe endpoint, unavailable encryption, and provider failure stay safe
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && EVIDENCE_DIR=<attemptDir> npx playwright test tests/e2e/provider-settings.spec.ts -g "rejects unsafe settings and requires session-only confirmation"`.
    Expected: Unsafe URL or unknown provider form/IPC field is `INVALID_INPUT`; encryption-unavailable persistent save is `UNAVAILABLE`; session-only use requires explicit confirmation and creates no key file; provider errors contain no key/raw body/stack.
    Evidence: <attemptDir>/task-11-provider-settings-error.png
  ```

  Commit: YES | Message: `feat(provider): secure OpenAI-compatible provider settings` | Files: [`prototype/electron/provider/provider-config.ts`, `prototype/electron/provider/secret-vault.ts`, `prototype/electron/provider/sse-parser.ts`, `prototype/electron/provider/openai-compatible.ts`, `prototype/electron/ipc/register-provider-handlers.ts`, `prototype/src/services/provider-service.js`, `prototype/src/settings/ProviderSettingsDialog.jsx`, `prototype/src/settings/provider-settings.css`, `prototype/src/practice/PracticeHeader.jsx`, `prototype/tests/unit/provider-config.test.ts`, `prototype/tests/integration/openai-compatible.test.ts`, `prototype/tests/e2e/provider-settings.spec.ts`]

- [ ] 12. Connect a scoped assistant without autonomous effects

  What to do: Add a main context builder and renderer assistant adapter. The UI must show a context preview containing the current page/step, selected relative file name/content byte count, and latest bounded terminal summary before sending. Main re-reads and validates the selected file through Task 8, excludes secret names, binary/unsupported/oversized files, caps total context at 128 KiB, and sends only the approved snapshot. Fixed stream events are request-ID scoped; cancel on user action, mode/workspace change, window close, or superseding request. Replace static agent explanation/hint text with streaming status/content/error states while retaining the existing rail, Korean labels, Figma `LearningDiffView`, and policy text. After the stream completes, accept an optional bounded proposal `{ relativePath, baseRevision, replacement }`; validate that it targets the currently selected file and revision, compute the diff locally, and show it without any write capability. `적용` requires explicit Diff Review confirmation and copies `replacement` only into the existing Monaco editor buffer, sets the editor dirty marker, and sets `agentState=applied`, where `applied` means **editor-buffer-applied, not persisted**. The on-disk file must remain byte-for-byte unchanged until the user separately invokes Task 9's normal `file.write` Save confirmation with the original revision token; a stale token produces `CONFLICT`. Commands remain display-only and can run only through Task 10 approval.

  Must NOT do: Do not give the model/main assistant service a file-write or terminal capability, mutate disk from `적용`, auto-apply a proposal, bypass the second editor Save confirmation/revision check, auto-fill command approvals, include whole workspace/history, send before context confirmation, or retain raw prompt/response in application state.

  Parallelization: Can parallel: YES | Wave 6 | Blocks: [13] | Blocked by: [4, 5, 8, 11]

  References (executor has NO interview context - be exhaustive):
  - Agent states/actions: `prototype/src/practice/AgentPanel.jsx:51-134`.
  - Existing failure flow: `prototype/src/practice/PracticeScreen.jsx:62-70` and `prototype/src/practice/PracticeScreen.jsx:139-150`.
  - Diff policy: `design.md:139-152` and `research/learning-mode/handoff.md:50-55`.
  - Accessibility: `research/learning-mode/handoff.md:75-82`.
  - Prior output: `prototype/electron/workspace/workspace-policy.ts`, `prototype/electron/provider/openai-compatible.ts`, and `prototype/electron/ipc/contracts.cts`.

  Acceptance criteria (agent-executable only):
  - [ ] Tests prove context preview equals the bytes actually sent, caps/secret/unsupported/outside-workspace exclusions, request isolation, ordered chunks, cancel/supersede/window-close cleanup, and no persistence of prompts/responses.
  - [ ] Valid proposal tests prove Diff Review cancel leaves buffer/disk unchanged; confirmed `적용` changes only the selected Monaco buffer and dirty marker; disk remains unchanged until a distinct confirmed Task-9 save; stale revisions fail with `CONFLICT` and preserve both disk and dirty buffer.
  - [ ] A malformed/wrong-path/wrong-revision/oversized proposal or streamed suggestion containing an absolute path, shell command, or IPC-looking text remains inert rendered text and creates no file/process event.
  - [ ] Keyboard focus enters/exits the panel, Esc cancels/closes and restores prior focus, and success/failure are not color-only.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: confirmed proposal applies to buffer then saves separately
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && EVIDENCE_DIR=<attemptDir> npx playwright test tests/e2e/assistant.spec.ts -g "applies an approved proposal to the dirty editor buffer before separate save"` using the local fake provider; the spec snapshots disk before Apply, after Apply, and after Save and writes the screenshot.
    Expected: Context confirmation streams a valid proposal; Diff Review `적용` changes buffer/`M` only and disk hash is unchanged; separate Save writes the replacement and returns a new revision.
    Evidence: <attemptDir>/task-12-assistant-buffer-apply.png

  Scenario: sensitive context and effect-looking model output stay blocked
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && EVIDENCE_DIR=<attemptDir> npx playwright test tests/e2e/assistant.spec.ts -g "rejects unsafe proposals and preserves dirty buffer on save conflict"`.
    Expected: Secret/outside context never reaches the server; malformed/wrong-file proposal is inert; injected external change makes the second Save return `CONFLICT`, preserving disk and the user's dirty buffer; no PTY starts.
    Evidence: <attemptDir>/task-12-assistant-error.png
  ```

  Commit: YES | Message: `feat(agent): stream user-approved bounded learning context` | Files: [`prototype/electron/assistant/context-builder.ts`, `prototype/electron/assistant/assistant-service.ts`, `prototype/src/services/assistant-service.js`, `prototype/src/practice/AgentPanel.jsx`, `prototype/src/practice/PracticeScreen.jsx`, `prototype/src/practice/practice-agent.css`, `prototype/tests/unit/context-builder.test.ts`, `prototype/tests/e2e/assistant.spec.ts`]

### Phase 6 of 7 - Cross-surface integration and real desktop QA

- [ ] 13. Unify durable navigation with explicit command, edit, and note approval states

  What to do: Replace remaining boolean/mock shortcuts with the documented state machine: workspace `wiki|learning`, document `read|edit`, environment `empty|detected|preparing|ready|error`, run `idle|awaitingApproval|running|failed|passed`, agent `closed|summary|hint|diffReview|applied`, and focus `balanced|code|guide`. Define `agentState=applied` exclusively as “the user confirmed Diff Review and the proposal now exists in the dirty editor buffer”; it never means persisted. Keep the current Home/legacy/Spring navigation mapping, but make one app-state owner coordinate repositories and services. Preserve selected book/page/step/workspace/file/unsaved editor buffer/run result/layout across mode/panel changes; on workspace switch, active PTY, dirty editor, or assistant stream, require cancel/confirm and clean up only the affected capability. Keep five separate gates: command approval, assistant context confirmation, Diff Review buffer application, editor Save/revision check, and Save-to-Wiki preview.

  Must NOT do: Do not introduce a router/state library, combine wiki/read-edit toggles, persist transient handles/dialogs, let mode changes discard unsaved work, mark an unconfirmed proposal as applied, equate buffer-applied with disk-persisted, or let Diff Review invoke `file.write`.

  Parallelization: Can parallel: NO | Wave 7 | Blocks: [14, 15] | Blocked by: [7, 9, 10, 12]

  References (executor has NO interview context - be exhaustive):
  - Canonical state model: `research/learning-mode/handoff.md:10-19`.
  - Canonical 15-step flow: `research/learning-mode/handoff.md:57-73`.
  - Shared-state product rule: `prototype/AGENTS.md:13-19`.
  - Current app shell: `prototype/src/StudyBuilderApp.jsx:10-58`.
  - Current practice orchestration: `prototype/src/practice/PracticeScreen.jsx:11-167`.
  - Approval components: `prototype/src/practice/CodeWorkspace.jsx:56-71`, `prototype/src/practice/AgentPanel.jsx:26-47`, and `prototype/src/practice/SaveToWikiPreview.jsx:10-58`.

  Acceptance criteria (agent-executable only):
  - [ ] Table-driven state-machine tests allow every documented flow transition and reject impossible skips such as `idle -> passed`, `failed -> applied` without confirmed Diff Review, `applied -> persisted` without separate editor Save, or note mutation before Save-to-Wiki approval.
  - [ ] Mode/panel switches preserve all unrelated durable/transient state; workspace switch prompts/cleans active editor/PTy/assistant resources deterministically.
  - [ ] The complete browser Sites build still renders using the in-memory adapter and the complete Electron build uses main-owned services.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: full approved failure-help-edit-retest-note flow preserves context
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/learning-flow.spec.ts -g "completes the documented 15-step learning flow"`.
    Expected: All visible states occur in order; Diff Review Apply changes only the dirty buffer, the subsequent Save changes disk, and every other exact approval precedes its effect; book/page/workspace/file/layout remain stable; approved note appears in Wiki.
    Evidence: <attemptDir>/task-13-learning-flow.png

  Scenario: forbidden state skips and destructive navigation are blocked
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/learning-flow.spec.ts -g "blocks skipped approvals and preserves dirty state"`.
    Expected: Direct effect requests fail; skipping Diff Review or editor Save cannot change disk; dirty editor/active PTY/assistant prevent silent workspace change; cancellation leaves prior state intact.
    Evidence: <attemptDir>/task-13-learning-flow-error.png
  ```

  Commit: YES | Message: `feat(app): unify durable learning and approval state` | Files: [`prototype/src/state/learning-state.js`, `prototype/src/StudyBuilderApp.jsx`, `prototype/src/practice/PracticeScreen.jsx`, `prototype/src/wiki/SpringWikiScreen.jsx`, `prototype/src/home/HomeScreen.jsx`, `prototype/tests/unit/learning-state.test.ts`, `prototype/tests/e2e/learning-flow.spec.ts`]

- [ ] 14. Make the real Electron end-to-end suite deterministic and recovery-complete

  What to do: Finish shared Playwright helpers that launch Electron with a per-test temporary userData/workspace, inject only main-process test doubles for native folder dialog/safeStorage/provider endpoints, capture console/main errors, and close all windows/processes. Cover fresh launch, restart, corrupt state, canceled picker, denied path, editor conflict, PTY zero/nonzero/cancel, provider error/cancel, note approval, no-Node renderer, popup denial, and listener/process cleanup. Tests must use real renderer-to-preload-to-main round trips; mocks may replace OS dialog/encryption/network edges but not bypass IPC/services.

  Must NOT do: Do not use browser-only Playwright for desktop completion, call service classes directly from E2E assertions, require a real API key/network, reuse real userData, leave orphan Electron/PTY processes, or accept screenshot-only proof.

  Parallelization: Can parallel: NO | Wave 8 | Blocks: [15, 16] | Blocked by: [13]

  References (executor has NO interview context - be exhaustive):
  - External: `https://playwright.dev/docs/api/class-electron` - `_electron.launch`, `firstWindow`, application evaluation, and lifecycle.
  - Native dialog limitation: `https://playwright.dev/docs/api/class-electron` - native APIs must be stubbed through application evaluation, not browser selectors.
  - Existing tests: `prototype/tests/sites-worker.test.mjs:1-68` - keep separate and green.
  - Prior E2E specs: `prototype/tests/e2e/shell.spec.ts`, `persistence.spec.ts`, `workspace-editor.spec.ts`, `terminal.spec.ts`, `assistant.spec.ts`, and `learning-flow.spec.ts`.

  Acceptance criteria (agent-executable only):
  - [ ] `npm run test:e2e` exits 0 twice consecutively with independent temp roots, zero retries, no internet/API key, no leaked Electron/PTY process, and no unexpected renderer/main error.
  - [ ] Every privileged capability has at least one happy and one failure path crossing renderer -> preload -> main.
  - [ ] Suite teardown proves temp userData/workspace removal succeeds, which fails if a process/file handle leaked.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: complete real-Electron suite passes twice in isolation
    Tool:     bash
    Steps:    Run `cd prototype && npm run test:e2e && npm run test:e2e` and capture process listings before/after.
    Expected: Both runs pass with zero retries; no fixture state crosses runs; no Electron or PTY child remains.
    Evidence: <attemptDir>/task-14-electron-e2e.txt

  Scenario: injected corrupt storage and failing native/provider/process edges recover safely
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && npx playwright test tests/e2e/recovery.spec.ts`.
    Expected: Each failure becomes the specified safe error/recovery UI; corrupt bytes are preserved; no outside file, secret, or orphan process exists.
    Evidence: <attemptDir>/task-14-electron-e2e-error.txt
  ```

  Commit: YES | Message: `test(desktop): cover privileged Electron flows end to end` | Files: [`prototype/tests/e2e/helpers/electron-app.ts`, `prototype/tests/e2e/recovery.spec.ts`, `prototype/tests/e2e/**/*.spec.ts`, `prototype/playwright.config.mjs`]

- [ ] 15. Prove Figma alignment, responsiveness, keyboard access, and state visibility in Electron

  What to do: Add an agent-executed visual/accessibility QA spec with a fixed clock, seeded data, device scale factor 1, bundled fonts ready, `prefers-reduced-motion`, and animations/transitions disabled. Capture and compare this exact matrix: Home 1440/1280/1024 against `audit/local-prototype/home-1440.png`, `home-1280.png`, `home-1024.png`; Wiki default 1440/1280 against `audit/01-default-reading-1440.png`, `audit/09-narrow-1280.png`; Learning default 1440/1280/1024 against `audit/local-prototype/practice-default-1440.png`, `practice-default-1280.png`, `practice-default-1024.png`; command approval 1440 against `audit/local-prototype/command-approval-1440.png`; failure/assistant/diff/pass/save-note 1440 against `test-failed-1440.png`, `agent-error-1440.png`, `diff-review-1440.png`, `test-passed-1440.png`, and `save-note-preview-1440.png`. Use per-pixel threshold `0.15` and require `diffPixelRatio <= 0.02` for each mapped image. Before comparison, mask only `.monaco-editor .cursor`, `.xterm-cursor-layer`, `.terminal-loader`, `[data-testid="relative-time"]`, and `[data-testid="provider-latency"]` with solid `#808080`; no other region may be masked or waived. Independently assert exact geometry: header 56±1px; 1024 navigation 56±1px, guide 260±2px, file tree >=168px; 1280 nav 216±2px, guide 320±2px, tree 176±2px; 1440 nav 240±2px, guide 380±2px, tree 184±2px; horizontal overflow 0px. Also assert rust/paper computed tokens, panel ordering, light Monaco/xterm treatment, focus restoration, separator keyboard controls, dialog semantics, icon+text status, and reduced motion.

  Must NOT do: Do not redesign screens, hide the 1024px file tree, replace copy/content, weaken accessibility to match a screenshot, update reference images to conceal regressions, or use browser-only screenshots.

  Parallelization: Can parallel: YES | Wave 9 | Blocks: [17, 18] | Blocked by: [13, 14]

  References (executor has NO interview context - be exhaustive):
  - Visual system: `design.md:11-70`, `design.md:72-157`, and `design.md:159-196`.
  - Durable product constraints: `prototype/AGENTS.md:13-19`.
  - Figma registry: `.figma-state/study-builder-learning-v1.json:34-77`.
  - Handoff states/evidence: `research/learning-mode/handoff.md:21-90`.
  - Conflict resolution: `research/learning-mode/handoff.md:42-47` is superseded by `design.md:67-68,120,196`.
  - Existing screenshots: `audit/learning-mode/desktop-default.png`, `desktop-failure.png`, `responsive-1280-fixed.png`, `responsive-1024-fixed.png`, and `audit/local-prototype/**`.

  Acceptance criteria (agent-executable only):
  - [ ] `npx playwright test tests/e2e/visual-accessibility.spec.ts` passes all viewport/state DOM geometry, keyboard/focus, reduced-motion, accessible-name, status-not-color-only, and overflow assertions.
  - [ ] Every mapped screenshot reports per-pixel threshold `0.15`, `diffPixelRatio <= 0.02`, and only the five named dynamic selectors masked; the reporter writes actual/reference/diff images and a JSON ratio manifest under `<attemptDir>/task-15-visual/`.
  - [ ] Exact geometry assertions pass with the stated tolerances; at 1024px the tree is >=168px, navigation is 56±1px, guide is 260±2px, editor has positive visible width, and overflow is 0px.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: approved Electron surfaces match durable design at all viewports
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && EVIDENCE_DIR=<attemptDir>/task-15-visual npx playwright test tests/e2e/visual-accessibility.spec.ts -g "captures responsive approved states"`.
    Expected: Every fixed matrix row meets `0.15`/`<=0.02`, geometry/token/state assertions pass, and actual/reference/diff PNGs plus `ratios.json` are written.
    Evidence: <attemptDir>/task-15-visual/ratios.json

  Scenario: 1024 file-tree or keyboard/status regression fails deterministically
    Tool:     playwright(real Electron)
    Steps:    Run `cd prototype && EVIDENCE_DIR=<attemptDir>/task-15-visual npx playwright test tests/e2e/visual-accessibility.spec.ts -g "enforces compact file tree keyboard and status rules"`.
    Expected: Test passes only when exact compact geometry/zero overflow, focus order/restoration, separator arrows, reduced motion, and icon+text statuses meet binary assertions; any unnamed mask or ratio >0.02 fails.
    Evidence: <attemptDir>/task-15-visual-qa-error.txt
  ```

  Commit: YES | Message: `fix(ui): preserve Figma learning surfaces in Electron` | Files: [`prototype/tests/e2e/visual-accessibility.spec.ts`, `prototype/src/**/*.css`, `prototype/src/**/*.jsx`]

### Phase 7 of 7 - Distribution, documentation, and cleanup

- [ ] 16. Package and smoke-test the unsigned macOS application

  What to do: Add `electron-builder.yml` with `appId: com.studybuilder.desktop`, product name `Study Builder`, `asar: true`, output `release/`, macOS category Education, and explicit `dir`, DMG, and ZIP targets for the current architecture. Include only `dist/client/**`, `dist/electron/**`, production package metadata/dependencies, and required native PTY files; unpack/rebuild `node-pty` as required. Exclude tests, source, audits/research, `.figma-state`, env/secrets, user data, source maps unless needed for local debugging, and Sites server artifacts. Build unsigned with identity auto-discovery disabled, inspect contents, launch the unpacked app and packaged `.app` through the real Electron smoke, and record that signing/notarization is out of scope.

  Must NOT do: Do not add certificates/secrets, claim Gatekeeper-ready distribution, publish/upload artifacts, package audit media/tests/user data, or certify Windows/Linux.

  Parallelization: Can parallel: YES | Wave 9 | Blocks: [17, 18] | Blocked by: [5, 10, 11, 14]

  References (executor has NO interview context - be exhaustive):
  - Package scripts: `prototype/package.json` as extended in Task 3.
  - Sites output: `prototype/vite.config.mjs:4-7` and `prototype/scripts/prepare-sites-build.mjs:6-21` - desktop packaging must not consume/alter Sites server contract.
  - External: `https://www.electron.build/docs/configuration/` - app identity/targets/config.
  - External: `https://www.electron.build/docs/contents/` - files, ASAR, unpack, extra resources.
  - External: `https://www.electron.build/docs/cli/` - `--dir` and current-platform build behavior.

  Acceptance criteria (agent-executable only):
  - [ ] `CSC_IDENTITY_AUTO_DISCOVERY=false npm run package:dir && CSC_IDENTITY_AUTO_DISCOVERY=false npm run package:mac` exits 0 on macOS and emits an unpacked `.app`, DMG, and ZIP in ignored `release/`.
  - [ ] `asar list`/filesystem inspection finds client, main, preload, Monaco/xterm assets, and usable `node-pty`, while forbidden paths/secrets/user data are absent.
  - [ ] The unpacked and packaged app launch against a temporary userData, render Home, perform one storage round trip, and exit cleanly.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: unsigned current-architecture package launches and persists locally
    Tool:     bash
    Steps:    Run `cd prototype && CSC_IDENTITY_AUTO_DISCOVERY=false npm run package:dir && npm run test:packaged`; the smoke launches the generated `.app` with temp userData.
    Expected: App renders, storage round trip succeeds, native PTY loads, and shutdown leaves no child process.
    Evidence: <attemptDir>/task-16-package.txt

  Scenario: artifact content audit rejects tests secrets and missing native assets
    Tool:     bash
    Steps:    Run `cd prototype && npm run inspect:package`; inspect ASAR/unpacked contents and grep filenames/content for `.env`, keys, tests, audits, research, userData, and verify the node-pty binary for the current Electron ABI.
    Expected: Forbidden-content search has zero matches; required main/preload/client/native files are present; ABI probe exits 0.
    Evidence: <attemptDir>/task-16-package-error.txt
  ```

  Commit: YES | Message: `build(release): package unsigned macOS desktop MVP` | Files: [`prototype/electron-builder.yml`, `prototype/package.json`, `prototype/package-lock.json`, `prototype/scripts/inspect-package.mjs`, `prototype/tests/e2e/packaged.spec.ts`]

- [ ] 17. Document local development, data/security policy, packaging, and recovery

  What to do: Create/update `prototype/README.md` as the single operator/developer handoff: supported Node/npm/macOS baseline; `npm ci`; browser/Sites and Electron dev commands; all verification/package commands; unsigned-package limitation; app data/backup/corrupt-file locations; workspace grant and ignored/capped file rules; exact command approval; provider endpoint/key storage and `safeStorage` unavailable behavior; context preview/exclusions; cancellation/recovery; and troubleshooting for native PTY rebuild. Update `design.md` accepted-debt rows to remove only debts actually closed and retain remaining MVP ceilings. Keep every runnable token identical to package scripts/config.

  Must NOT do: Do not document unimplemented features, require the user to manually verify completion, expose a real path/key, duplicate a large architecture document, or edit historical research handoff claims.

  Parallelization: Can parallel: YES | Wave 10 | Blocks: [final verification] | Blocked by: [15, 16]

  References (executor has NO interview context - be exhaustive):
  - Prototype rules: `prototype/AGENTS.md:1-19`.
  - Accepted debt: `design.md:198-204`.
  - Scripts/config: `prototype/package.json`, `prototype/electron-builder.yml`.
  - Storage/security outputs: `prototype/electron/storage/**`, `workspace/**`, `terminal/**`, `provider/**`, and `assistant/**`.

  Acceptance criteria (agent-executable only):
  - [ ] A command-extraction test reads fenced shell commands from `prototype/README.md`, resolves every npm script, and executes the non-destructive verification sequence successfully.
  - [ ] Documentation contains the actual data location suffix, error/recovery behavior, security ceilings, current supported target, and unsigned/not-notarized limitation.
  - [ ] `rg -n '(sk-|api.?key\\s*[:=]\\s*[^<]|/Users/|TODO|TBD)' prototype/README.md design.md` returns no secret/local absolute path or unresolved placeholder.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: documented clean-start and verification commands are runnable
    Tool:     bash
    Steps:    Run `cd prototype && node tests/docs/readme-commands.test.mjs`.
    Expected: Every referenced npm script exists; clean install/typecheck/unit/Sites/build/E2E/package-dir sequence names are exact and non-destructive checks pass.
    Evidence: <attemptDir>/task-17-docs.txt

  Scenario: docs cannot leak local paths/secrets or promise unsupported releases
    Tool:     bash
    Steps:    Run `rg -n '(sk-|Authorization:|/Users/|TODO|TBD|signed|notarized|Windows|Linux)' prototype/README.md design.md` and evaluate the allowlisted negation wording in the doc test.
    Expected: No credential/local path/placeholder exists; signing/notarization/other platforms appear only as explicit unsupported scope.
    Evidence: <attemptDir>/task-17-docs-error.txt
  ```

  Commit: YES | Message: `docs(desktop): document local security and release workflow` | Files: [`prototype/README.md`, `prototype/tests/docs/readme-commands.test.mjs`, `design.md`]

- [ ] 18. Remove obsolete mocks and run the complete clean regression matrix

  What to do: Trace imports/usages and delete only mock runtime branches/data made obsolete by persisted files, real PTY, and real assistant. Retain seed/demo content still used by browser fallback and visual review. Remove unused listeners, test-only production exports, debug logging, placeholder buttons that claim unsupported behavior, and generated files accidentally created during work. Add `scripts/verify-plan-compliance.mjs`, which parses this plan's 18 task rows/F1-F4, verifies required evidence manifests and commit hashes/timestamps, enforces the two-file documentation-only first commit and baseline-only second commit, and emits the exact JSON consumed by F1; it must not infer success from prose. Run diagnostics plus every browser, desktop, E2E, visual, and package-dir check from a clean install. Verify the final commit changes only cleanup-owned files and the worktree retains no ignored/generated artifacts staged.

  Must NOT do: Do not delete the Sites worker/build/test contract, audit/reference assets, browser fallback, seed content, Figma-aligned states, or simplify security/error/accessibility checks. Do not broad-format or rewrite unrelated files.

  Parallelization: Can parallel: YES | Wave 10 | Blocks: [final verification] | Blocked by: [15, 16]

  References (executor has NO interview context - be exhaustive):
  - Mock data: `prototype/src/practice/practiceData.js:1-46`.
  - Former fake runtime: `prototype/src/practice/PracticeScreen.jsx:44-70` and `prototype/src/practice/CodeWorkspace.jsx:74-115`.
  - Browser fallback requirement: `prototype/AGENTS.md:9,13`.
  - Existing Sites test: `prototype/tests/sites-worker.test.mjs:1-68`.
  - Package exclusions: `.gitignore` and `prototype/electron-builder.yml`.

  Acceptance criteria (agent-executable only):
  - [ ] `npm ci && npm run typecheck && npm run test && npm run test:sites && npm run build && npm run build:desktop && npm run test:e2e && npm run package:dir && npm run inspect:package` exits 0 from `prototype/`.
  - [ ] `npm run doctor` reports no new high-severity React issue attributable to the Electron work; any pre-existing advisory is recorded with exact output and is not silently suppressed.
  - [ ] Import/reference search proves deleted mocks are unused, production code has no fixture-only bypass, `git diff --check` exits 0, and `git status --short --ignored` shows generated outputs ignored rather than staged.

  QA scenarios (MANDATORY - task incomplete without these):
  ```text
  Scenario: clean checkout passes the complete browser and desktop matrix
    Tool:     bash
    Steps:    Run `cd prototype && npm ci && npm run typecheck && npm run test && npm run test:sites && npm run build && npm run build:desktop && npm run test:e2e && npm run package:dir && npm run inspect:package`.
    Expected: Every command exits 0; four Sites tests still run; Electron E2E uses real IPC; packaged smoke/native ABI pass.
    Evidence: <attemptDir>/task-18-regression.txt

  Scenario: stale mocks, debug bypasses, and staged generated files are absent
    Tool:     bash
    Steps:    Run `rg -n 'setTimeout\\(|mock.*(terminal|agent)|window\\.__|console\\.(log|debug)|BUILD SUCCESSFUL' src electron --glob '!**/*.test.*'` from `prototype/`, then `git diff --check && git status --short --ignored`.
    Expected: No fake runtime/debug/test bypass match remains except intentional static instructional text documented inline; generated paths are ignored and unstaged.
    Evidence: <attemptDir>/task-18-regression-error.txt
  ```

  Commit: YES | Message: `refactor(desktop): remove obsolete prototype runtime mocks` | Files: [`prototype/src/practice/practiceData.js`, `prototype/src/practice/PracticeScreen.jsx`, `prototype/src/practice/CodeWorkspace.jsx`, `prototype/src/practice/AgentPanel.jsx`, `prototype/src/**/*.css`, `prototype/scripts/verify-plan-compliance.mjs`, `prototype/tests/unit/verify-plan-compliance.test.ts`, `.gitignore`]

## Final verification wave

> Runs in parallel after ALL todos. ALL must APPROVE and their results must be surfaced to the caller. The recorded original `PLAN_AND_IMPLEMENT` approval is also the final progression approval, so do not insert another approval pause after F1-F4 pass.

- [ ] F1. Plan compliance audit

  Tool: `bash` + Node.

  Command: `cd prototype && EVIDENCE_DIR=<attemptDir> node scripts/verify-plan-compliance.mjs --plan ../.omo/plans/electron-mvp.md --evidence <attemptDir> --verify-commits | tee <attemptDir>/final-f1-plan-compliance.txt`.

  Binary pass: exit 0; JSON summary reports `implementationTasks=18`, `finalTasks=4`, `missingEvidence=[]`, `failedAcceptance=[]`, `scopeViolations=[]`; first implementation commit contains exactly `.omo/plans/electron-mvp.md` and byte-identical `docs/development-plan.md`; second contains only the allowed baseline paths; every Task 1-18 evidence file is newer than its owning commit and hashes the tested commit. Any missing/stale/failed entry is rejection.

  Evidence: `<attemptDir>/final-f1-plan-compliance.txt` and `<attemptDir>/final-f1-plan-compliance.json`.

- [ ] F2. Code quality and security review

  Tool: `bash` plus read-only source inspection.

  Command: `cd prototype && npm run typecheck && npm run test && npm run test:sites && npm run build && npm run build:desktop && npm run doctor 2>&1 | tee <attemptDir>/final-f2-quality.txt`, then run `rg -n 'nodeIntegration\\s*:\\s*true|contextIsolation\\s*:\\s*false|sandbox\\s*:\\s*false|webSecurity\\s*:\\s*false|shell\\s*:\\s*true|window\\.(require|process|electron)|ipcRenderer\\.(send|invoke)\\([^\"'\\'']|console\\.(log|debug)' electron src --glob '!**/*.test.*' | tee <attemptDir>/final-f2-forbidden.txt`.

  Binary pass: every command exits 0; forbidden-pattern output is empty; dependency inspection has one version of each direct dependency; reviewer traces every row of the authoritative preload table to one preload wrapper, sender+payload validator, domain handler/service, normalized error path, and teardown and records `APPROVE` with zero unresolved finding. Any raw API, missing trace, unbounded resource, dead production mock, new doctor severity, or failing diagnostic is rejection.

  Evidence: `<attemptDir>/final-f2-quality.txt`, `<attemptDir>/final-f2-forbidden.txt`, and `<attemptDir>/final-f2-review.md`.

- [ ] F3. Real manual QA in Electron

  Tool: `playwright(real Electron)`.

  Command: `cd prototype && EVIDENCE_DIR=<attemptDir>/final-manual-qa npx playwright test tests/e2e --workers=1 --retries=0 --reporter=line | tee <attemptDir>/final-f3-electron-qa.txt`.

  Binary pass: exit 0 with zero skipped/flaky/retried test; the suite executes fresh-start, workspace/editor/conflict, command approval/pass/fail/cancel, provider add/save/test/default/delete/replace/clear/session-only, assistant context/proposal buffer-apply/separate-save/conflict, Save-to-Wiki, restart/corrupt recovery, and packaged-app cases; teardown proves no Electron/PTY child or locked temp root remains. Browser-only execution, a missing named case, or missing screenshot/log receipt is rejection.

  Evidence: `<attemptDir>/final-f3-electron-qa.txt` and all files under `<attemptDir>/final-manual-qa/`.

- [ ] F4. Scope and design fidelity

  Tool: `playwright(real Electron)` + bash.

  Command: `cd prototype && EVIDENCE_DIR=<attemptDir>/final-scope npx playwright test tests/e2e/visual-accessibility.spec.ts --workers=1 --retries=0 && npm run test:sites && rg -n '(login|cloud sync|collaboration|payment|auto.?update|plugin marketplace|language server|debug adapter|git gui|telemetry)' src electron package.json electron-builder.yml --glob '!**/*.test.*' | tee <attemptDir>/final-f4-scope-terms.txt`.

  Binary pass: all Task-15 fixed reference mappings meet threshold `0.15` and `diffPixelRatio <=0.02`; exact header/panel/tree/overflow/token/focus/status assertions pass; the 1024px file tree is >=168px; all four Sites tests pass; scope-term output is empty except literal Must-NOT-Have documentation allowlisted in the verifier; one automated manifest comparison confirms only the single `openai-compatible` provider type and macOS unsigned targets. Any out-of-scope surface/dependency/target, missing Korean state selector, or visual/accessibility failure is rejection.

  Evidence: `<attemptDir>/final-f4-scope-terms.txt`, `<attemptDir>/final-f4-scope.json`, and all files under `<attemptDir>/final-scope/`.

## Commit strategy

- Commit 1 is documentation-only and contains exactly two byte-identical files: `.omo/plans/electron-mvp.md` and `docs/development-plan.md`; its subject is exactly `docs: add Electron MVP development plan`.
- Commit 2 is the clean pre-existing baseline import plus `.gitignore`; it contains no Electron feature work or generated/runtime files.
- Thereafter, one task equals one logical Conventional Commit. Stage only that task's listed files; parallel workers must not absorb or revert another worker's changes.
- Every commit must pass its task-local tests plus `npm run typecheck`, `npm run test:sites`, and the appropriate browser/desktop build before the next dependent task starts.
- Conventional Commits: `<type>(<scope>): <imperative summary>` with body/footer when a security/storage tradeoff needs recording.
- No WIP, catch-all, generated-artifact, or "fix later" commits. If a task needed iterative fixups, squash them into its logical commit before final verification.
- Before each commit, run `git diff --check`, `git status --short`, and `git diff --cached --name-only`; reject unrelated/untracked generated paths.
- Final commit footer: `Plan: .omo/plans/electron-mvp.md`.

## Success criteria

- All Must have items ship and every Must NOT have guardrail remains true.
- The existing browser/Sites prototype still builds and all four Sites tests pass.
- A clean install typechecks, runs all unit/integration/Electron E2E tests, builds desktop assets, packages the unsigned macOS app, inspects artifact contents, and launches the unpacked/package smoke without network credentials or human action.
- App state and approved wiki notes recover after restart; corrupt primary storage is preserved and recovers from backup/seed without silent data loss.
- Workspace traversal/symlink/binary/oversize/secret/stale-write attempts fail safely and never alter an outside file.
- Renderer has no Node/Electron/raw IPC access; untrusted sender/payload/navigation are rejected; secrets never appear in JSON, renderer, logs, errors, fixtures, or package contents.
- No process starts before exact command approval, AI output cannot invoke a capability, and every PTY/stream/listener is canceled/cleaned on completion, navigation, or shutdown.
- Real Electron screenshots and assertions prove Home/Wiki/Learning fidelity, accessibility, and visible 1024px file tree.
- Commit history starts with the two-file documentation-only plan commit then the baseline-only commit, remains atomic/green, and final verification F1-F4 all approve with captured evidence.
