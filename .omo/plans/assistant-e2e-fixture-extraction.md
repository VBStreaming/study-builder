# Assistant E2E Fixture Extraction

## TL;DR
> Summary:      Move the four assistant-only E2E setup helpers out of `assistant.spec.ts` into one named-export helper module, with no production or observable test-behavior changes.
> Deliverables:
> - `prototype/tests/e2e/assistant-fixture.ts` with named exports for `startFakeProvider`, `launchAssistant`, `closeApp`, and `replaceEditorText`
> - `prototype/tests/e2e/assistant.spec.ts` reduced to the two trust-boundary scenarios and their assertion/evidence logic
> - Both touched test files at or below 250 pure LOC
> Effort:       Quick
> Risk:         Medium - a mechanical move can still alter fake-provider framing, launch configuration, or teardown ordering and make security-boundary coverage unreliable.

## Scope
### Must have
- Preserve the exact two Electron scenarios and all existing assertions in `prototype/tests/e2e/assistant.spec.ts:118-279`.
- Create only one assistant-specific helper module: `prototype/tests/e2e/assistant-fixture.ts`.
- Export `startFakeProvider`, `launchAssistant`, `closeApp`, and `replaceEditorText` as named functions.
- Keep the helper bodies behaviorally identical to `prototype/tests/e2e/assistant.spec.ts:20-116`, including response parsing, receipt byte counting, revision substitution, SSE framing, workspace files, launch args/environment, Korean UI selectors, process-exit assertion, timeout, and `Meta+A` editor replacement.
- Keep both `prototype/tests/e2e/assistant.spec.ts` and `prototype/tests/e2e/assistant-fixture.ts` at `<=250` pure LOC, counted as nonblank lines whose first non-whitespace characters are not `//`.
- Leave the extracted named exports available for additional assistant trust-boundary specs without introducing a generic cross-feature launcher or Playwright fixture layer.
- Run the existing typecheck, desktop build, and targeted assistant Electron E2E checks.

### Must NOT have (guardrails, anti-slop, scope boundaries)
- Do not edit production files, package/config files, other E2E specs, or the two scenario bodies.
- Do not consolidate the different local helpers in `provider-settings.spec.ts`, `workspace-editor.spec.ts`, or `terminal.spec.ts`; their setup and teardown semantics differ.
- Do not introduce `test.extend`, a generic Electron launcher, a fixture class, shared mutable state, new types that merely restate inferred return types, or a new dependency.
- Do not rename the four helpers or change their parameters, returned object shape, error text, selectors, timeouts, cleanup order, or call order.
- Do not replace the explicit graceful-quit path with `ElectronApplication.close()`; the current process-exit assertion is part of the test behavior.
- Do not add new trust-boundary behavior in this refactor; the named exports are the extension point for a later behavior task.
- Do not overwrite or stage unrelated dirty work.

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after with the existing TypeScript compiler and Playwright Electron E2E suite; this is a move-only test refactor with existing behavioral coverage.
- QA policy: every task has agent-executed scenarios.
- Evidence: `<attemptDir>/task-<N>-<slug>.<ext>` — under ulw-loop, `<attemptDir>` is the `currentAttemptDir` from `omo ulw-loop status --json` (`.omo/evidence/ulw/<session>/<goalId>/a<attempt>`); outside ulw-loop use `.omo/evidence/`

## Execution strategy
### Parallel execution waves
> Target 5-8 tasks per wave. This refactor is one indivisible two-file move; splitting creation and import rewiring would leave an uncompilable intermediate state.

Wave 1 (no dependencies):
- Task 1: extract and verify the assistant E2E fixture module

Critical path: Task 1

### Dependency matrix
| Task | Depends on | Blocks | Can parallelize with |
|------|------------|--------|----------------------|
| 1    | none       | F1, F2, F3, F4 | none |

### Team Staffing Recommendation
- `total_atomic_steps`: 1
- `file_independent_steps`: 0
- `cross_file_dependent_steps`: 1
- `per_step_assignment`: `[{ step_id: 1, assigned_to: 'unspecified-low', blockedBy: [], rationale: 'The helper move and spec import cleanup are one logic-preserving cross-file API change and must land together.' }]`
- `dispatch_path_recommendation`: `legacy` - fewer than three file-independent steps exist, so team dispatch would add coordination without parallel work.
- Composition rationale: use one low-complexity refactor executor for both files, then independent final reviewers; this avoids conflicting edits to the already-dirty spec and keeps rollback atomic.

## Todos
> Implementation + Test = ONE task. Never separate.
> Every task MUST have: References + Acceptance Criteria + QA Scenarios + Commit.

