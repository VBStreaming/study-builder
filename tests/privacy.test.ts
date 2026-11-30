import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AssessmentProviderInputSchema, createMockProvider, DraftProviderInputSchema, fixtureSelector,
  inferLearnerProfile, OutlineProviderInputSchema, prepareStudyInput, readTextbookContent,
  runTextbookPipeline, scanVault,
} from "@study-builder/core";
import type { Provider, ProviderRequest } from "@study-builder/core";
import { generateCommand } from "../packages/cli/src/book-commands.js";

let root: string;
beforeEach(async () => { root = await mkdtemp(join(tmpdir(), "study-privacy-")); });
afterEach(async () => {
  vi.restoreAllMocks();
  await rm(root, { recursive: true, force: true });
});

const proseCanary = "S15-synthetic-prose";
const aliasCanary = "S15-synthetic-alias";
const credentialCanary = "S15-synthetic-credential";
const providerCanary = "S15-synthetic-provider-response";
const projectPath = "10-Projects/S15 Named Project.md";
const notePath = "30-Knowledge/S15 Named Protocol.md";
const secretPath = "10-Projects/S15 Filtered Project.md";

async function syntheticNotes(vault: string) {
  const notes = [
    [projectPath, "---\ntype: project\nstatus: active\ntags: [loan-service, spring, homelab]\n---\n"
      + `## Implementation\nUsed [[${aliasCanary}#Explanation]].\n`],
    [notePath, `---\ntags: [rest]\naliases: [${aliasCanary}]\n---\n## Explanation\n${proseCanary}\n`],
    [secretPath, "---\ntype: project\nstatus: active\ntags: [batch-job, docker]\n---\n"
      + `password: ${credentialCanary}\n`],
  ];
  for (const [path, text] of notes) {
    const file = join(vault, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, text);
  }
  return notes;
}

