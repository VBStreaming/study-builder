# Task 12 Safe LOC Refactor

## TL;DR
> Summary:      Refactor only Task 12 assistant code so every refactor-touched source file is at most 250 pure LOC, while preserving behavior and the exact 38-member `window.studyBuilder` IPC surface.
> Deliverables:
> - Extracted proposal parser/type module
> - Extracted preload support/assistant bridge module
> - Extracted practice assistant and local UI-state hooks
> - Existing Task 12 unit, integration, and Electron scenarios still green
> Effort:       Short
> Risk:         Medium - preload event ownership and React effect cleanup must remain byte-for-byte equivalent in observable behavior.

## Scope
### Must have
- Preserve all current root/shared work; edit only the Task 12 files named below and newly extracted modules.
- Keep every refactor-touched source file at `<=250` pure LOC, counted as nonblank, non-`//` lines.
- Preserve the authoritative 38-member surface: 33 invokes plus 5 events, including all five assistant members documented at `.omo/plans/electron-mvp.md:66-107`.
- Preserve assistant request ownership, monotonic chunk sequence filtering, bounded proposal validation, cancellation, stale-revision rejection, dirty-buffer-only Apply, and separate conflict-safe Save.
- Preserve terminal, provider, workspace editor, workspace action, layout-save, and save-to-wiki behavior.
- Use only existing dependencies and existing tests.

### Must NOT have (guardrails, anti-slop, scope boundaries)
- Do not revert or rewrite unrelated dirty work, `.omo/plans/electron-mvp.md`, Task 8-11 behavior, or Task 13+ scope.
- Do not delete assistant-specific preload validation merely to reduce LOC; baseline preload was already over 250 LOC, so reverting the Task 12 block alone cannot satisfy the goal.
- Do not change IPC member names, channel strings, payloads, error text, renderer labels, component props, or exported `AssistantService` types.
- Do not add dependencies, generic bridge factories, new public APIs, or speculative abstractions.
- Do not change terminal/provider/workspace service implementations.

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after with existing Vitest and Playwright coverage; this is a move-only refactor and no new behavior is introduced.
- QA policy: every task has agent-executed scenarios.
- Evidence: `<attemptDir>/task-<N>-<slug>.<ext>` — under ulw-loop, `<attemptDir>` is the `currentAttemptDir` from `omo ulw-loop status --json` (`.omo/evidence/ulw/<session>/<goalId>/a<attempt>`); outside ulw-loop use `.omo/evidence/`

## Execution strategy
### Parallel execution waves
> Target 5-8 tasks per wave. This constrained refactor has four implementation tasks; parallelize only files that do not overlap.

Wave 1 (no dependencies):
- Task 1: extract proposal parsing/types
- Task 2: split preload support/assistant bridge
- Task 3: extract the Practice assistant hook

Wave 2 (after Wave 1):
- Task 4: extract Practice local UI state; depends [3]

Critical path: Task 3 -> Task 4

### Dependency matrix
| Task | Depends on | Blocks | Can parallelize with |
|------|------------|--------|----------------------|
| 1    | none       | F1-F4  | 2, 3                 |
| 2    | none       | F1-F4  | 1, 3                 |
| 3    | none       | 4      | 1, 2                 |
| 4    | 3          | F1-F4  | none                  |

### Team Staffing Recommendation
- `total_atomic_steps`: 4
- `file_independent_steps`: [1, 2, 3]
- `cross_file_dependent_steps`: [4]
- `per_step_assignment`: Task 1 backend-assistant owner; Task 2 preload owner; Tasks 3-4 one renderer owner to avoid concurrent edits to `PracticeScreen.jsx`.
- `dispatch_path_recommendation`: Dispatch Tasks 1-3 in parallel; after Task 3 lands, keep the same renderer owner on Task 4; run F1-F4 only after all four commits are integrated.

## Todos
> Implementation + Test = ONE task. Never separate.

