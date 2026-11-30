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
