import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AssessmentProviderInputSchema, canonicalJson, CODEX_CONFIG_OVERRIDES, createCodexProvider,
  createFoundationStages, createHttpProvider, createMockProvider, DraftProviderInputSchema,
  fixtureSelector, inferLearnerProfile, OutlineProposalSchema, OutlineProviderInputSchema,
  prepareStudyInput, projectKnowledge, projectSafeProfile, readTextbookContent,
  runCheckpointStages, runCurriculumPipeline, runTextbookPipeline, scanVault,
} from "@study-builder/core";
import type { CodexProcessDriver, LearnerProfile, Provider, ProviderRequest } from "@study-builder/core";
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

const local = {
  notePath: "10-Projects/Synthetic Private Ledger.md",
  supportingNote: "20-Areas/Synthetic Review.md",
  alias: "Synthetic Private Alias",
  reason: "Synthetic local mastery explanation.",
  prose: "Synthetic note text for a local study plan.",
  slug: "synthetic-private-alias",
};

const profile = {
  schemaVersion: 1 as const,
  knowledge: [{
    conceptId: "rest",
    mastery: {
      level: "known" as const,
      confidence: 0.85,
      evidence: [{ concept: "rest", notePath: local.notePath, reason: local.reason }],
    },
    aliases: [local.alias],
  }],
  context: {
    projectKind: "loan-service" as const,
    stack: ["spring" as const], infra: ["docker" as const],
    supportingNotes: [local.supportingNote],
    projectName: local.alias,
  },
  noteBody: local.prose,
};
const expectedProfile = {
  knowledge: [{ conceptId: "rest", level: "known" }],
  context: { projectKind: "loan-service", stack: ["spring"], infra: ["docker"] },
};

function fault(code: "INVALID_PROVIDER_INPUT" | "PROFILE_CONSENT_REQUIRED") {
  return expect.objectContaining({ name: "ProviderFault", code, message: code });
}

function expectNoLocalValues(text: string) {
  for (const value of Object.values(local)) expect(text).not.toContain(value);
}

describe("outbound learner profile", () => {
  it("projects only catalog IDs, mastery levels and application vocabulary", () => {
    expect(projectKnowledge(profile)).toStrictEqual(expectedProfile.knowledge);
    expect(projectSafeProfile(profile)).toStrictEqual(expectedProfile);
    expect(projectSafeProfile({ schemaVersion: 1, knowledge: [] })).toStrictEqual({ knowledge: [] });
    expectNoLocalValues(JSON.stringify(projectSafeProfile(profile)));
  });

  it("supports IDs from an explicitly supplied source pack", () => {
    const concepts = [{ id: "color-mixing", label: "Color mixing", aliases: ["Mixing"] }];
    const customProfile = {
      schemaVersion: 1 as const,
      knowledge: [{ conceptId: "color-mixing", mastery: { level: "unknown" as const, confidence: 0, evidence: [] } }],
    };
    const knowledge = [{ conceptId: "color-mixing", level: "unknown" }];
    expect(projectKnowledge(customProfile, concepts)).toStrictEqual(knowledge);
    expect(projectSafeProfile(customProfile, concepts)).toStrictEqual({ knowledge });
  });

  it.each([local.notePath, local.slug])("refuses a non-catalog concept ID %s", (conceptId) => {
    const unknown = { ...profile, knowledge: [{ ...profile.knowledge[0], conceptId }] };
    expect(() => projectKnowledge(unknown)).toThrow(fault("INVALID_PROVIDER_INPUT"));
    expect(() => projectSafeProfile(unknown)).toThrow(fault("INVALID_PROVIDER_INPUT"));
  });

  it.each([
    { knowledge: [{ ...profile.knowledge[0], mastery: { ...profile.knowledge[0].mastery, level: local.prose } }] },
    { context: { ...profile.context, projectKind: local.alias } },
    { context: { ...profile.context, stack: [local.slug] } },
    { context: { ...profile.context, infra: [local.slug] } },
  ])("refuses runtime values outside the mastery and context vocabularies", (overrides) => {
    expect(() => projectSafeProfile({ ...profile, ...overrides } as LearnerProfile))
      .toThrow(fault("INVALID_PROVIDER_INPUT"));
  });
});