- [ ] 1. Extract proposal parsing and its private contract

  What to do: Create `prototype/electron/assistant/assistant-proposal.ts`; move `MAX_RESPONSE_BYTES`, `PROPOSAL_PATTERN`, `AssistantProposal`, and `proposalFrom` from `assistant-service.ts` into it. Export only `AssistantProposal` and `proposalFrom`. Import them in `assistant-service.ts` and re-export `AssistantProposal` from the original module so existing type imports remain valid. Preserve the exact allowlist, approved path/revision checks, UTF-8 2 MiB bound, syntax-error handling, and return shape.
  Must NOT do: Do not change `AssistantService`, event types, provider streaming, proposal syntax, bounds, or test fixtures.

  Parallelization: Can parallel: YES | Wave 1 | Blocks: [F1, F2, F3, F4] | Blocked by: []

  References (executor has NO interview context - be exhaustive):
  - Pattern:  `prototype/electron/assistant/assistant-service.ts:10-97` - exact constants, public proposal type, and parser to move.
  - API/Type: `prototype/electron/assistant/assistant-service.ts:15-31` - `AssistantEndEvent` must continue to expose the same optional proposal.
  - API/Type: `prototype/electron/assistant/assistant-service.ts:231-293` - parser call and exactly-once terminal event flow.
  - Test:     `prototype/tests/integration/assistant-service.test.ts:71-237` - ordered chunks, bounded approved proposal, supersession, and cancellation.
  - Test:     `prototype/tests/e2e/assistant.spec.ts:177-239` - wrong-file proposal remains inert.

  Acceptance criteria (agent-executable only):
  - [ ] `cd prototype && npx vitest run tests/integration/assistant-service.test.ts` exits 0.
  - [ ] `cd prototype && npm run build:desktop` exits 0.
  - [ ] `awk 'NF && $0 !~ /^[[:space:]]*\/\// {n++} END {exit !(n<=250)}' prototype/electron/assistant/assistant-service.ts prototype/electron/assistant/assistant-proposal.ts` exits 0 when run once per file.

  QA scenarios (MANDATORY - task incomplete without these):
  ```
  Scenario: approved revision-scoped proposal survives extraction
    Tool:     bash
    Steps:    cd prototype && npx vitest run tests/integration/assistant-service.test.ts -t "accepts only a bounded proposal for the approved file revision" | tee <attemptDir>/task-1-proposal-parser.txt
    Expected: exit 0; terminal event contains the unchanged approved proposal.
    Evidence: <attemptDir>/task-1-proposal-parser.txt

  Scenario: unsafe target stays inert
    Tool:     bash
    Steps:    cd prototype && EVIDENCE_DIR=<attemptDir> npx playwright test tests/e2e/assistant.spec.ts -g "rejects unsafe proposals and preserves dirty buffer on save conflict"
    Expected: exit 0; no Diff Review action appears for the wrong-file proposal and disk keeps the external value.
    Evidence: <attemptDir>/task-1-proposal-parser-error.png
  ```

  Commit: YES | Message: `refactor(agent): extract proposal parsing` | Files: [`prototype/electron/assistant/assistant-service.ts`, `prototype/electron/assistant/assistant-proposal.ts`]