describe("S15 privacy boundaries", () => {
  it("sends only bounded provider projections on every stage and retry; keeps used paths local and the vault read-only", async () => {
    const vault = join(root, "s15-vault-root");
    const out = join(root, "personalized");
    const notes = await syntheticNotes(vault);
    const { pack } = await prepareStudyInput({ topic: "msa" });
    const profile = inferLearnerProfile(await scanVault(vault, pack), pack);
    const seen: ProviderRequest[] = [];
    const failed = new Set<ProviderRequest["stage"]>();
    const mock = createMockProvider();
    const provider: Provider = {
      async generate(request, signal) {
        seen.push(structuredClone(request));
        if (!failed.has(request.stage)) {
          failed.add(request.stage);
          return providerCanary; // Deliberately not JSON; never echo a response into repair.
        }
        return mock.generate(request, signal);
      },
    };

    await runTextbookPipeline({ topic: "msa", out, vault, profile }, provider);
    expect(seen.map(({ stage }) => stage)).toEqual([
      "outline", "outline", "draft", "draft", "draft", "assess", "assess", "assess",
    ]);
    const context = { projectKind: "loan-service", stack: ["spring"], infra: ["homelab"] };
    const inputSchemas = {
      outline: OutlineProviderInputSchema, draft: DraftProviderInputSchema, assess: AssessmentProviderInputSchema,
    };
    for (const stage of failed) {
      const calls = seen.filter((request) => request.stage === stage);
      expect(calls[0].repair).toBeUndefined();
      expect(calls[1].repair).toEqual({ issues: [{ code: "INVALID_JSON", path: [] }] });
      expect(calls[1].input).toEqual(calls[0].input);
      for (const { input } of calls) {
        expect(inputSchemas[stage].safeParse(input).success).toBe(true);
        expect(input).toMatchObject({ context });
      }
      const serialized = JSON.stringify(calls);
      for (const canary of [vault, projectPath, notePath, secretPath, proseCanary, aliasCanary, credentialCanary, providerCanary]) {
        expect(serialized).not.toContain(canary);
      }
      expect(serialized).not.toMatch(/"(?:notePath|supportingNotes|evidence|confidence|excerpt|aliases|reason|hiddenCases)"/u);
    }
    expect(seen[0].input).toMatchObject({ knowledge: expect.arrayContaining([{ conceptId: "rest", level: "known" }]) });
    expect(seen.find(({ stage }) => stage === "draft")?.input).toMatchObject({
      sections: expect.arrayContaining([expect.objectContaining({ conceptId: "rest", level: "known" })]),
    });
    expect(seen.find(({ stage }) => stage === "assess")?.input).toMatchObject({
      objectives: expect.arrayContaining([expect.objectContaining({ id: "design-resource-uri", level: "known" })]),
    });

    const book = await readTextbookContent(out);
    expect(book.manifest.referencedNotes).toEqual([
      { notePath: projectPath, concepts: ["rest"] },
      { notePath, concepts: ["rest"] },
    ]);
    const readerContent = JSON.stringify([book.chapters, book.quizzes, book.exercises]);
    for (const canary of [vault, projectPath, notePath, secretPath, proseCanary, aliasCanary, credentialCanary, providerCanary]) {
      expect(readerContent).not.toContain(canary);
    }
    const stageDir = join(out, ".study", "stages");
    const stageArtifacts = (await readdir(stageDir)).map((name) => join(stageDir, name));
    for (const artifact of [...stageArtifacts, join(out, "bundle", "manifest.json")]) {
      const privateStore = await readFile(artifact, "utf8");
      for (const canary of [vault, secretPath, proseCanary, aliasCanary, credentialCanary, providerCanary]) {
        expect(privateStore).not.toContain(canary);
      }
    }
    const paths = await readdir(vault, { recursive: true });
    expect(paths.sort()).toEqual(["10-Projects", "30-Knowledge", ...notes.map(([path]) => path)].sort());
    for (const [path, before] of notes) expect(await readFile(join(vault, path), "utf8")).toBe(before);
  });

  it.each(["codex", "http"] as const)("fails closed before calling the %s provider port with vault input", async (kind) => {
    const generate = vi.fn<Provider["generate"]>().mockRejectedValue(new Error("unexpected outbound provider call"));
    const out = join(root, kind);
    await expect(runTextbookPipeline({
      topic: "msa", out, vault: fixtureSelector, provider: { kind, model: "fixture-only" },
    }, { generate })).rejects.toMatchObject({ code: "PROFILE_CONSENT_REQUIRED" });
    expect(generate).not.toHaveBeenCalled();
    expect(await readdir(root)).toEqual([]);
  });

  it("sanitizes repeated provider errors in the vault-enabled CLI and persisted job status", async () => {
    const generate = vi.fn<Provider["generate"]>().mockResolvedValue(providerCanary);
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const out = join(root, "cli");
    const status = await generateCommand(["--topic", "msa", "--vault", fixtureSelector, "--out", out], { generate });
    expect(status).toBe(3);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(generate.mock.calls)).not.toMatch(/fixture-local-plain-prose|HTTP Review|Loan Lab|S15-synthetic-provider-response/u);
    expect(log).not.toHaveBeenCalled();
    expect(error.mock.calls).toEqual([[expect.stringMatching(
      /^job=[a-f0-9-]+ stage=curriculum error=INVALID_STAGE_OUTPUT$/,
    )]]);
    const persisted = await readFile(join(out, ".study", "job.json"), "utf8");
    expect(JSON.parse(persisted)).toMatchObject({
      job: { status: "failed", stage: "curriculum", error: { code: "INVALID_STAGE_OUTPUT", retryable: false } },
    });
    expect(persisted).not.toMatch(/fixture-local-plain-prose|HTTP Review|Loan Lab|S15-synthetic-provider-response/u);
    expect(await readdir(out)).toEqual([".study"]);
  });
});
