# Study Builder Course Experience QA — 2026-07-31

## Summary

- Scope: Electron Learning Mode, Spring course template, Wiki linkage, recent Workspace restore, AI assistant rendering
- Issues found: 6
- Fixes applied: verified 6, best-effort 0, reverted 0
- Deferred: public distribution signing/notarization and renderer bundle splitting
- Health score: 58 → 94
- PR summary: QA found 6 course-experience issues, fixed and verified all 6; health score 58 → 94.

## Verified fixes

1. Narrow navigation now shows `01`–`07` with hover/focus descriptions.
   - Fix Status: verified
   - Commit: `79bbe28`
   - Evidence: `course-experience-2026-07-31/compact-guide-navigation.png`
2. Opening chapter 7 no longer completes skipped chapters or changes progress.
   - Fix Status: verified
   - Commit: `79bbe28`
3. Learning Mode has concept/implementation/check/recap detail and opens the matching Wiki page with nested headings.
   - Fix Status: verified
   - Commit: `79bbe28`
4. The last valid practice folder is restored after an application restart.
   - Fix Status: verified
   - Commit: `46e89b2`
5. Assistant output renders Markdown safely, streams incrementally, wraps paths, and reports completion after the reveal drains.
   - Fix Status: verified
   - Commit: `4d07612`
   - Evidence: `course-experience-2026-07-31/assistant-markdown.png`
6. New empty folders receive a 15-file Spring Initializr-style starter instead of the completed Studymate solution.
   - Fix Status: verified
   - Commit: `4d5030f`

## Test results

- TypeScript: pass
- Vitest: 36 files, 199 tests passed
- Playwright Electron: 51 tests passed
- Sites: 4 tests passed
- Generated starter: `./gradlew test`, `BUILD SUCCESSFUL`
- Desktop build and macOS arm64 directory packaging: pass
- Package inspection: template ZIP and `node-pty` native files present
- Packaged Electron smoke: 1 test passed

## Known release ceiling

- The generated macOS application is unsigned and not notarized.
- Vite reports large Monaco/renderer chunks; functionality is verified, but production download/startup optimization remains.
