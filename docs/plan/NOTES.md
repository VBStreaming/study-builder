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
