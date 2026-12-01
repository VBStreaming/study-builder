import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { publicQuizItems } from "../domain/assessment.js";
import type { TextbookContent } from "../domain/job.js";
import { previewVaultDestination } from "../vault/export-destination.js";
import { fixtureSelector, selectFixtureVault, validateFixtureOutput } from "../vault/fixture-profile.js";
import { CheckpointError, readOwnedTopic } from "./output-lease.js";
import { inspectPublishedTextbook } from "./publish.js";
import { markdownText } from "./render.js";
import { assertArtifact, hasPrivateDirectory, readArtifact, writeArtifact } from "./stage-files.js";

const indexName = "index.md";
const marker = "<!-- study-builder export-preview v1 -->\n";
const folders = ["chapters", "quizzes", "exercises"];

function readerFiles(book: TextbookContent) {
  const files = new Map<string, Buffer>();
  const index = [marker, `# ${markdownText(book.manifest.title)}`, ""];
  for (const [i, chapter] of book.manifest.chapters.entries()) {
    const { markdown, quiz, exercise } = chapter;
    const { schemaVersion, chapterId } = book.quizzes[i];
    const publicQuiz = { schemaVersion, chapterId, items: publicQuizItems(book.quizzes[i]) };
    files.set(markdown.path, Buffer.from(book.chapters[i].markdown));
    files.set(quiz.path, Buffer.from(JSON.stringify(publicQuiz, null, 2) + "\n"));
    files.set(exercise.path, Buffer.from(JSON.stringify(book.exercises[i], null, 2) + "\n"));
    index.push(`- [${markdownText(chapter.title)}](${markdown.path}) · [퀴즈](${quiz.path}) · [실습](${exercise.path})`);
  }
  files.set(indexName, Buffer.from(index.join("\n") + "\n"));

  // The projection omits all evidence fields. A custom pack or practice
  // adapter can also put a known note reference in an otherwise public string.
  const text = [...files.values()].map((bytes) => bytes.toString("utf8")).join("\n");
  // Chapter Markdown escapes punctuation, including hyphens, slashes and dots.
  const plain = text.replace(/\\([-/.])/g, "$1");
  if (plain.includes(fixtureSelector) || /(?:00-Inbox|10-Projects|20-Areas|30-Knowledge)\/[^\n]*?\.md\b/iu.test(plain)) {
    throw new CheckpointError("PUBLISHED_OUTPUT");
  }
  for (const { notePath } of book.manifest.referencedNotes) {
    if ([notePath, markdownText(notePath), JSON.stringify(notePath).slice(1, -1)].some((path) => text.includes(path))) {
      throw new CheckpointError("PUBLISHED_OUTPUT");
    }
  }
  return files;
}

/** Only retire a directory identifiable as a reader pack. Refuse links, special
 * files and unrecognized subdirectories before considering any replacement. */
async function previousPreview(dir: string, expected: ReadonlyMap<string, Buffer>) {
  if (!await hasPrivateDirectory(dir)) return "absent";
  const index = await readArtifact(join(dir, indexName));
  if (!index?.toString("utf8").startsWith(marker)) throw new CheckpointError("OUTPUT_NOT_OWNED");
  let matching = 0;
  let extra = false;
  async function checkFile(relative: string) {
    const path = join(dir, relative);
    await assertArtifact(path);
    const bytes = expected.get(relative);
    if (!bytes) extra = true;
    else if ((await readArtifact(path, bytes.length))?.equals(bytes)) matching++;
  }
  for (const name of await readdir(dir)) {
    if (folders.includes(name)) {
      const folder = join(dir, name);
      if (!await hasPrivateDirectory(folder)) throw new CheckpointError("UNSAFE_OUTPUT_PATH");
      for (const child of await readdir(folder)) await checkFile(`${name}/${child}`);
    } else {
      await checkFile(name);
    }
  }
  return !extra && matching === expected.size ? "current" : "replace";
}

async function publishPreview(out: string, files: ReadonlyMap<string, Buffer>) {
  const target = join(out, "export-preview");
  const previous = await previousPreview(target, files);
  if (previous === "current") return;
  const staging = await mkdtemp(join(out, ".export-preview-"));
  try {
    for (const folder of folders) await mkdir(join(staging, folder), { mode: 0o700 });
    for (const [path, bytes] of files) await writeArtifact(join(staging, path), bytes);
    if (previous === "absent") {
      try {
        await rename(staging, target);
      } catch (error) {
        // Concurrent exports of the same immutable book may finish first.
        if (await previousPreview(target, files) !== "current") throw error;
      }
    } else {
      // Node rename cannot replace a nonempty directory. Exchange both names
      // in one filesystem operation, with no copy or remove-then-rename fallback.
      await promisify(execFile)("/usr/bin/mv", ["--exchange", "--no-copy", "-T", "--", staging, target], { env: {} });
    }
  } finally {
    // After an exchange this is the retired pack. A kill may leave a hidden
    // sibling, but the openable index always belongs to one complete tree.
    await rm(staging, { recursive: true, force: true }).catch(() => {});
  }
}

export async function exportPreview(options: { out: string; vault?: string }) {
  const vault = options.vault === undefined ? undefined : selectFixtureVault(options.vault);
  const out = await validateFixtureOutput(options.out);
  const topic = await readOwnedTopic(out);
  const book = await inspectPublishedTextbook(out);
  if (book.manifest.topic !== topic) throw new CheckpointError("OUTPUT_NOT_OWNED");
  const files = readerFiles(book);
  const proposal = vault === undefined ? undefined
    : await previewVaultDestination(vault, topic, book.manifest.chapters.map(({ id }) => id));
  try {
    await publishPreview(out, files);
  } catch (error) {
    if (error instanceof CheckpointError) throw error;
    throw new CheckpointError("OUTPUT_IO");
  }
  return { indexPath: join(out, "export-preview", indexName), proposal };
}