const reply = '{"ok":true}';
const model = "fixture-model";
const capabilities = {
  flags: [
    "--model", "--skip-git-repo-check", "--sandbox", "--ephemeral", "--ignore-user-config",
    "--ignore-rules", "--strict-config", "--output-last-message", "-c",
  ],
  approvalPolicies: ["never"], sandboxModes: ["read-only"], noTools: true,
  configOverrides: CODEX_CONFIG_OVERRIDES,
};

function outlineRequest(input: ProviderRequest["input"], repairPath?: readonly (string | number)[]) {
  return {
    stage: "outline", promptVersion: 1, input,
    ...(repairPath && { repair: { issues: [{ code: "INVALID_TYPE" as const, path: repairPath }] } }),
  } satisfies ProviderRequest;
}

function observeTransport(kind: "http" | "codex", options: { hasVault?: boolean; shareProfile?: boolean }) {
  const driver = vi.fn<CodexProcessDriver>(async (spawn) => {
    await writeFile(join(spawn.cwd, "last-message.txt"), reply);
    return { exitCode: 0 };
  });
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json({
    choices: [{ finish_reason: "stop", message: { role: "assistant", content: reply } }],
  }));
  const create = () => kind === "http"
    ? createHttpProvider({ baseUrl: "https://study.invalid/v1", model, fetch, ...options })
    : createCodexProvider({ executable: "/synthetic/bin/codex", model, driver, capabilities, ...options });
  return {
    send: async (request: ProviderRequest) => create().generate(request),
    expectNoCalls() {
      expect(fetch).not.toHaveBeenCalled();
      expect(driver).not.toHaveBeenCalled();
    },
    expectRequest(request: ReturnType<typeof outlineRequest>) {
      if (kind === "http") {
        expect(fetch).toHaveBeenCalledTimes(1);
        const [[url, init]] = fetch.mock.calls;
        const body = JSON.parse(String(init?.body));
        expect(body.messages.filter((message: { role: string }) => message.role === "user"))
          .toStrictEqual([{ role: "user", content: canonicalJson(request) }]);
        expectNoLocalValues(JSON.stringify([String(url), Object.fromEntries(new Headers(init?.headers)), body]));
      } else {
        expect(driver).toHaveBeenCalledTimes(1);
        const [[spawn]] = driver.mock.calls;
        expect(spawn.stdin).toBe(canonicalJson(request));
        expectNoLocalValues(JSON.stringify(spawn));
      }
    },
  };
}

describe.each(["http", "codex"] as const)("%s vault consent", (kind) => {
  it.each([{}, { shareProfile: false }])("calls no transport without explicit sharing consent", async (options) => {
    const transport = observeTransport(kind, { hasVault: true, ...options });
    await expect(transport.send(outlineRequest(projectSafeProfile(profile))))
      .rejects.toThrow(fault("PROFILE_CONSENT_REQUIRED"));
    transport.expectNoCalls();
  });

  it.each([
    ["local profile", profile],
    ["unprojected knowledge", { knowledge: profile.knowledge }],
    ["local context", { ...expectedProfile, context: profile.context }],
    ["nested evidence", { ...expectedProfile, extra: { evidence: profile.knowledge[0].mastery.evidence } }],
    ["freeform note", { ...expectedProfile, note: local.prose }],
    ["unknown slug", { knowledge: [{ conceptId: local.slug, level: "partial" }] }],
    ["non-catalog vocabulary", { ...expectedProfile, context: { ...expectedProfile.context, stack: [local.slug] } }],
  ] as const)("rejects %s before calling the transport even with consent", async (_label, input) => {
    const transport = observeTransport(kind, { hasVault: true, shareProfile: true });
    await expect(transport.send(outlineRequest(input))).rejects.toThrow(fault("INVALID_PROVIDER_INPUT"));
    transport.expectNoCalls();
  });

  it("rejects a private slug in the repair path before calling the transport", async () => {
    const transport = observeTransport(kind, { hasVault: true, shareProfile: true });
    const request = outlineRequest(projectSafeProfile(profile), [local.slug]);
    await expect(transport.send(request)).rejects.toThrow(fault("INVALID_PROVIDER_INPUT"));
    transport.expectNoCalls();
  });

  it.each([
    ["initial", undefined], ["repair", ["sections", 0]],
  ] as const)("sends the exact projected %s request once when sharing has consent", async (_label, path) => {
    const transport = observeTransport(kind, { hasVault: true, shareProfile: true });
    await expect(transport.send(outlineRequest(projectSafeProfile(profile), path))).resolves.toBe(reply);
    transport.expectRequest(outlineRequest(expectedProfile, path));
  });

  it("accepts an ordinary request without a vault", async () => {
    const transport = observeTransport(kind, { hasVault: false });
    const request = outlineRequest({ topic: "Public lesson on MSA" });
    await expect(transport.send(request)).resolves.toBe(reply);
    transport.expectRequest(request);
  });
});