- [ ] 1. Extract the assistant-specific E2E fixture module

  What to do:
  1. Resolve `<attemptDir>` and save the exact pre-task `prototype/tests/e2e/assistant.spec.ts` as `<attemptDir>/task-1-assistant-spec.before.ts` before editing; this is the uncommitted rollback baseline and must include all existing dirty work.
  2. Create `prototype/tests/e2e/assistant-fixture.ts`. Copy the bodies of `startFakeProvider`, `launchAssistant`, `closeApp`, and `replaceEditorText` from `prototype/tests/e2e/assistant.spec.ts:20-116` without logic changes, adding `export` to each function declaration.
  3. Give the new module only the imports those helpers currently use: `once`, `mkdir`, `writeFile`, `createServer`, `join`, `fileURLToPath`, Playwright's `_electron as electron` and `expect`, plus type-only `Page` and `TestInfo`. Derive module-local `projectRoot` and `mainPath` exactly as the current spec does and move the assistant secret constant into this module.
  4. Keep the spec's own `projectRoot` only for `evidenceRoot`. Replace the removed helper definitions with `import { closeApp, launchAssistant, replaceEditorText } from "./assistant-fixture.js"` and remove only imports/constants made unused by the extraction. Do not import `startFakeProvider` into the spec because `launchAssistant` remains its sole current caller.
  5. Leave `hash`, `evidenceRoot`, both test declarations, their statements, and the `finally` cleanup order (`closeApp` before fake-provider `close`) unchanged.
  6. Run the pure-LOC gate, typecheck, desktop build, and both targeted E2E scenarios before committing.

  Must NOT do: Do not modify production behavior, scenario assertions/evidence names, fake response payloads, fixture return values, UI interactions, or other feature-local E2E helpers. Do not broaden `launchAssistant` with configuration parameters.

  Rollback:
  - Before commit: restore `prototype/tests/e2e/assistant.spec.ts` from `<attemptDir>/task-1-assistant-spec.before.ts` and move the new `prototype/tests/e2e/assistant-fixture.ts` to `<attemptDir>/task-1-assistant-fixture.failed.ts`; do not use `git checkout`, `git reset`, or delete unrelated work.
  - After commit: run `git revert <refactor-commit-sha>` so only this atomic two-file extraction is reversed.

  Parallelization: Can parallel: NO | Wave 1 | Blocks: [F1, F2, F3, F4] | Blocked by: []

  References (executor has NO interview context - be exhaustive):
  - Pattern:  `prototype/tests/e2e/assistant.spec.ts:1-18` - current imports, module paths, evidence root, secret, and hash; retain only assertion/evidence dependencies in the spec.
  - Pattern:  `prototype/tests/e2e/assistant.spec.ts:20-61` - exact assistant fake-provider implementation, receipt contract, revision substitution, SSE framing, and connection cleanup to move.
  - Pattern:  `prototype/tests/e2e/assistant.spec.ts:63-93` - exact assistant workspace, Electron launch, provider registration, and return shape to move.
  - Pattern:  `prototype/tests/e2e/assistant.spec.ts:95-116` - exact graceful quit/process assertion and editor replacement helpers to move.
  - API/Type: `prototype/tests/e2e/assistant.spec.ts:118-214` - approved-proposal scenario and its dependency on `launchAssistant`/`closeApp`.
  - API/Type: `prototype/tests/e2e/assistant.spec.ts:216-279` - unsafe-proposal/conflict scenario and its dependency on all imported helpers except `startFakeProvider`.
  - Test:     `.omo/plans/electron-mvp.md:626-659` - trust-boundary behavior the two scenarios must continue to prove.
  - Pattern:  `prototype/tests/e2e/provider-settings.spec.ts:13-34` - a different provider fake; evidence that this extraction must stay assistant-specific.
  - Pattern:  `prototype/tests/e2e/workspace-editor.spec.ts:41-73` - different editor/quit helpers with extra UI and termination behavior; do not merge them.
  - Pattern:  `prototype/tests/e2e/terminal.spec.ts:37-45` - different terminal shutdown helper; do not replace it.
  - Test:     `prototype/package.json:10-23` - authoritative typecheck, desktop build, and Playwright commands.
  - Test:     `prototype/playwright.config.mjs:3-14` - serial one-worker E2E configuration and timeouts.
  - API/Type: `prototype/tsconfig.json:2-25` - strict test TypeScript coverage and `.js` import-specifier compatibility.
  - External: `https://playwright.dev/docs/api/class-electron` - official Electron launch/first-window contract whose options and await order must remain unchanged.
  - External: `https://playwright.dev/docs/test-fixtures` - extraction remains plain named helpers; do not change lifecycle by introducing Playwright fixture wiring.

  Acceptance criteria (agent-executable only):
  - [ ] `for file in prototype/tests/e2e/assistant.spec.ts prototype/tests/e2e/assistant-fixture.ts; do awk 'NF && $0 !~ /^[[:space:]]*\/\// {n++} END {printf "%s: %d pure LOC\n", FILENAME, n; exit !(n <= 250)}' "$file" || exit 1; done` exits 0 and reports each file at `<=250`.
  - [ ] `cd prototype && npm run typecheck` exits 0 with the new `.js` import resolved to `assistant-fixture.ts` and no unused/invalid type imports.
  - [ ] `cd prototype && npm run build:desktop` exits 0 and leaves the Electron entry used by the E2E launch available.
  - [ ] `cd prototype && EVIDENCE_DIR=<attemptDir> npm run test:e2e -- tests/e2e/assistant.spec.ts --retries=0` exits 0 with exactly two passed assistant scenarios.
  - [ ] `rg -n '^export async function (startFakeProvider|launchAssistant|closeApp|replaceEditorText)' prototype/tests/e2e/assistant-fixture.ts` returns exactly four lines, one per required named export.
  - [ ] `git diff -- prototype/electron prototype/src prototype/package.json prototype/playwright.config.mjs` is empty relative to the pre-task worktree snapshot; the refactor introduces no production/config changes.

  QA scenarios (MANDATORY - task incomplete without these):
  ```
  Scenario: approved proposal still applies only to the buffer before separate save
    Tool:     bash
    Steps:    Run `cd prototype && EVIDENCE_DIR=<attemptDir> npm run test:e2e -- tests/e2e/assistant.spec.ts --grep "applies an approved proposal to the dirty editor buffer before separate save" --retries=0 > <attemptDir>/task-1-assistant-fixture-happy.txt 2>&1`.
    Expected: Exit 0 with one passed test; receipt content/byte count still equals the preview, Apply leaves the disk hash unchanged, and separate Save writes the replacement.
    Evidence: <attemptDir>/task-1-assistant-fixture-happy.txt and <attemptDir>/task-12-assistant-buffer-apply.png

  Scenario: unsafe output and stale save still fail closed
    Tool:     bash
    Steps:    Run `cd prototype && EVIDENCE_DIR=<attemptDir> npm run test:e2e -- tests/e2e/assistant.spec.ts --grep "rejects unsafe proposals and preserves dirty buffer on save conflict" --retries=0 > <attemptDir>/task-1-assistant-fixture-error.txt 2>&1`.
    Expected: Exit 0 with one passed test; the wrong-file proposal remains inert, no secret reaches the fake provider, no terminal starts, and the conflict preserves external disk content plus the dirty editor buffer.
    Evidence: <attemptDir>/task-1-assistant-fixture-error.txt and <attemptDir>/task-12-assistant-error.png
  ```

  Commit: YES | Message: `refactor(e2e): extract assistant fixture helpers` | Files: [`prototype/tests/e2e/assistant.spec.ts`, `prototype/tests/e2e/assistant-fixture.ts`]

