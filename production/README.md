# Study Builder Production

This is the new production application boundary. It is intentionally separate from `prototype/`.

The package now contains a runnable Electron shell with generic Workspace restore, filesystem CRUD/watchers, an editor, interactive PTY terminal, bounded Assistant conversation, data-only Course actions, and a narrow IPC bridge. Product behavior is migrated by vertical slice rather than copied from the prototype wholesale.

Rules for this directory:

- Do not import or runtime-link `prototype/`.
- Do not put Spring/Studymate filenames, package names, test names, or commands in common services.
- Keep filesystem, PTY, provider, secret, and persistence access in Electron Main.
- Keep Preload narrow and Renderer capability-driven.
- Keep Course data/configuration separate from Workspace, Editor, Terminal, and Assistant services.

Run the Phase 0 guard with:

```bash
npm test
```

Release validation:

```bash
npm run typecheck
npm test
npm run package:dir
npm run inspect:package
```

`OPENAI_BASE_URL`, `OPENAI_MODEL`, and `OPENAI_API_KEY` are read by Electron Main only. The API key is never exposed through Preload.

The real Electron smoke flow is `npm run capture:electron`. It seeds a temporary generic workspace, verifies restore and PTY input through Playwright Electron, and writes the requested artifacts in the repository root. It requires an X server such as `xvfb-run` on Linux.