- [ ] 2. Split preload support without changing the bridge surface

  What to do: Create `prototype/electron/preload-support.cts`. Move the small shared preload primitives (`Listener`, `Unsubscribe`, `UnknownRecord`, `subscribe`, `isRecord`, `validIdentifier`, `validRelativePath`) and the complete assistant-owned state/start/chunk/end validation block into that module. Expose a single internal `createAssistantBridge()` result with the same five assistant methods. Keep workspace and terminal ownership/state in `preload.cts`; import only the shared primitives and assistant bridge. This split is required because removing only the new assistant block leaves the pre-existing preload above 250 pure LOC.
  Must NOT do: Do not weaken event validation, share ownership state between workspace/terminal/assistant, change channel strings, or expose support helpers through `contextBridge`.

  Parallelization: Can parallel: YES | Wave 1 | Blocks: [F1, F2, F3, F4] | Blocked by: []

  References (executor has NO interview context - be exhaustive):
  - Pattern:  `prototype/electron/preload.cts:1-55` - current shared primitives and independent owner state.
  - Pattern:  `prototype/electron/preload.cts:194-270` - assistant start, owned request, sequence, chunk bound, proposal bound, and terminal validation to move intact.
  - API/Type: `prototype/electron/preload.cts:326-383` - exact `studyBuilder` object; only its internal assistant implementation reference may change.
  - API/Type: `prototype/electron/ipc/contracts.cts` - authoritative 38-member public contract.
  - Test:     `prototype/tests/unit/workspace-preload-surface.test.ts:19-83` - exact 38 capabilities and owned event filtering pattern.
  - Test:     `prototype/tests/e2e/assistant.spec.ts:118-239` - real Electron bridge use.

  Acceptance criteria (agent-executable only):
  - [ ] `cd prototype && npx vitest run tests/unit/workspace-preload-surface.test.ts tests/unit/ipc-registration.test.ts` exits 0 and asserts exactly 38 unique capabilities.
  - [ ] `cd prototype && npm run build:desktop` exits 0, proving both `.cts` modules compile to the packaged preload.
  - [ ] Both `prototype/electron/preload.cts` and `prototype/electron/preload-support.cts` contain at most 250 pure LOC.
  - [ ] `rg -o '"sb:[^"]+"' prototype/electron/preload.cts prototype/electron/preload-support.cts | sort -u` shows the same 38 fixed invoke/event channels as before the refactor.

  QA scenarios (MANDATORY - task incomplete without these):
  ```
  Scenario: exact preload surface remains closed
    Tool:     bash
    Steps:    cd prototype && npx vitest run tests/unit/workspace-preload-surface.test.ts | tee <attemptDir>/task-2-preload-surface.txt
    Expected: exit 0; 38 members, 38 unique members, and malformed/foreign events remain filtered.
    Evidence: <attemptDir>/task-2-preload-surface.txt

  Scenario: unsafe assistant event/proposal cannot cross the bridge
    Tool:     bash
    Steps:    cd prototype && EVIDENCE_DIR=<attemptDir> npx playwright test tests/e2e/assistant.spec.ts -g "rejects unsafe proposals and preserves dirty buffer on save conflict"
    Expected: exit 0; unsafe proposal is inert, terminal is not started, and no extra bridge capability is used.
    Evidence: <attemptDir>/task-2-preload-surface-error.png
  ```

  Commit: YES | Message: `refactor(preload): split assistant bridge support` | Files: [`prototype/electron/preload.cts`, `prototype/electron/preload-support.cts`]