## Final verification wave (MANDATORY - after all implementation tasks)
> Runs in PARALLEL. ALL must APPROVE. Surface results to the caller and wait for an explicit "okay" before declaring complete.
- [ ] F1. Plan compliance audit - confirm only the two listed test files changed for this refactor, all four helpers are named exports, the two scenario bodies/assertions are unchanged, and both files pass the exact pure-LOC command.
- [ ] F2. Code quality review - run `cd prototype && npm run typecheck && npm run build:desktop`; confirm imports are minimal, no generic launcher/fixture layer or redundant type was added, and diagnostics are clean.
- [ ] F3. Real manual QA - run the two QA scenario commands separately with `--retries=0`, retain their text and screenshot evidence, then run the combined `assistant.spec.ts` target once.
- [ ] F4. Scope fidelity - compare the refactor commit's file list with the task Commit field; confirm production/config diffs are absent and the exact trust-boundary guarantees at `.omo/plans/electron-mvp.md:641-659` remain covered.

## Commit strategy
- One logical change per commit. Conventional Commits (`<type>(<scope>): <subject>` body + footer).
- Atomic: the helper module and spec import cleanup land together; the commit must typecheck, build, and pass both assistant E2E scenarios.
- Stage only the task's two listed files, using interactive staging for the already-dirty spec if needed; never use `git add -A`.
- Before staging, compare the spec with `<attemptDir>/task-1-assistant-spec.before.ts` and reject any change outside imports/constants plus `prototype/tests/e2e/assistant.spec.ts:20-116`.
- Roll back only with the task's saved baseline before commit or `git revert` after commit; never reset the shared worktree.
- Reference the plan file path in the final commit footer: `Plan: .omo/plans/assistant-e2e-fixture-extraction.md`.

## Success criteria
- All Must-Have shipped; all QA scenarios pass with captured evidence; F1-F4 approved; commit history clean.
- The two touched test files are each at most 250 pure LOC.
- The four helper functions are reusable named exports in one assistant-only module.
- The two existing Electron trust-boundary scenarios pass without retries and production/config behavior is unchanged.
