import { spawnSync } from "node:child_process";
import { lstat, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMockProvider, DraftProposalSchema, fixtureSelector, readTextbookContent, unknownMastery,
} from "@study-builder/core";
import type { Provider } from "@study-builder/core";
import { generateCommand } from "../packages/cli/src/book-commands.js";

const bin = fileURLToPath(new URL("../packages/cli/bin/study-builder.js", import.meta.url));
function cli(...args: string[]) {
  return spawnSync(process.execPath, [bin, ...args], { env: {}, encoding: "utf8", timeout: 10_000 });
}

let dir: string;
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), "study-cli-")); });
afterEach(async () => { vi.restoreAllMocks(); await rm(dir, { recursive: true, force: true }); });
const generate = (out: string, ...extra: string[]) => cli("generate", "--topic", "msa", "--out", out, ...extra);

describe("built offline CLI", () => {
  it("prints an openable manifest without a vault; inspect lists the verified titles, mastery and counts", async () => {
    const out = join(dir, "beginner");
    const made = generate(out);
    expect(made.status, made.stderr).toBe(0);
    expect(made.stderr).toBe("");
    expect(made.stdout.trim()).toBe(join(out, "bundle", "manifest.json"));
    const { job, creation } = JSON.parse(await readFile(join(out, ".study/job.json"), "utf8"));
    expect(job.status).toBe("done");
    expect(creation.request).toMatchObject({ requireOutlineApproval: false, requirePublishApproval: false });
    const book = await readTextbookContent(out);
    expect(book.manifest.referencedNotes).toEqual([]);
    const summary = cli("inspect", out);
    expect(summary.status).toBe(0);
    for (const [index, chapter] of book.manifest.chapters.entries()) {
      expect(chapter.mastery).toEqual(unknownMastery());
      for (const section of chapter.sections) expect(section.mastery).toEqual(unknownMastery());
      expect(summary.stdout).toContain(`${chapter.title} | mastery=unknown | quizItems=${book.quizzes[index].items.length} | exercises=1`);
    }
    await writeFile(join(out, "bundle", book.manifest.chapters[0].markdown.path), "changed");
    expect(cli("inspect", out)).toMatchObject({ status: 2, stdout: "", stderr: "PUBLISHED_OUTPUT\n" });
    expect(generate(out, "--resume").status).not.toBe(0);
  });

  it("uses S14 evidence at chapter and section level; identical resume does not rewrite stage checkpoints", async () => {
    const out = join(dir, "student");
    const made = generate(out, "--vault", fixtureSelector);
    expect(made.status, made.stderr).toBe(0);
    const { manifest } = await readTextbookContent(out);
    const rest = manifest.chapters.flatMap((c) => c.sections).find((s) => s.conceptId === "rest")!;
    expect(rest.mastery).toMatchObject({ level: "known", confidence: 0.85 });
    expect(rest.mastery.evidence).toHaveLength(2);
    expect(manifest.chapters[0].mastery.level).toBe("partial");
    for (const chapter of manifest.chapters) {
      for (const { mastery } of [chapter, ...chapter.sections]) {
        for (const e of mastery.evidence) expect(Object.keys(e).sort()).toEqual(["concept", "notePath", "reason"]);
      }
    }
    const stageDir = join(out, ".study/stages");
    const before = await Promise.all((await readdir(stageDir)).sort().map(async n => (await lstat(join(stageDir, n), { bigint: true })).ino));
    expect(generate(out, "--resume", "--vault", fixtureSelector)).toMatchObject({ status: 0, stdout: made.stdout });
    expect(await Promise.all((await readdir(stageDir)).sort().map(async n => (await lstat(join(stageDir, n), { bigint: true })).ino))).toEqual(before);
    expect(generate(out, "--resume").status).not.toBe(0);
    expect(JSON.parse(await readFile(made.stdout.trim(), "utf8"))).toEqual(manifest);
  });

  it("inspect refuses another internally valid book swapped into a completed OUT", async () => {
    const first = join(dir, "original");
    const second = join(dir, "different");
    expect(generate(first).status).toBe(0);
    expect(generate(second, "--vault", fixtureSelector).status).toBe(0);
    await rename(join(first, "bundle"), join(dir, "saved-original"));
    await rename(join(second, "bundle"), join(first, "bundle"));
    expect(cli("inspect", first)).toMatchObject({ status: 2, stderr: "PUBLISHED_OUTPUT\n", stdout: "" });
  });

  it("rejects a missing pack, foreign OUT, wrong topic, ambiguous options and an unapproved vault selector", async () => {
    const fresh = join(dir, "unused");
    expect(cli("generate", "--topic", "not-in-pack", "--out", fresh)).toMatchObject({ status: 2, stderr: "SOURCE_PACK_REQUIRED\n" });
    expect(generate(fresh, "--resume")).toMatchObject({ status: 2, stderr: "OUTPUT_NOT_OWNED\n" });
    expect(generate(fresh, "--vault", join(dir, "not-allowed"))).toMatchObject({ status: 2, stderr: "VAULT_NOT_ALLOWED\n" });
    for (const flags of [["--topic", "duplicate"], ["--provider", "http"], ["--out"], ["--unknown"]]) {
      expect(generate(fresh, ...flags)).toMatchObject({ status: 2, stdout: "" });
    }
    await expect(lstat(fresh)).rejects.toMatchObject({ code: "ENOENT" });
    const owned = join(dir, "owned");
    expect(generate(owned).status).toBe(0);
    expect(cli("generate", "--topic", "colors", "--sources", "fixtures/packs/colors.v1.json", "--out", owned, "--resume"))
      .toMatchObject({ status: 2, stderr: "OUTPUT_NOT_OWNED\n" });
  });

  it("refuses an OUT inside the synthetic fixture even without a --vault argument", () => {
    expect(generate(join(fixtureSelector, "would-write"))).toMatchObject({ status: 2, stderr: "VAULT_OUTPUT_OVERLAP\n" });
  });

  it("maps a real rejected draft to exit 4 and never logs provider prose", async () => {
    const mock = createMockProvider();
    const provider: Provider = { async generate(request, signal) {
      const raw = await mock.generate(request, signal);
      if (request.stage !== "draft") return raw;
      const proposal = DraftProposalSchema.parse(JSON.parse(raw));
      const block = proposal.sections[0].blocks.find((b) => b.kind === "claim")!;
      block.statement = "S11-test-only-rejected-prose";
      return JSON.stringify(proposal);
    } };
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const out = join(dir, "verification-failed");
    expect(await generateCommand(["--topic", "msa", "--out", out], provider)).toBe(4);
    expect(err.mock.calls).toEqual([[expect.stringMatching(/^job=[\da-f-]+ stage=verification error=VERIFICATION_FAILED$/)]]);
    await expect(lstat(join(out, "bundle"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("makes zero provider calls on CLI resume and maps a fresh provider failure to exit 3", async () => {
    const out = join(dir, "cached");
    expect(generate(out).status).toBe(0);
    const provider = { generate: vi.fn<Provider["generate"]>().mockRejectedValue(new Error("private-transport-diagnostic")) };
    const printed = vi.spyOn(console, "log").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await generateCommand(["--topic", "msa", "--out", out, "--resume"], provider)).toBe(0);
    expect(printed.mock.calls).toEqual([[join(out, "bundle", "manifest.json")]]);
    expect(provider.generate).not.toHaveBeenCalled();

    expect(await generateCommand(["--topic", "msa", "--out", join(dir, "fresh")], provider)).toBe(3);
    expect(provider.generate).toHaveBeenCalledTimes(1);
    expect(err.mock.calls).toEqual([[expect.stringMatching(/^job=[\da-f-]+ stage=curriculum error=PROVIDER_TRANSPORT$/)]]);
  });

  it("defaults to the mock provider and refuses a live provider plus vault without --share-profile", () => {
    const out = join(dir, "live");
    expect(generate(out, "--provider", "mock")).toMatchObject({ status: 0, stderr: "" });
    expect(generate(join(dir, "http-vault"), "--provider", "http", "--model", "fixture-model", "--vault", fixtureSelector))
      .toMatchObject({ status: 2, stderr: "PROFILE_CONSENT_REQUIRED\n", stdout: "" });
    expect(generate(join(dir, "http-model"), "--provider", "http"))
      .toMatchObject({ status: 2, stderr: "INVALID_REQUEST\n", stdout: "" });
    expect(cli("generate", "--topic", "msa", "--out", join(dir, "bad-kind"), "--provider", "other"))
      .toMatchObject({ status: 2, stderr: "INVALID_ARGUMENTS\n" });
  });

  it("documents the offline entry points in the built help", () => {
    const help = cli("--help");
    expect(help.status).toBe(0);
    for (const text of ["generate", "--vault", "--resume", "--provider", "--share-profile", "inspect",
      "export-preview --out OUT", "serve", fixtureSelector]) expect(help.stdout).toContain(text);
  });
});
