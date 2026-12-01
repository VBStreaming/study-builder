# Study Builder

Generate a Korean textbook from a local, reviewed concept pack. The CLI and GUI
backend use the deterministic mock provider: no accounts, API keys, model
downloads, Docker, or code execution. The bundled practice tasks are data; quiz
answers can be graded by the local API.

## Run the offline demo

Use **Node.js 24**. From the repository root, run `npm ci` once (requires a
primed npm cache or registry access), then run the following. Generation and
inspection work offline. The vault scanner currently requires Linux with
`/proc/self/fd`; generation without a vault does not.

```sh
npm run build
npm run study-builder -- --help
DEMO="$(mktemp -d)"

# Without a vault: unknown mastery, no evidence.
npm run study-builder -- generate --topic msa --out "$DEMO/beginner"
npm run study-builder -- inspect "$DEMO/beginner"

# With the read-only, synthetic Spring-student fixture: compare section mastery.
npm run study-builder -- generate --topic msa --out "$DEMO/student" --vault fixtures/vault-backend-student
npm run study-builder -- inspect "$DEMO/student"

# Prepare a reader copy and check the proposed destination in the synthetic vault.
npm run study-builder -- export-preview --out "$DEMO/student" --vault fixtures/vault-backend-student

# Recheck and reuse the same book. Repeat the original topic and vault flags.
npm run study-builder -- generate --topic msa --out "$DEMO/student" --vault fixtures/vault-backend-student --resume
```

The default `--provider mock` stays fully offline. `--provider http` or
`--provider codex` needs `--model`, and a vault run also needs
`--share-profile` or the command exits `2` with `PROFILE_CONSENT_REQUIRED`
before any outbound call.

Generation prints the absolute path to `OUT/bundle/manifest.json` on success.
`inspect` checks the recorded publication receipt, bundle structure and resource hashes and prints each
chapter’s title, mastery, quiz item count and exercise count, plus section
mastery. Markdown, quizzes and public exercises are under `bundle/`; private
job status, stage checkpoints and hidden practice cases are under `.study/`.

`export-preview --out OUT` prints the path to `OUT/export-preview/index.md`.
Copy the entire `export-preview/` folder to read the chapters, quizzes and public
exercises offline. The pack omits note references, quiz keys and hidden practice
cases. With the optional fixture selector, the CLI also lists the proposed vault
directory, chapter filenames and collisions. The vault stays read-only.
Repeated previews reuse an identical pack. Replacing an edited pack uses GNU
`/usr/bin/mv --exchange` on a filesystem that supports atomic directory exchange.

The synthetic fixture yields a brief REST recap, a review of data ownership,
and full lessons for unknown concepts. The book and quizzes use a fictional
loan-service scenario; filenames and note prose are not prompt inputs.
Keep OUT local: chapter and section evidence contains relative note paths,
concept IDs and reasons, **not excerpts**. Only the bundled synthetic fixture
is accepted by the CLI/API in this release; do not point them at personal notes.
The fixed mock demo publishes automatically; it does not record human outline
or draft approvals. Interactive approval gates are not implemented here.

Use a fresh or empty OUT for generation. A successful resume makes no provider
calls. A damaged or incompatible published book is refused rather than
overwritten. S11-era books remain inspectable, but regenerate them in a fresh
OUT: resume requires a matching pipeline recipe. Exit codes: `0` success, `2` usage/input/path or
incompatible output, `3` pipeline or I/O failure, `4` verification blocked.
For a different topic, supply its reviewed pack explicitly, for example:

```sh
npm run study-builder -- generate --topic colors --sources fixtures/packs/colors.v1.json --out "$DEMO/colors"
```

## Connect a GUI

```sh
npm run study-builder -- serve --port 4317
```

The server listens only on `127.0.0.1`; the permitted browser origin is
`http://localhost:5173`. See the [local API contract](docs/api/local-api.md)
for creating jobs, polling, fetching chapters and grading quizzes. This
repository change supplies the backend, not a UI or live model adapters.

## Verify

See the [operator guide](docs/operator.md) for the offline release check, expected book contents and CLI failure codes.

```sh
npm run typecheck
npm test
```
