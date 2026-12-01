# Portable v1 wire contracts

The `*.schema.json` files are Draft 2020-12 schemas. Except for the vendored
team-owned `practice-spec.schema.json`, they are exported from strict Zod wire
definitions in `packages/core/src/domain/` with `npm run contracts:generate`.
`npm test -- tests/contracts.test.ts` checks exports and the vendored digest. `vectors.json` keys match the filenames (before `.schema.json`) and
contain `good` and `bad` JSON instances for independent consumers.

The local HTTP API uses `generation-job` for job details and each entry in
`local-api-jobs`. API creation defaults to outline review, with optional
publish review. Both awaiting states include the last completed stage and
fractional progress. Job failures and HTTP errors include a Korean message.
Draft review and published lessons share the lesson contract, including
ordered section Markdown, mastery evidence, and citation records. A chapter
intro uses the target chapter's title for prerequisite links and points to
`#step/<chapter-id>/content`. When links are present, the chapter's `links`
array lists their `text` and `stepId` in intro order. Sections omit the
generated `**목표:**` line when the chapter includes structured `objectives`
and keep it when those objectives are unavailable. The content step's full
`markdown` preserves the published chapter text. Quiz
attempt history includes each submitted selection and its `correct` flag,
plus score, total, identity, and time. Progress includes mastery, marked
step IDs, and timestamped exercise actions. Exercise run and submit share the
`local-api-exercise-submission` JSON body contract and the
`local-api-exercise-run` response. The service additionally enforces UTF-8
byte budgets documented in [the local API reference](../../docs/api/local-api.md).

Wire validation checks shape, not cross-references. Intake additionally
uses `validateSourcePack` / `requireSourcePack` to enforce uniqueness,
catalog references and the requested topic; neither validates URL uptime.
`request.schema.json` describes the persisted intake payload: paths and
credentials are not part of it.

`profile.schema.json` is local learner evidence; provider projections must
omit supporting note paths and mastery evidence. `curriculum.schema.json`
uses local IDs and section mastery; chapter mastery is the conservative
roll-up. The curriculum stage checks pack objectives, earlier prerequisites
and module membership separately from wire validation.

`draft-provider-input.schema.json` and `draft-proposal.schema.json` describe the
chapter-scoped drafting exchange. `drafts.schema.json` describes the joined
checkpoint, with local IDs, objectives and mastery. Only claim blocks carry
factual statements; illustration prompts are labelled separately. A missing
citation in an otherwise typed claim remains visible to verification.

`verification-report.schema.json` records reviewed local-pack correspondence
for each claim, plus any missing or invalid chapter/section coverage. It does
not attest URL availability or independently validate the source. A failed
report is retained as a private diagnostic, not as a reusable checkpoint.

V1 mastery evidence contains only `notePath`, `concept`, and `reason`.
Note excerpts are rejected on input and never serialized.

Assessment generation consumes `assessment-provider-input` (chapter/objective
IDs, curated outcomes and verified statements), proposes `assessment-proposal`,
and produces `assessments` and chapter `quiz` resources. The local stage
enforces answer indices, distinct options and verified objective/claim joins
and builds rationales from reviewed facts. `practice-spec` is the replaceable
adapter contract: the full `practice-spec/1` instance lives only in
`.study/assessment/<chapter-id>.json`. `public-exercise` implements its public
projection as `practice-spec-public/1`: it replaces the hidden set with
`hiddenSetId` and `hiddenCaseCount`, adds adapter provenance, and excludes
hidden inputs and expected answers. The assessment checkpoint records the
private spec's digest and rechecks the public projection on resume.

Study Builder applies additional local constraints: portable noncolliding
starter paths, an existing starter matching the deliverable entry, bounded
UTF-8 bytes (8 KiB/file and 32 KiB total; 2 KiB/case input or output and
32 KiB across cases), ID-only runtime presets, and valid chapter/concept/
objective joins. The runner remains a stub: no images, commands, or learner
code are executed. Provisional assessment checkpoints are stale, and an
already published provisional bundle is not migrated in place; use fresh OUT.

`textbook-manifest` is the local reader DTO. It preserves the ordered
curriculum and mastery at chapter and section level, records only used note
references (context-only notes have an empty concept list), and binds each
Markdown, quiz, public exercise, bibliography, and verification resource by
path and SHA-256. `bibliography` contains the reviewed source URLs and
locators actually cited. `publish-intent` and `publish-receipt` are internal
authoring artifacts: the intent binds the exact upstream inputs and manifest
before the complete book is made visible by rename.

`vault-index` is a **local-only**, read-only Obsidian index. It includes
NFC vault-relative note paths, tags, aliases, bounded recognized metadata and
matched pack concept signals. Resolved links may carry a checked heading;
unresolved/ambiguous edges expose only their source and status. Markdown
bodies, labels, rejected paths, and excerpts are not returned. Use this
graph only as a local input to future profile inference, never as a provider
payload. Only a small frontmatter subset (single-line scalars, inline and
indented lists) is supported. Processing is bounded (200 Markdown candidates,
64 KiB per note, 4096 entries, depth 16), with skip counts and a truncation
flag. The scanner requires Linux `/proc/self/fd` and no-follow support and
fails closed elsewhere. It is not a privileged mount sandbox or a general
secret detector. The test/demo input is `fixtures/vault-backend-student`;
no CLI scan or personalization inference is wired yet.
