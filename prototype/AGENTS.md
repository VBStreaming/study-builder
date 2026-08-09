# Study Builder Product Instructions

## Production product rule

`prototype/` is a legacy directory name. Work in this directory targets the real
Study Builder Electron product, not a disposable UI prototype. Read
[`../docs/production-development-contract.md`](../docs/production-development-contract.md)
before changing runtime behavior.

- Do not hardcode user books, progress, Workspace files, command results, provider
  responses, or AI answers into Renderer components.
- Browser-only memory data is a review fallback, not a production implementation or
  completion proof. Do not extend it for privileged features.
- File, persistence, PTY, environment, Provider, and assistant behavior must use the
  real Preload/Main boundary and include failure, cancellation, cleanup, and restart
  verification.
- Test fixtures and mock providers must remain test-only. They must exercise the real
  production adapter and IPC path instead of becoming a runtime fallback.
- If a production dependency is missing, show an actionable unavailable/error state.
  Never fake success to keep the flow moving.

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same product UI can be handed to Sites for review. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Durable Product Decisions

- Treat the local Electron-backed React application as the primary review artifact; do not make Figma the only interactive deliverable.
- The home screen is a personal learning-book library, not a course marketplace or progress dashboard.
- Model books as either `위키형 학습서` or `실습형 학습서`. Every book uses the same shared wiki renderer, header, table of contents, and reading canvas. Only practice-enabled books expose the Wiki/Learning workspace switch or open Learning Mode; economics, interest-rate, writing, and similar reading-first books hide those controls rather than using a separate legacy View.
- In Wiki edit mode, paragraph blocks must support Notion-like mouse reordering from the block handle while preserving direct text editing and the existing block menu.
- Learning Mode panel boundaries must be mouse-resizable: practice navigation, learning guide, file tree, and terminal. Keep keyboard arrow resizing and a visible layout-reset action as accessible equivalents.
- In learning mode, keep the project file tree visible at 1440px, 1280px, and 1024px. Reclaim editor width by collapsing the learning navigation and compressing the guide before hiding the file tree.
- Keep Home, Wiki, and Learning Mode inside one shared visual system and preserve the current book, page, practice state, and saved notes while switching between them.
- Runtime UI must come from persisted, imported, workspace, or user-entered data. Hardcoded content is allowed only as an explicitly labeled, replaceable first-run sample and must never masquerade as user data.
- In the narrow Learning Mode navigation used by Guide/Code focus, show zero-padded chapter numbers (`01`, `02`, …) and reveal the chapter title plus objective on hover and keyboard focus instead of wrapping long Korean labels vertically.
- Practice-step completion must come from a successful run for that step. Merely opening a later chapter must never mark skipped chapters complete or increase book progress.
- Reopen the last valid local practice folder automatically without exposing its absolute path to the Renderer. If it no longer exists, fall back to the folder-selection state with a useful message.
- Render AI help as formatted Markdown while preserving incremental streaming. Long context paths must wrap inside the assistant panel.
- Bundle a Spring Initializr-like starting project for learners, not the finished course solution. Preserve a finished implementation only as a build-excluded reference, and let each chapter create its target file for hands-on work.
- Treat Learning Mode as a primary course-reading surface: each chapter needs a visible concept/implementation/check/recap outline, and “전체 설명 보기” must open the matching full wiki page.