it("uses the same profile projection in a mock outline without a consent flag", async () => {
  const request = outlineRequest({
    topic: "MSA", caps: { chapters: 1, sectionsPerChapter: 1 },
    concepts: [{ id: "rest", label: "REST" }],
    objectives: [{ id: "identify-rest", conceptIds: ["rest"] }],
    ...projectSafeProfile(profile),
  });
  const text = await createMockProvider().generate(request);
  const section = OutlineProposalSchema.parse(JSON.parse(text)).chapters[0].sections[0];
  expect(section.conceptId).toBe("rest");
  expect(section.activity).toContain("docker");
  expectNoLocalValues(text);
});

it("requires run consent before sending projected outline, draft and assessment inputs", async () => {
  const outRoot = await mkdtemp(join(tmpdir(), "study-builder-s13-"));
  const vault = fileURLToPath(new URL("../fixtures/vault-backend-student", import.meta.url));
  const mock = createMockProvider();
  const sent: ProviderRequest[] = [];
  const fetch: typeof globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    const request = JSON.parse(body.messages[0].content) as ProviderRequest;
    sent.push(request);
    return Response.json({ choices: [{ message: { content: await mock.generate(request) } }] });
  };
  const adapter = createHttpProvider({ fetch, baseUrl: "https://study.invalid", model, hasVault: true, shareProfile: true });
  const { projectKind, stack, infra, supportingNotes } = profile.context;
  const options = {
    topic: "msa", vault, out: join(outRoot, "book"), caps: { chapters: 1, sectionsPerChapter: 1 },
    profile: {
      schemaVersion: 1 as const,
      knowledge: [{ conceptId: "rest", mastery: profile.knowledge[0].mastery }],
      context: { projectKind, stack, infra, supportingNotes },
    },
  };
  try {
    // Even an injected live adapter under the pipeline's default mock selector needs consent.
    await expect(runCurriculumPipeline(options, adapter)).rejects.toThrow(fault("PROFILE_CONSENT_REQUIRED"));
    const explicit = { ...options, provider: { kind: "http" as const, model } };
    await expect(runTextbookPipeline(explicit, adapter)).rejects.toThrow(fault("PROFILE_CONSENT_REQUIRED"));

    // A caller can also assemble stages directly, or decorate a provider before injection.
    const unscoped = createHttpProvider({ fetch, baseUrl: "https://study.invalid", model });
    const wrapped = { generate: (request: ProviderRequest) => unscoped.generate(structuredClone(request)) };
    const input = await prepareStudyInput({ topic: "msa" });
    await expect(runCheckpointStages({ out: join(outRoot, "stages"), topic: "msa" },
      createFoundationStages(input, wrapped, { profile: options.profile }),
    )).rejects.toMatchObject({ code: "PROFILE_CONSENT_REQUIRED" });

    const contaminated = { generate: (request: ProviderRequest) =>
      unscoped.generate({ ...request, input: { noteBody: local.prose } }) };
    await expect(runCurriculumPipeline({
      ...explicit, out: join(outRoot, "invalid"), shareProfile: true,
    }, contaminated)).rejects.toMatchObject({ code: "INVALID_PROVIDER_INPUT" });
    expect(sent).toHaveLength(0);

    const result = await runTextbookPipeline({ ...explicit, shareProfile: true }, adapter);
    expect(sent.map(({ stage }) => stage)).toEqual(["outline", "draft", "assess"]);
    expect(sent[0].input).toMatchObject(expectedProfile);
    expectNoLocalValues(JSON.stringify(sent));
    expect(JSON.stringify(result.outputs.get("profile"))).toContain(local.notePath);
  } finally {
    await rm(outRoot, { recursive: true, force: true });
  }
});
