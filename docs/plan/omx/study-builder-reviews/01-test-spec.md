# Study Builder MVP — release test specification
Companion to PLAN.md. These are tests to implement, not results from the planning run. The ledger assigns each suite to its first story. No existing product/test harness is assumed.

## Setup and oracles
- Node 24, npm lockfile. S01 must bootstrap with `npm install` to create that lockfile, then use `npm ci`. Provide root scripts `build`, `typecheck`, `test` (Vitest run), `study-builder` (built CLI). Do not use npx to download tooling. Test after install offline: default fetch/spawn adapters throw if used unexpectedly, inject fake provider ports, allow only the built CLI or a test-owned helper process for integration. Explicit env allowlist, no reading .env or saved accounts.
- Use fresh OS temp directories per test; keep synthetic input immutable. Snapshot sorted relative names, entry types and content hashes, never real vault data. Compare **all** published bundle bytes across fresh runs; separately check semantic differences when changing vault/topic. Exclude job IDs, timing, attempt counters and local absolute paths from equality inputs. For byte integrity use actual file content, not a file-exists check.
- Versioned Draft 2020-12 wire schemas are exportable without Node. CI fails on checked-in schema drift. Test fixtures cover missing fields, bounds, bad paths and incompatible schema versions; test semantic invariants (IDs, DAG, citation coverage) separately.
   
| Layer / scenarios | Passing evidence |
|---|---|
| Unit: source pack, citations, verification (S02/S06/S07) | Positive statement+source resolves; swapped but plausible fact, negation with same URL, unknown locator, orphaned/uncited claim, missing section fail with affected IDs/reason. No call to fetch to prove a link is real. Persist failed report, no published manifest. |
| Unit: assessments and mastery (S08/S15) | Broken answer index, duplicate answers, foreign chapter refs, traversal starter path fail. Hidden test canary appears only in private artifacts; stub returns not_implemented and neither spawns nor writes. Known/partial/weak/absent rubric, conservative chapter roll-up and no-vault defaults match contract. |
| Integration: provider envelope + adapters (S03/S12/S13) | Invalid→valid in two attempts; two invalid → typed failure. Nonzero Codex exit despite output, missing/oversize file, timeout and unsupported config fail cleanly. Fake HTTP checks endpoint, model/messages, refusal/truncation, invalid JSON, 401/429, timeout, no redirects. No live dependencies, no silent switch of provider. |
| Integration: Obsidian safety (S14–S16) | Fixtures cover tags, metadata lists, qualified path/alias/heading, ambiguous basenames and dangling links; archive/templates/secret-named and flagged notes don't contribute. Canaries and note paths absent in prompt, CLI diagnostics, portable output and public exercise metadata; local profile/manifest include only permitted evidence fields. No edits even when a failure/collision occurs. Nonexistent OUT beneath a symlink to vault is refused before any write. |
| Integration: queue, recovery and publication (S04/S09–S11) | Latch worker to observe queued/running and early NotReady. Kill after a committed stage; no done/partial manifest, prefix calls unchanged on resume. Change prompt/schema/pack/profile mid-run or corrupt checkpoint: rerun first invalid stage and suffix. Collision/live lock fails; unsupported stale ownership refuses safely. Kill immediately before/after publish: no partial reads, complete bundle recovered or untouched. Tampered published book cannot be resumed as valid. |
| E2E: acceptance, second topic and failure (S17) | Use actual built CLI, default mock. Run finish-line commands on clean temp outputs. Validate manifest via local service and filesystem: two ordered chapters, one quiz/practice each, 100% coverage of typed factual blocks, valid links/anchors/hashes. Synthetic profile has a context example + recap/bridge/full and local used-note paths; no-vault has all unknown/[] and no project example. Replay gives identical bytes/zero provider calls (count in integration harness). Missing pack for different topic fails with SOURCE_PACK_REQUIRED; same topic plus its valid test pack generates a different coherent book. |
| Observability (cross-cutting) | Test structured job state on disk and CLI exit codes 0/2/3/4; stage, completed/total, attempt and sanitized error class are sufficient to diagnose failure. Include a sentinel in fake rejected provider text, secret-like synthetic note and fake credential; no prompt/response/auth header/hidden answers in stdout, stderr or persisted diagnostics. Only private owned artifacts may hold intended local evidence/hidden cases. |

## Release commands (after implementation)
```sh
npm ci
npm run typecheck && npm run build && npm test
npm run study-builder -- generate --topic MSA --vault fixtures/vault-backend-student --out out/msa
npm run study-builder -- generate --topic MSA --out out/msa-beginner
npm run study-builder -- generate --topic MSA --vault fixtures/vault-backend-student --out out/msa --resume
npm run study-builder -- export-preview --out out/msa --vault fixtures/vault-backend-student
npm test -- tests/e2e.test.ts tests/privacy.test.ts
```
Use new OUT paths if sample folders already exist. Retain synthetic manifests, claim counts and test summary for the meeting; don't commit generated runs. A live-provider smoke is optional, after the human supplies a configuration, using public/synthetic input only; it is **not** an offline release gate. No executable grading, real-vault scan, URL uptime, production concurrency, iPad UI or Kotlin implementation is certified by these checks.