- [ ] 3. Extract the Practice assistant hook

  What to do: Create `prototype/src/practice/usePracticeAssistant.js`. Move only assistant-specific state, refs, subscription/cleanup effects, file-change cancellation, preview/start/cancel/apply actions, and AgentPanel prop assembly from `PracticeScreen.jsx`. Accept the current file, `workspace.setContent`, and terminal summary as inputs. Return `open`, `stage`, `setOpen`, and an internal `panelProps` object so `PracticeScreen` can preserve its existing shell class, guide visibility, “close after applied run” rule, and the exact `AgentPanel` prop contract with minimal lines. Preserve the empty dependency arrays, latest-request/latest-file refs, Korean errors, and dirty-buffer-only Apply.
  Must NOT do: Do not move or alter `useWorkspaceEditor`, terminal state, provider setup, layout, workspace actions, save-to-wiki, or `AgentPanel.jsx`.

  Parallelization: Can parallel: YES | Wave 1 | Blocks: [4, F1, F2, F3, F4] | Blocked by: []

  References (executor has NO interview context - be exhaustive):
  - Pattern:  `prototype/src/practice/PracticeScreen.jsx:38-44` - assistant state to move.
  - Pattern:  `prototype/src/practice/PracticeScreen.jsx:54-58,81,104-148` - latest request/file refs and exact cleanup/cancel semantics.
  - Pattern:  `prototype/src/practice/PracticeScreen.jsx:211-274` - preview, apply, start, and cancel actions.
  - API/Type: `prototype/src/practice/PracticeScreen.jsx:300-434` - parent-only uses of open/stage and unchanged AgentPanel inputs.
  - API/Type: `prototype/src/services/assistant-service.js:1-44` - renderer assistant adapter; do not change.
  - Test:     `prototype/tests/e2e/assistant.spec.ts:118-239` - both real Electron assistant paths.

  Acceptance criteria (agent-executable only):
  - [ ] `cd prototype && npm run build:desktop` exits 0.
  - [ ] Both assistant Electron scenarios pass individually with no retry.
  - [ ] `prototype/src/practice/usePracticeAssistant.js` is at most 250 pure LOC.
  - [ ] `git diff -- prototype/src/services/assistant-service.js prototype/src/practice/AgentPanel.jsx` is empty for this task.

  QA scenarios (MANDATORY - task incomplete without these):
  ```
  Scenario: preview, stream, review, and Apply still change only Monaco
    Tool:     bash
    Steps:    cd prototype && EVIDENCE_DIR=<attemptDir> npx playwright test tests/e2e/assistant.spec.ts -g "applies an approved proposal to the dirty editor buffer before separate save"
    Expected: exit 0; Apply leaves disk unchanged, marks the editor dirty, and separate Save writes the proposal.
    Evidence: <attemptDir>/task-3-practice-assistant.png

  Scenario: cancellation and stale/unsafe proposal remain safe
    Tool:     bash
    Steps:    cd prototype && EVIDENCE_DIR=<attemptDir> npx playwright test tests/e2e/assistant.spec.ts -g "rejects unsafe proposals and preserves dirty buffer on save conflict"
    Expected: exit 0; Escape restores focus, unsafe text is inert, and conflict preserves the dirty buffer.
    Evidence: <attemptDir>/task-3-practice-assistant-error.png
  ```

  Commit: YES | Message: `refactor(practice): extract assistant state hook` | Files: [`prototype/src/practice/PracticeScreen.jsx`, `prototype/src/practice/usePracticeAssistant.js`]

