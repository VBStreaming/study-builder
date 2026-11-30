# Portable v1 wire contracts

The `*.schema.json` files are Draft 2020-12 schemas exported from the strict
Zod wire definitions in `packages/core/src/domain/`. Regenerate them with
`npm run contracts:generate`; `npm test -- tests/contracts.test.ts` checks for
drift. `vectors.json` keys match the filenames (before `.schema.json`) and
contain `good` and `bad` JSON instances for independent consumers.

Wire validation checks shape, not cross-references. Intake additionally
uses `validateSourcePack` / `requireSourcePack` to enforce uniqueness,
catalog references and the requested topic; neither validates URL uptime.
`request.schema.json` describes the persisted intake payload: paths and
credentials are not part of it. Mastery excerpts are optional on the wire
but the local inference workflow does not emit them.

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
adapter contract; `public-exercise` excludes hidden cases, which live only in
`private-practice-set` under `.study/assessment/`. The private checkpoint
records each set's digest for resume; reader resources omit those digests.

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
