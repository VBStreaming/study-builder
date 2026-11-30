# 12/1 morning meeting decisions

- Ship the offline TypeScript CLI core. Keep pipeline inputs and outputs as language-neutral JSON Schemas in `contracts/v1` so a Spring/Kotlin wrapper remains possible. No UI in this run; plan for an iPad/desktop PWA later.
- Vault connect is a folder picker with read-only access. Use only a synthetic PARA fixture for this run. Every chapter and section carries mastery with `notePath`, `concept`, and `reason` for each evidence item; omit excerpts in v1.
- Require two human approvals: the outline, then the chapter drafts before publication.
- UI term “학습서” and the product name await 승민’s final call.
- Run S07 → S08 → S09 → S14. Leave S10–S13 pending; pull the synthetic PARA scanner forward to support the personalization demo.

## 12/1 08:20 — offline CLI and GUI backend

- Count the required S08b prerequisite toward the four-story cap: S08b → S10 → S10b → S11. S15 remains next; S12/S13 (live providers) are not part of this run. The designer owns the GUI separately.
- S08b adopts the team's practice-spec/1, retaining the adapter and non-executing runner. New public exercises omit hidden cases; use a fresh OUT rather than migrating a published provisional bundle in place.
- Verify concept IDs against the selected pack, including curriculum and draft mastery evidence. Quiz concept IDs come from the facts supporting each answer, not a provider guess. An unknown ID blocks verification/publication with UNKNOWN_CONCEPT_ID.
- S10 uses a single FIFO worker per process and an output lease per accepted job. A queued/failed job has no readable textbook. Persisted done status is bound to the digest of the verified manifest. A fixed-OUT resume creates a new job ID; it never silently resumes on restart.
- S10b adds an unauthenticated, loopback-only HTTP backend (not an outbound provider). Accept browser requests only from http://localhost:5173. The API returns public exercise metadata and hides quiz answers until grading; it never executes learner code.
- Both entry points use the same mock pipeline and S14 synthetic fixture selector. Only local catalogued signals are joined into chapter/section evidence. An optional API level preference is not evidence of mastery. Broader application-context inference and privacy certification remain S15.
- S11 exposes generate, explicit resume, and inspect on the built local CLI. Inspect opens the receipt-bound published bundle rather than stage files. The fixed offline demo does not simulate the two human approvals; a future interactive authoring workflow must capture them explicitly. No changes to GUI code.

## S15 — explainable offline personalization

- Resume the accepted sequence at S15; S08b, S10, S10b and S11 were already delivered. Leave S12/S13 live adapters and the separately owned GUI out of scope.
- Derive known/0.85 from distinct applied-project and explanatory notes, partial/0.55 from one substantive signal, unknown/0.2 from a weak tag/link/mention, and unknown/0 from no signal. Chapters use the least-mastered section level and minimum confidence at that level. Keep chapter and section evidence local and excerpt-free.
- Derive one application scenario from a recognized active synthetic project and the allowed project/stack/infra tags. Local manifests list the deduplicated notes actually used for chapter/section mastery or the scenario; context-only notes carry no concept claims. The CLI and loopback API use the same read-only fixture inference path.
- Outline, drafts and quizzes receive only scoped concept/objective IDs, mastery levels and the allowlisted scenario vocabulary, plus their reviewed pack material. Quiz answers and rationales still require checked claims. Test the shared provider boundary and the live-profile refusal paths offline; neither live provider transport is implemented. Inspection still works on verified pre-S15 books. Use a fresh OUT when the updated profile or assessment recipe makes an older bundle incompatible with resume.