- [ ] 4. Extract only the remaining local UI state needed to meet 250 LOC

  What to do: After Task 3, create `prototype/src/practice/usePracticeUiState.js`. Move the existing layout width/default/style/reset/scheduled-save logic, save-preview pending/error/actions, and workspace-action dialog/path/dispatch state into this hook. Accept `position.layout`, `onPositionChange`, `workspace`, and `onSavedToWiki`; delegate to the same existing workspace methods without changing their inputs or ordering. Return compact render values and handler props so `PracticeScreen.jsx` falls to at most 250 pure LOC. Keep terminal effects/actions, `useWorkspaceEditor`, provider behavior, and all rendered component ordering in `PracticeScreen.jsx`.
  Must NOT do: Do not add a third hook, change workspace selection/save/conflict behavior, move terminal/provider logic, alter resize defaults/bounds, or edit child components/CSS.

  Parallelization: Can parallel: NO | Wave 2 | Blocks: [F1, F2, F3, F4] | Blocked by: [3]

  References (executor has NO interview context - be exhaustive):
  - Pattern:  `prototype/src/practice/PracticeScreen.jsx:45-53,67-80,150-165` - local dialog/layout state and exact debounced persistence.
  - Pattern:  `prototype/src/practice/PracticeScreen.jsx:276-298` - existing workspace action path and dispatch logic.
  - API/Type: `prototype/src/practice/PracticeScreen.jsx:306-405` - resize defaults/bounds and workspace/terminal component props that must remain unchanged.
  - API/Type: `prototype/src/practice/PracticeScreen.jsx:436-467` - exact save preview and workspace action dialog behavior.
  - Pattern:  `prototype/src/practice/practice-layout.js` - existing scheduler; reuse it.
  - Test:     `prototype/tests/e2e/workspace-editor.spec.ts` - workspace editor/create/save/conflict behavior.
  - Test:     `prototype/tests/e2e/terminal.spec.ts` - terminal approval/run/cancel behavior must remain unchanged.

  Acceptance criteria (agent-executable only):
  - [ ] `prototype/src/practice/PracticeScreen.jsx` and `prototype/src/practice/usePracticeUiState.js` are each at most 250 pure LOC.
  - [ ] `cd prototype && npm run build:desktop` exits 0.
  - [ ] `cd prototype && npx playwright test tests/e2e/workspace-editor.spec.ts tests/e2e/terminal.spec.ts` exits 0.
  - [ ] `git diff -- prototype/src/hooks/useWorkspaceEditor.js prototype/src/services/terminal-service.js prototype/src/services/provider-service.js` is empty for this task.

  QA scenarios (MANDATORY - task incomplete without these):
  ```
  Scenario: workspace and terminal behavior remain unchanged
    Tool:     bash
    Steps:    cd prototype && npx playwright test tests/e2e/workspace-editor.spec.ts tests/e2e/terminal.spec.ts | tee <attemptDir>/task-4-practice-ui-state.txt
    Expected: exit 0 with no skipped/retried test; editor persistence/conflict and approved terminal execution still pass.
    Evidence: <attemptDir>/task-4-practice-ui-state.txt

  Scenario: Task 12 unsafe/conflict path still preserves unrelated state
    Tool:     bash
    Steps:    cd prototype && EVIDENCE_DIR=<attemptDir> npx playwright test tests/e2e/assistant.spec.ts -g "rejects unsafe proposals and preserves dirty buffer on save conflict"
    Expected: exit 0; dirty Monaco survives conflict and no terminal session starts.
    Evidence: <attemptDir>/task-4-practice-ui-state-error.png
  ```

  Commit: YES | Message: `refactor(practice): extract local ui state` | Files: [`prototype/src/practice/PracticeScreen.jsx`, `prototype/src/practice/usePracticeUiState.js`]

## Final verification wave (MANDATORY - after all implementation tasks)
> Runs in PARALLEL. ALL must APPROVE. Surface results to the caller and wait for an explicit "okay" before declaring complete.
- [ ] F1. Plan compliance audit - confirm only Task 12 refactor files changed, every touched source file is `<=250` pure LOC, and all acceptance evidence exists.
- [ ] F2. Code quality review - run `cd prototype && npm run typecheck && npm run build:desktop`; verify imports/exports are minimal, diagnostics clean, and no dead compatibility layer was added.
- [ ] F3. Real manual QA - run `cd prototype && npx vitest run tests/unit/context-builder.test.ts tests/integration/assistant-service.test.ts tests/unit/workspace-preload-surface.test.ts tests/unit/ipc-registration.test.ts`, then run the two `assistant.spec.ts` cases individually with `EVIDENCE_DIR=<attemptDir>`.
- [ ] F4. Scope fidelity - compare `git diff --name-only` with the task commit file lists, assert `IPC_CONTRACTS` is still exactly 38 unique members, and confirm no terminal/provider/workspace service or public contract changed.

## Commit strategy
- One logical change per commit. Conventional Commits (`<type>(<scope>): <subject>` body + footer).
- Atomic: every commit builds and passes its scoped tests on its own.
- Stage only each task's listed files; never use `git add -A` in the shared dirty worktree.
- Rollback: revert the failing atomic refactor commit in reverse order; if it is not committed, apply that task's saved reverse patch. Never use `git reset --hard` or `git checkout --` against shared work.
- Reference the plan file path in the final commit footer: `Plan: .omo/plans/task12-safe-loc-refactor.md`.

## Success criteria
- All Must-Have shipped; all QA scenarios pass with captured evidence; F1-F4 approved; commit history clean.
- The exact 38-member IPC surface and all current Task 12 observable behavior remain unchanged.
- `assistant-service.ts`, `preload.cts`, `PracticeScreen.jsx`, and every newly extracted source file are each at most 250 pure LOC.
