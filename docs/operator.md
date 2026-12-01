# Offline release check

Run from the repository root on Linux with Node.js 24 and `/proc/self/fd` available for the vault scanner. Install the locked dependencies once with `npm ci`. For an offline install, use `npm ci --offline` with a primed npm cache. The checks below use the built CLI, the default mock provider and synthetic input. They require no account, credentials, Docker or external network.

## Run the checks

```sh
npm run typecheck && npm run build && npm test
```

After the checks pass, run these commands in the same shell. Each new release check gets a fresh temporary directory. Only the resume, inspect and preview commands reuse an output directory.

```sh
RUN="$(mktemp -d /tmp/study-builder-release.XXXXXXXX)"
STUDENT="$RUN/msa"
BEGINNER="$RUN/msa-beginner"
FIXTURE=fixtures/vault-backend-student

npm run study-builder -- generate --topic MSA --vault "$FIXTURE" --out "$STUDENT"
npm run study-builder -- generate --topic MSA --out "$BEGINNER"
npm run study-builder -- inspect "$STUDENT"
npm run study-builder -- inspect "$BEGINNER"
npm run study-builder -- generate --topic MSA --vault "$FIXTURE" --out "$STUDENT" --resume
npm run study-builder -- export-preview --out "$STUDENT" --vault "$FIXTURE"
npm test -- tests/e2e.test.ts tests/privacy.test.ts
```

Generation prints the absolute path to `bundle/manifest.json`. An identical-input resume of a completed book rechecks the publication, returns the same path and preserves the bundle bytes with zero provider calls.

## Read the two books

`inspect` verifies the publication receipt and resource hashes. Expect two ordered Korean chapters with two sections each. Chapter 2 lists chapter 1 as a prerequisite. Each chapter has one two-item quiz and one practice exercise, so each chapter summary includes `quizItems=2 | exercises=1`.

After the chapter summaries, `inspect` reports each sibling chapter-file link whose target is absent from the book, once per referring chapter and target. Both MSA mock books include `warning=UNKNOWN_CHAPTER_LINK chapter=chapter-2 target=./missing.md`. The reader displays that link's label as plain text. Inspection succeeds with exit 0.

| Look in each OUT | Synthetic student | Beginner |
| --- | --- | --- |
| Section mastery in `inspect` and learning modes in `bundle/chapters/` | REST is known (brief recap), data ownership is partial (review/bridge), and the two database sections are unknown (full lessons). Chapter mastery is partial, then unknown. | Both chapters and all four sections are unknown and use full lessons. |
| Examples in chapter Markdown and quizzes | A fictional loan-service project draws on the fixture’s Spring context. | No project-specific example. |
| Local evidence in `bundle/manifest.json` | `referencedNotes` lists three used fixture notes. Mastery evidence records relative note paths, concept IDs and reasons. | `referencedNotes` and every mastery evidence array are empty. Confidence is zero. |

Open `bundle/verification.json` for each book. Expect `status` of `passed`, four supported factual claims (one per section) and an empty `issues` array. Each claim matches a reviewed fact for its section’s focus concept. Follow its chapter citation to the bibliography anchor and compare its source and locator with `bundle/sources.json`. This verifies correspondence with the local pack.

Preview prints the proposed fixture destination `30-Knowledge/Textbooks/msa/`, two chapter filenames, the collision count (zero in the shipped fixture), and the path to `$STUDENT/export-preview/index.md`. Open that index to read the portable copy. The command writes only under OUT and leaves the fixture read-only.

## Diagnose a CLI exit

| Exit | Meaning and next action |
| --- | --- |
| 0 | The requested operation succeeded. |
| 2 | Check the diagnostic code. For `SOURCE_PACK_REQUIRED`, supply a reviewed pack for the topic, e.g. `--topic colors --sources fixtures/packs/colors.v1.json`. For `PROFILE_CONSENT_REQUIRED`, use mock for the offline check. For `UNSAFE_OUTPUT_PATH`, `VAULT_OUTPUT_OVERLAP`, or `OUTPUT_NOT_OWNED`, use a fresh OUT outside the fixture for a new run. Resume requires the original owned OUT and matching inputs. A damaged published bundle yields `PUBLISHED_OUTPUT`. |
| 3 | Pipeline, provider or I/O failure. Read the stage and sanitized error code on stderr and, if created, in `.study/job.json`. |
| 4 | Content verification blocked publication. For a failed verification-stage report, inspect claim or section IDs and reasons in `.study/reports/verification.failed.json`. |

Use only the bundled synthetic vault selector. Keep personal vaults out of this workflow. Keep both OUTs local, including the local manifest, quiz keys and private `.study/` checkpoints and hidden cases. The portable `export-preview/` folder contains chapters, unanswered quizzes and public exercises. Note excerpts and evidence paths stay out of provider inputs and the portable copy. Retain synthetic manifests, claim counts and the test summary locally for the release review. Keep generated runs out of commits.

A live smoke is optional and separate from the offline release gate. It requires operator-supplied configuration, public or synthetic input and an explicit `--provider http` or `--provider codex` with `--model`. Adding the fixture requires `--share-profile` consent to send projected mastery and application context before the provider call.
