import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, readlink, realpath, rename, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  defaultPracticeAdapter, fixtureSelector, inferLearnerProfile, PracticeSpecSchema, prepareStudyInput,
  readTextbookContent, runTextbookPipeline, scanVault,
} from "@study-builder/core";
import type { PracticeAdapter } from "@study-builder/core";

const repo = fileURLToPath(new URL("../", import.meta.url));
const destination = "30-Knowledge/Textbooks/msa/";
const hiddenCanary = "S16-synthetic-hidden-input";
let root: string;
let out: string;
let preview: string;

beforeEach(async () => {
  root = await mkdtemp(join(await realpath(tmpdir()), "study-export-preview-"));
  out = join(root, "out");
  preview = join(out, "export-preview");
});
afterEach(async () => { await rm(root, { recursive: true, force: true }); });

function cli(args: string[], installation = repo) {
  const result = spawnSync(process.execPath, [join(installation, "packages/cli/bin/study-builder.js"), ...args], {
    cwd: installation, env: {}, encoding: "utf8", timeout: 10_000,
  });
  if (result.error) throw result.error;
  return result;
}
function exportPreview() {
  return cli(["export-preview", "--out", out]);
}

async function tree(path: string, includeSymlinks = false) {
  const entries = await readdir(path, { recursive: true, withFileTypes: true });
  return new Map(await Promise.all(entries.map(async (entry) => {
    const file = join(entry.parentPath, entry.name);
    const name = relative(path, file).replaceAll("\\", "/");
    if (includeSymlinks && entry.isSymbolicLink()) return [name, "link:" + await readlink(file)] as const;
    if (!entry.isDirectory() && !entry.isFile()) throw new Error("unexpected entry in test tree");
    const hash = entry.isFile() ? createHash("sha256").update(await readFile(file)).digest("hex") : null;
    return [name, hash] as const;
  })));
}

async function portableText(path: string, contents: Map<string, string | null>) {
  const text: string[] = [];
  for (const [file, hash] of contents) {
    text.push(file);
    if (hash !== null) text.push(await readFile(join(path, file), "utf8"));
  }
  return text.join("\n");
}

function expectPublic(text: string, canaries: string[] = []) {
  for (const value of [fixtureSelector, ".study/", ...canaries]) expect(text).not.toContain(value);
  expect(text).not.toMatch(/"(?:correctIndex|rationale|hiddenSet|cases|evidence|notePath|referencedNotes|supportingNotes)"\s*:/u);
}

// The selector resolves relative to the installed module. Relocate the built CLI and
// core together so a real collision can be created in a disposable fixture copy.
async function fixtureInstallation() {
  const install = join(root, "installation");
  for (const path of [
    "packages/core/package.json", "packages/core/dist", "packages/cli/package.json",
    "packages/cli/bin", "packages/cli/dist", fixtureSelector,
  ]) {
    await cp(join(repo, path), join(install, path), { recursive: true });
  }
  const modules = join(install, "node_modules");
  await mkdir(join(modules, "@study-builder"), { recursive: true });
  await symlink(join(install, "packages/core"), join(modules, "@study-builder/core"), "dir");
  await symlink(join(repo, "node_modules/zod"), join(modules, "zod"), "dir");
  const previewWithVault = (output: string) => cli(["export-preview", "--out", output, "--vault", fixtureSelector], install);
  return { install, vault: join(install, fixtureSelector), previewWithVault };
}

const practiceAdapter: PracticeAdapter = {
  ...defaultPracticeAdapter,
  build(chapter) {
    const spec = PracticeSpecSchema.parse(defaultPracticeAdapter.build(chapter));
    spec.hiddenSet.cases[0].input = hiddenCanary;
    return spec;
  },
};

