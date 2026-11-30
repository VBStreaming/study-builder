# Study Builder (나만의 교재 만들기) — Product Brief

Owner: 승민 (현승민), 2nd-year backend student (Java/Spring, homelab, MSA interest).
Concept reference (read-only): VBStreaming/study-builder — local-first Electron app that connects
a wiki-style textbook with a real code workspace (Spring Boot practice templates, Gradle test runs,
BYOP AI providers: OpenAI / Gemini / OpenAI-compatible / logged-in Codex CLI).

## Core idea
User says "MSA 하고싶다" → the system builds a *personal textbook* for that topic:
topic → learner profile → curriculum (modules/chapters with prerequisites) → chapter drafts
→ sources & verification (citations, claim checks) → quizzes & coding exercises.

## Priority 1 — Textbook generation pipeline
- Staged, resumable, inspectable pipeline; each stage writes a JSON/Markdown artifact.
- Provider-agnostic LLM layer (Codex CLI exec, OpenAI-compatible HTTP), plus a deterministic
  offline/mock provider so the whole pipeline runs in tests and CI without network or keys.
- Strict schemas (zod) for every stage output; validation + repair retry.
- Output: a textbook bundle (manifest.json + chapters/*.md + quizzes + exercises) the apps render.

## Priority 2 — Obsidian vault integration
- Read a local Obsidian vault (markdown, frontmatter, tags, [[wikilinks]], folders like PARA:
  00-Inbox / 10-Projects / 20-Areas / 30-Knowledge).
- Infer: (a) application context — where the user wants to apply the topic (active projects,
  stack, infra), (b) knowledge level per concept (known / partial / unknown) with evidence links.
- Feed this learner profile into the pipeline (skip what is known, reuse their projects as
  running examples, bridge from known concepts).
- Optionally write generated textbook back into the vault (e.g. 30-Knowledge/Textbooks/<topic>/)
  as an explicit opt-in export, never overwriting user notes.

## Later / secondary (do not build tonight beyond interfaces)
- Apps: iPad (primary reading device) + desktop. Likely a shared web UI (e.g. React) packaged
  as desktop (Electron/Tauri) and iPad (PWA or Capacitor). Pipeline must expose a clean API.
- Personalized Goorm-style code practice: exercise spec with starter code + hidden tests,
  sandboxed runner (container), grading. Tonight: only the exercise schema + a local runner stub.
- KakaoTalk → Obsidian ingestion is a SEPARATE project. Out of scope.

## Constraints
- Local-first, no secrets in repo (.env gitignored, keys only via env).
- No pushing / no remote creation; local commits only.
- Tests must run offline (mock provider + sample vault fixture).
- Sample end-to-end: topic "MSA" with a sample vault fixture of a Spring backend student.

## Team design input (2026-11-30 23:54 KST) — REQUIRED
Every chapter AND section in the textbook data model / API / pipeline output schema carries a
`mastery` field derived from the Obsidian learner profile, e.g.
`mastery: { level: "known" | "partial" | "unknown", confidence: 0..1,
  evidence: [{ notePath: "30-Knowledge/영구노트/Docker.md", concept: "docker", excerpt?, reason }] }`
so the UI can render "already known → collapsed", "partial → review box", "unknown → full".
With no vault, level = "unknown" and evidence = [].

## Team design input #2 (2026-11-30 23:54 KST) — REQUIRED
- (Qvick) Domain split: `Concept` / `UserKnowledge` / `Textbook` + `Chapter` / `GenerationJob`.
- Generation is ASYNC via a job queue. `GenerationJob.status`: queued | running | done | failed
  (+ current stage, progress, error). API: create job → poll status → fetch textbook.
  Tonight: in-process/file-backed queue is fine; keep the queue behind an interface.
- Obsidian v1 is READ-ONLY: parse vault markdown, tags, wikilinks into a concept graph +
  per-concept "already known" score. Each Textbook records which notes were referenced
  (`referencedNotes: [{notePath, concepts[]}]`). Write-back export is v2 / opt-in only.
- (두깨비) Each chapter also emits a practice spec (problem, starter code, hidden tests).
  두깨비 will draft the practice-spec JSON schema at
  /workspace/design/study-builder/practice-spec.schema.json (or similar) before 07:00 —
  keep practice-spec generation PLUGGABLE (adapter/validator boundary; our own provisional
  schema now, swap to 두깨비's later).
- Sandbox (later, not tonight): per-language Docker image, no network, CPU/mem/time limits,
  async grading worker.

## Research input (서쳐, docs/research/2026-11-30-searcher-research.md)
- Reference repo has no LICENSE: reuse ideas (course/practice manifest shape, reading+practice UX), never copy code.
- Suggested pipeline: vault→learner profile → scope check (2–5 clarifying questions) →
  curriculum with HUMAN APPROVAL GATE → source collection (only official/user-given sources,
  no invented URLs) → chapter-by-chapter writing → link/citation verification + critic pass →
  quiz + JUnit practice generation → export (vault markdown + manifest).
- Exclude secret-bearing notes from vault ingestion (deny-list / redaction).
- Stack is OPEN for the 07:00 meeting. Research suggests Spring Boot + Kotlin (Spring AI / Koog)
  backend, BYO LLM key. Tonight's MVP uses TypeScript for fast offline iteration; PLAN.md must
  record this as a decision with rationale + the Kotlin/Spring alternative and migration cost,
  keeping stage contracts as language-neutral JSON Schemas so a Kotlin backend can reuse them.
- Apps: desktop first (Electron/Tauri reuse of React UI), iPad reads via Obsidian first;
  native iPad later via Tauri 2 or Compose Multiplatform.
