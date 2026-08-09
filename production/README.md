# Study Builder Production

This is the new production application boundary. It is intentionally separate from `prototype/`.

Phase 2 now contains the generic Workspace session, persistent restore, and workspace-scoped filesystem CRUD service. It is not a runnable Electron app yet; the Electron shell and IPC integration follow in later phases. Product behavior must not be copied from the prototype wholesale: each capability is migrated after its generic boundary is defined and tested.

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