describe("built export-preview CLI", { timeout: 15_000 }, () => {
  it("creates a portable reader pack with linked chapters, unanswered quizzes and public exercises", async () => {
    await runTextbookPipeline({ topic: "MSA", out });
    const book = await readTextbookContent(out);
    const published = await tree(join(out, "bundle"));
    const checkpoints = await tree(join(out, ".study"));
    const result = exportPreview();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout.trimEnd().split("\n").at(-1)).toBe(join(preview, "index.md"));

    const first = await tree(preview);
    const originalDirectory = await lstat(preview, { bigint: true });
    await writeFile(join(preview, book.manifest.chapters[0].quiz.path), "S16-edited-preview-quiz");
    expect(exportPreview()).toMatchObject({ status: 0, stdout: result.stdout, stderr: "" });
    expect((await lstat(preview, { bigint: true })).ino).not.toBe(originalDirectory.ino);
    expect(await tree(preview)).toEqual(first);
    expect(await tree(join(out, "bundle"))).toEqual(published);
    expect(await tree(join(out, ".study"))).toEqual(checkpoints);

    const portable = join(root, "relocated-reader");
    await rename(preview, portable);
    expectPublic(await portableText(portable, first), [root, repo]);
    expectPublic(result.stdout.trimEnd().split("\n").slice(0, -1).join("\n"), [root, repo]);
    const index = await readFile(join(portable, "index.md"), "utf8");
    const files = ["index.md"];
    for (const [i, chapter] of book.manifest.chapters.entries()) {
      for (const ref of [chapter.markdown, chapter.quiz, chapter.exercise]) {
        files.push(ref.path);
        expect(index.includes(`](${ref.path})`) || index.includes(`](./${ref.path})`)).toBe(true);
      }
      const markdown = await readFile(join(portable, chapter.markdown.path), "utf8");
      for (const section of chapter.sections) expect(markdown).toContain(`id="${section.id}"`);
      const quiz = book.quizzes[i];
      expect(JSON.parse(await readFile(join(portable, chapter.quiz.path), "utf8"))).toMatchObject({
        chapterId: chapter.id,
        items: quiz.items.map(({ correctIndex: _answer, rationale: _explanation, ...publicItem }) => publicItem),
      });
      expect(JSON.parse(await readFile(join(portable, chapter.exercise.path), "utf8"))).toEqual(book.exercises[i]);
    }
    expect([...first].filter(([, hash]) => hash !== null).map(([name]) => name).sort()).toEqual(files.sort());
  });

  it("reports collisions in the selected fixture without changing any vault bytes or leaking local data", async () => {
    const { install, vault, previewWithVault } = await fixtureInstallation();
    const { pack } = await prepareStudyInput({ topic: "msa" });
    const flagged = "30-Knowledge/S16 Filtered Note.md";
    const fakeCredential = "S16-invented-marker-never-a-real-credential";
    await writeFile(join(vault, flagged), `---\ntags: [REST]\n---\n## Explanation\npassword: ${fakeCredential}\n`);
    const scanned = await scanVault(vault, pack);
    expect(scanned.notes.map(({ notePath }) => notePath)).not.toContain(flagged);
    const profile = inferLearnerProfile(scanned, pack);
    const { manifest } = await runTextbookPipeline({ topic: "msa", out, vault, profile, practiceAdapter });
    const notePaths = manifest.referencedNotes.map(({ notePath }) => notePath);
    expect(notePaths).toContain("30-Knowledge/HTTP Review.md");
    expect(await readFile(join(out, ".study/assessment/chapter-1.json"), "utf8")).toContain(hiddenCanary);

    const fresh = await tree(vault);
    const first = previewWithVault(out);
    expect(first.status, first.stderr).toBe(0);
    expect(first.stdout.split("\n")).toContain("collisions=0");
    expect(await tree(vault)).toEqual(fresh);

    const colliding = destination + "chapter-1.md";
    const collisionBody = "S16-synthetic-existing-textbook";
    await mkdir(join(vault, destination), { recursive: true });
    await writeFile(join(vault, destination, "Chapter-1.MD"), collisionBody);
    const before = await tree(vault);
    const result = previewWithVault(out);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toBe("");
    const lines = result.stdout.split("\n");
    expect(lines).toContain(`destination=${destination}`);
    for (const { id } of manifest.chapters) expect(lines).toContain(`chapter=${id}.md`);
    expect(lines.map((line) => line.replace(/\/$/u, ""))).toContain(`collision=${destination.slice(0, -1)}`);
    expect(lines).toContain(`collision=${colliding}`);
    expect(lines).not.toContain(`collision=${destination}chapter-2.md`);
    expect(await tree(vault)).toEqual(before);

    const packBeforeFailure = await tree(preview);
    const exported = await portableText(preview, packBeforeFailure);
    expectPublic(exported, [root, repo]);
    expectPublic([exported, first.stdout, first.stderr, result.stdout, result.stderr].join("\n"), [
      ...notePaths, vault, flagged, fakeCredential, hiddenCanary, collisionBody, "Chapter-1.MD",
      "fixture-local-plain-prose", "fixture-invalid-metadata-marker", "HTTP 초안", "대출 실습",
    ]);

    await writeFile(join(out, "bundle/quizzes/chapter-1.json"), "damaged synthetic quiz");
    expect(previewWithVault(out)).toMatchObject({ status: 2, stdout: "", stderr: "PUBLISHED_OUTPUT\n" });
    expect(await tree(preview)).toEqual(packBeforeFailure);
    expect(await tree(vault)).toEqual(before);

    const alias = join(root, "linked-to-vault");
    await symlink(vault, alias, "dir");
    for (const [path, code] of [
      [join(vault, "unused"), "VAULT_OUTPUT_OVERLAP"],
      [join(alias, "unused"), "UNSAFE_OUTPUT_PATH"],
    ]) {
      expect(cli(["export-preview", "--out", path], install)).toMatchObject({ status: 2, stdout: "", stderr: code + "\n" });
      expect(await tree(vault)).toEqual(before);
      expect(previewWithVault(path)).toMatchObject({ status: 2, stdout: "", stderr: code + "\n" });
      expect(await tree(vault)).toEqual(before);
    }
  });

  it("rejects an evidence path embedded in public exercise prose before writing or printing", async () => {
    const { install, vault } = await fixtureInstallation();
    const { pack } = await prepareStudyInput({ topic: "msa" });
    const before = await tree(vault);
    const profile = inferLearnerProfile(await scanVault(vault, pack), pack);
    const leaked = "30-Knowledge/HTTP Review.md";
    const adapter: PracticeAdapter = {
      ...defaultPracticeAdapter,
      build(chapter) {
        const spec = PracticeSpecSchema.parse(defaultPracticeAdapter.build(chapter));
        return { ...spec, problem: `Read ${leaked} before attempting this exercise.` };
      },
    };
    const { manifest } = await runTextbookPipeline({ topic: "msa", out, vault, profile, practiceAdapter: adapter });
    expect(manifest.referencedNotes.map(({ notePath }) => notePath)).toContain(leaked);
    expect((await readTextbookContent(out)).exercises[0].problem).toContain(leaked);
    for (const flags of [[], ["--vault", fixtureSelector]]) {
      expect(cli(["export-preview", "--out", out, ...flags], install)).toMatchObject({
        status: 2, stdout: "", stderr: "PUBLISHED_OUTPUT\n",
      });
      await expect(lstat(preview)).rejects.toMatchObject({ code: "ENOENT" });
      expect(await tree(vault)).toEqual(before);
    }
  });

  it("refuses missing, copied, unpublished and swapped outputs without touching the selected vault", async () => {
    const { vault, previewWithVault } = await fixtureInstallation();
    const before = await tree(vault);
    async function expectRefused(output: string, code: string) {
      expect(previewWithVault(output)).toMatchObject({ status: 2, stdout: "", stderr: code + "\n" });
      await expect(lstat(join(output, "export-preview"))).rejects.toMatchObject({ code: "ENOENT" });
      expect(await tree(vault)).toEqual(before);
    }
    await expectRefused(out, "OUTPUT_NOT_OWNED");
    await expect(lstat(out)).rejects.toMatchObject({ code: "ENOENT" });
    await runTextbookPipeline({ topic: "msa", out });
    const copy = join(root, "copied-out");
    await cp(out, copy, { recursive: true });
    await expectRefused(copy, "OUTPUT_NOT_OWNED");

    const other = join(root, "other");
    await runTextbookPipeline({ topic: "msa", out: other, caps: { chapters: 1, sectionsPerChapter: 1 } });
    await rename(join(out, "bundle"), join(root, "original-bundle"));
    await rename(join(other, "bundle"), join(out, "bundle"));
    await expectRefused(out, "PUBLISHED_OUTPUT");

    await unlink(join(out, ".study/stages/06-publish.json"));
    await expectRefused(out, "NOT_PUBLISHED");
  });

  it("refuses a linked chapter at the proposed destination before publishing the preview", async () => {
    const { vault, previewWithVault } = await fixtureInstallation();
    await runTextbookPipeline({ topic: "msa", out });
    await mkdir(join(vault, destination), { recursive: true });
    const target = join(root, "outside-the-vault.md");
    const link = join(vault, destination, "chapter-1.md");
    const body = "S16-synthetic-link-target";
    await writeFile(target, body);
    await symlink(target, link, "file");
    const before = await tree(vault, true);
    const linkStat = await lstat(link, { bigint: true });
    expect(previewWithVault(out)).toMatchObject({ status: 2, stdout: "", stderr: "VAULT_SCAN_UNAVAILABLE\n" });
    await expect(lstat(preview)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await tree(vault, true)).toEqual(before);
    expect((await lstat(link, { bigint: true })).ino).toBe(linkStat.ino);
    expect(await readFile(target, "utf8")).toBe(body);
  });

  it("preserves foreign files and refuses a symlinked preview", async () => {
    const { vault, previewWithVault } = await fixtureInstallation();
    const vaultBefore = await tree(vault);
    await runTextbookPipeline({ topic: "msa", out });
    await mkdir(preview);
    await writeFile(join(preview, "index.md"), "S16-foreign-index");
    await writeFile(join(preview, "foreign.txt"), "S16-foreign-file");
    const before = await tree(preview);
    expect(previewWithVault(out)).toMatchObject({ status: 2, stdout: "", stderr: expect.stringMatching(/^[A-Z_]+\n$/u) });
    expect(await tree(vault)).toEqual(vaultBefore);
    expect(await tree(preview)).toEqual(before);
    const target = join(root, "foreign");
    await rename(preview, target);
    await symlink(target, preview, "dir");
    expect(previewWithVault(out)).toMatchObject({ status: 2, stdout: "", stderr: "UNSAFE_OUTPUT_PATH\n" });
    expect(await tree(vault)).toEqual(vaultBefore);
    expect((await lstat(preview)).isSymbolicLink()).toBe(true);
    expect(await tree(target)).toEqual(before);
  });

  it("rejects ambiguous arguments and unapproved selectors before creating any output", async () => {
    const { vault, install } = await fixtureInstallation();
    const before = await tree(vault);
    for (const args of [[], ["--out"], ["--out", out, "--out", out], ["--out", out, "--apply"]]) {
      expect(cli(["export-preview", "--vault", fixtureSelector, ...args], install))
        .toMatchObject({ status: 2, stdout: "", stderr: "INVALID_ARGUMENTS\n" });
      expect(await tree(vault)).toEqual(before);
    }
    expect(cli(["export-preview", "--out", out, "--vault", join(root, "unapproved")], install)).toMatchObject({
      status: 2, stdout: "", stderr: "VAULT_NOT_ALLOWED\n",
    });
    expect(await tree(vault)).toEqual(before);
    await expect(lstat(out)).rejects.toMatchObject({ code: "ENOENT" });
  });
});
