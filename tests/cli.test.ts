import { spawnSync } from "node:child_process";
import { lstat, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CODEX_CONFIG_OVERRIDES, CODEX_REQUIRED_FLAGS, createMockProvider, DraftProposalSchema,
  fixtureSelector, readTextbookContent, unknownMastery,
} from "@study-builder/core";
import type { Provider } from "@study-builder/core";
import { generateCommand } from "../packages/cli/src/book-commands.js";
import { parseServeOptions } from "../packages/cli/src/serve-options.js";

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
    expect(summary.stdout.split("\n").filter((line) => line.startsWith("warning=")))
      .toEqual(["warning=UNKNOWN_CHAPTER_LINK chapter=chapter-2 target=./missing.md"]);
    for (const [index, chapter] of book.manifest.chapters.entries()) {
      expect(chapter.mastery).toEqual(unknownMastery());
      for (const section of chapter.sections) expect(section.mastery).toEqual(unknownMastery());
      expect(summary.stdout).toContain(`${chapter.title} | mastery=unknown | quizItems=${book.quizzes[index].items.length} | exercises=1`);
    }
    await writeFile(join(out, "bundle", book.manifest.chapters[0].markdown.path), "changed");
    expect(cli("inspect", out)).toMatchObject({ status: 2, stdout: "", stderr: "PUBLISHED_OUTPUT\n" });
    expect(generate(out, "--resume").status).not.toBe(0);
  });

  it("inspects a book with a known chapter-file link and escaped literal links without a warning", async () => {
    const out = join(dir, "colors");
    const mock = createMockProvider();
    const provider: Provider = { async generate(request, signal) {
      const raw = await mock.generate(request, signal);
      if (request.stage !== "draft") return raw;
      const draft = DraftProposalSchema.parse(JSON.parse(raw));
      draft.sections[0].blocks.push({
        kind: "illustration",
        prompt: String.raw`Review [this chapter](./${draft.chapterId}.md). Compare with the literal \[text](./literal.md).`,
      });
      return JSON.stringify(draft);
    } };
    vi.spyOn(console, "log").mockImplementation(() => {});
    expect(await generateCommand(["--topic", "colors", "--sources", "fixtures/packs/colors.v1.json", "--out", out], provider)).toBe(0);
    const { chapters } = await readTextbookContent(out);
    expect(chapters[0].markdown).toContain(`[this chapter](./${chapters[0].id}.md)`);
    const summary = cli("inspect", out);
    expect(summary).toMatchObject({ status: 0, stderr: "" });
    expect(summary.stdout).toContain("quizItems=2");
    expect(summary.stdout).not.toContain("warning=");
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
    const serve = cli("serve", "--help");
    expect(serve.status).toBe(0);
    for (const text of ["--provider mock|codex|http", "--model", "--base-url", "STUDY_BUILDER_BASE_URL", "STUDY_BUILDER_API_KEY"]) {
      expect(serve.stdout).toContain(text);
    }
  });

  it.each([
    ["INVALID_ARGUMENTS", "--provider", "other"],
    ["INVALID_ARGUMENTS", "--provider", "mock", "--model", "m"],
    ["INVALID_ARGUMENTS", "--base-url", "https://example.invalid"],
    ["INVALID_ARGUMENTS", "--port", "65536"],
    ["INVALID_ARGUMENTS", "--port", "0", "--port", "4317"],
    ["INVALID_ARGUMENTS", "--api-key", "synthetic-input"],
    ["INVALID_PROVIDER_INPUT", "--provider", "http"],
    ["INVALID_PROVIDER_INPUT", "--provider", "http", "--model", "m"],
    ["INVALID_PROVIDER_INPUT", "--provider", "http", "--model", "m", "--base-url", "http://example.invalid"],
    ["INVALID_PROVIDER_INPUT", "--provider", "http", "--model", "m", "--base-url", "http://127.0.0.1:0/v1"],
    ["INVALID_PROVIDER_INPUT", "--provider", "codex"],
    ["INVALID_PROVIDER_INPUT", "--provider", "codex", "--model", "m"],
  ])("exits 2 before serving invalid startup flags (%s %s %s)", (code, ...flags) => {
    expect(cli("serve", ...flags)).toMatchObject({ status: 2, stdout: "", stderr: code + "\n" });
  });

  it("reads no provider settings for mock and resolves HTTP options without an outbound request", async () => {
    const unreadable = new Proxy({}, { get() { throw new Error("unexpected environment access"); } });
    expect(await parseServeOptions(["--port", "0"], unreadable)).toEqual({ port: 0 });
    expect(await parseServeOptions(["--provider", "mock"], unreadable)).toEqual({ port: undefined });

    const env = { STUDY_BUILDER_BASE_URL: "https://env.example.invalid/v1" };
    const send = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify({
      choices: [{ message: { content: "{}" } }],
    })));
    for (const override of [undefined, "https://flag.example.invalid/v1"]) {
      const flags = ["--provider", "http", "--model", "test-model"];
      if (override) flags.push("--base-url", override);
      const { liveProvider } = await parseServeOptions(flags, env);
      expect(liveProvider).toMatchObject({ kind: "http", model: "test-model" });
      await liveProvider!.adapter.generate({ stage: "outline", promptVersion: 1, input: {} });
      const [url, body] = send.mock.lastCall!;
      expect(url).toBe((override ?? env.STUDY_BUILDER_BASE_URL) + "/chat/completions");
      expect(JSON.parse(String(body?.body)).model).toBe("test-model");
    }
  });

  it("enables Codex only for an attested executable and model with all required capabilities", async () => {
    const executable = join(dir, "test-only-codex");
    await writeFile(executable, "test placeholder", { mode: 0o700 });
    const flags = ["--provider", "codex", "--model", "test-model"];
    const config = { executable, model: "test-model", capabilities: {
      flags: CODEX_REQUIRED_FLAGS, sandboxModes: ["read-only"], approvalPolicies: ["never"],
      configOverrides: CODEX_CONFIG_OVERRIDES, noTools: true,
    } };
    const options = (value: unknown) => parseServeOptions(flags, { STUDY_BUILDER_CODEX_CONFIG: JSON.stringify(value) });
    expect((await options(config)).liveProvider).toMatchObject({ kind: "codex", model: "test-model" });
    for (const change of [{ model: "other" }, { executable: join(dir, "missing") },
      { capabilities: { ...config.capabilities, noTools: false } }, { capabilities: { ...config.capabilities, flags: [] } }]) {
      await expect(options({ ...config, ...change })).rejects.toMatchObject({ code: "INVALID_PROVIDER_INPUT" });
    }
  });
});
