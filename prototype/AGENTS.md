# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Durable Product Decisions

- Treat the local React prototype as the primary review artifact; do not make Figma the only interactive deliverable.
- The home screen is a personal learning-book library, not a course marketplace or progress dashboard.
- Model books as either `위키형 학습서` or `실습형 학습서`. Only practice-enabled books may expose the Wiki/Learning workspace switch or open Learning Mode; economics, interest-rate, writing, and similar reading-first books remain Wiki-only.
- In Wiki edit mode, paragraph blocks must support Notion-like mouse reordering from the block handle while preserving direct text editing and the existing block menu.
- Learning Mode panel boundaries must be mouse-resizable: practice navigation, learning guide, file tree, and terminal. Keep keyboard arrow resizing and a visible layout-reset action as accessible equivalents.
- In learning mode, keep the project file tree visible at 1440px, 1280px, and 1024px. Reclaim editor width by collapsing the learning navigation and compressing the guide before hiding the file tree.
- Keep Home, Wiki, and Learning Mode inside one shared visual system and preserve the current book, page, practice state, and saved notes while switching between them.
- Runtime UI must come from persisted, imported, workspace, or user-entered data. Hardcoded content is allowed only as an explicitly labeled, replaceable first-run sample and must never masquerade as user data.
