import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  createMockProvider,
  generateProposal,
  MAX_STAGE_RESPONSE_BYTES,
  OutlineProposalSchema,
  ProviderFault,
} from "@study-builder/core";
import type { OutlineProviderInput, Provider, ProviderRequest } from "@study-builder/core";

const canary = "synthetic-credential-DS13";
const outlineInput = {
  topic: "MSA",
  caps: { chapters: 1, sectionsPerChapter: 2 },
  concepts: [
    { id: "rest", label: "REST 리소스" },
    { id: "data-ownership", label: "데이터 소유권" },
  ],
  objectives: [
    { id: "identify-rest", conceptIds: ["rest"] },
    { id: "explain-boundary", conceptIds: ["data-ownership"] },
  ],
  knowledge: [{ conceptId: "rest", level: "unknown" }],
} satisfies OutlineProviderInput;
const outlineRequest = { stage: "outline", promptVersion: 1, input: outlineInput } satisfies ProviderRequest;

function fakeProvider() {
  return { generate: vi.fn<Provider["generate"]>() };
}

describe("offline mock provider", () => {
  it("uses deterministic seed and canonical input and returns a bounded stage proposal", async () => {
    const first = await createMockProvider(10).generate(outlineRequest);
    const { knowledge, caps, ...rest } = outlineInput;
    const canonical = { knowledge, ...rest, caps };
    expect(await createMockProvider(10).generate({ ...outlineRequest, input: canonical })).toBe(first);
    expect(await createMockProvider(11).generate(outlineRequest)).not.toBe(first);

    const output = await generateProposal(createMockProvider(10), outlineRequest, { schema: OutlineProposalSchema });
    expect(output).toEqual({ value: JSON.parse(first), attempts: 1 });
    expect(output.value.chapters[0].sections.map((section) => [section.conceptId, section.objectiveId])).toEqual([
      ["rest", "identify-rest"],
      ["data-ownership", "explain-boundary"],
    ]);
    expect(output.value.chapters[0].sections[0]).not.toHaveProperty("mastery");
  });

  it("adapts topic, learner level and allowlisted application context independently", async () => {
    async function build(input: OutlineProviderInput) {
      return (await generateProposal(createMockProvider(), { ...outlineRequest, input }, {
        schema: OutlineProposalSchema,
      })).value;
    }

    const baseline = await build(outlineInput);
    const topic = await build({ ...outlineInput, topic: "CSS 색상" });
    const known = await build({ ...outlineInput, knowledge: [{ conceptId: "rest", level: "known" }] });
    const context = await build({
      ...outlineInput,
      context: { projectKind: "loan-service", stack: ["spring"], infra: ["homelab"] },
    });

    expect(baseline.title).toContain("MSA");
    expect(topic.title).toContain("CSS 색상");
    expect(known.chapters[0].sections[0].activity).not.toBe(baseline.chapters[0].sections[0].activity);
    expect(known.chapters[0].sections[1]).toEqual(baseline.chapters[0].sections[1]);
    expect(context.chapters[0].sections[0].activity).toContain("가상 프로젝트: 대출 서비스");
    expect(baseline.chapters[0].sections[0].activity).not.toContain("가상 프로젝트:");
  });

  it("rejects private or free-form context rather than sneaking it into a proposal", async () => {
    await expect(createMockProvider().generate({
      ...outlineRequest,
      input: {
        ...outlineInput,
        context: { projectKind: "loan-service", stack: [], infra: [], notePath: canary },
      },
    })).rejects.toThrow(expect.objectContaining({ code: "INVALID_PROVIDER_INPUT", message: "INVALID_PROVIDER_INPUT" }));
    await expect(createMockProvider().generate({ ...outlineRequest, stage: "draft" })).rejects.toThrow(
      expect.objectContaining({ code: "INVALID_PROVIDER_INPUT" }),
    );
  });

  it("does not fetch, open user files, run child processes or look up credentials", () => {
    const root = new URL("../", import.meta.url);
    const dist = new URL("packages/core/dist/", root);
    const cwd = mkdtempSync(`${tmpdir()}/study-builder-provider-`);
    const child = `
      globalThis.fetch = () => { throw new Error("unexpected network"); };
      const originalEnv = process.env;
      process.env = new Proxy(originalEnv, {
        get(target, key) {
          if (/api.?key|token|secret|auth/i.test(String(key))) throw new Error("unexpected credential lookup");
          return Reflect.get(target, key);
        },
      });
      const { createMockProvider } = await import(${JSON.stringify(new URL("index.js", dist).href)});
      const response = await createMockProvider(10).generate(${JSON.stringify(outlineRequest)});
      if (!JSON.parse(response).title.includes("MSA")) process.exitCode = 1;
    `;

    try {
      const args = [
        "--permission",
        ...[dist, new URL("packages/core/package.json", root), new URL("node_modules/zod/", root)]
          .map((path) => `--allow-fs-read=${fileURLToPath(path)}`),
        "--input-type=module",
        "--eval",
        child,
      ];
      const result = spawnSync(process.execPath, args, { cwd, env: {}, encoding: "utf8", timeout: 5_000 });
      expect(result.stderr).toBe("");
      expect(result.status).toBe(0);
    } finally {
      rmSync(cwd, { recursive: true });
    }
  });
});

const draftRequest = { stage: "draft", promptVersion: 2, input: { focus: "rest" } } satisfies ProviderRequest;
const draftPolicy = {
  schema: z.strictObject({
    sections: z.array(z.strictObject({ heading: z.string().min(1).max(60) })).length(1),
  }),
  repairFields: ["sections", "heading"],
};
const goodValue = { sections: [{ heading: "REST 다시 보기" }] };
const goodJson = JSON.stringify(goodValue);

describe("bounded provider policy", () => {
  it.each([
    `${canary} ${goodJson}`,
    `${goodJson}\n${goodJson}`,
    `\`\`\`json\n${goodJson}\n\`\`\``,
  ])("repairs invalid or extraneous JSON once without transport data", async (raw) => {
    const provider = fakeProvider();
    provider.generate.mockResolvedValueOnce(raw).mockResolvedValueOnce(goodJson);
    await expect(generateProposal(provider, draftRequest, draftPolicy)).resolves.toEqual({
      value: goodValue, attempts: 2,
    });

    expect(provider.generate.mock.calls.map(([request]) => request)).toEqual([
      draftRequest,
      { ...draftRequest, repair: { issues: [{ code: "INVALID_JSON", path: [] }] } },
    ]);
  });

  it("repairs invalid shape with only safe field-path and error codes", async () => {
    const provider = fakeProvider();
    provider.generate
      .mockResolvedValueOnce(JSON.stringify({ sections: [{ heading: 0, [canary]: canary }] }))
      .mockResolvedValueOnce(goodJson);
    await expect(generateProposal(provider, draftRequest, draftPolicy)).resolves.toMatchObject({ attempts: 2 });
    const repair = provider.generate.mock.calls[1][0].repair;
    expect(repair?.issues).toEqual(expect.arrayContaining([
      { code: "INVALID_TYPE", path: ["sections", 0, "heading"] },
      { code: "UNRECOGNIZED_FIELD", path: ["sections", 0] },
    ]));
    expect(JSON.stringify(repair)).not.toContain(canary);
  });

  it("redacts paths derived from dynamic schema keys", async () => {
    const provider = fakeProvider();
    provider.generate.mockResolvedValueOnce(`{"rows":{"${canary}":"not a number"}}`)
      .mockResolvedValueOnce('{"rows":{"x":1}}');
    const result = await generateProposal(provider, draftRequest, {
      schema: z.strictObject({ rows: z.record(z.string(), z.number()) }),
      repairFields: ["rows"],
    });
    expect(result.attempts).toBe(2);
    expect(provider.generate.mock.calls[1][0].repair?.issues).toEqual([
      { code: "INVALID_TYPE", path: ["rows"] },
    ]);
  });

  it("bounds UTF-8 bytes before decoding a proposal", async () => {
    const provider = fakeProvider();
    const oversized = JSON.stringify({ sections: [{ heading: "가".repeat(MAX_STAGE_RESPONSE_BYTES / 2) }] });
    expect(oversized.length).toBeLessThan(MAX_STAGE_RESPONSE_BYTES);
    provider.generate.mockResolvedValueOnce(oversized).mockResolvedValueOnce(goodJson);
    await expect(generateProposal(provider, draftRequest, draftPolicy)).resolves.toMatchObject({ attempts: 2 });
    expect(provider.generate.mock.calls[1][0].repair?.issues).toEqual([{ code: "RESPONSE_TOO_LARGE", path: [] }]);
  });

  it("stops after two invalid outputs and never exposes content or causes", async () => {
    const provider = fakeProvider();
    provider.generate.mockResolvedValue(`{"${canary}":"${canary}"}`);
    const observed = generateProposal(provider, draftRequest, draftPolicy);
    await expect(observed).rejects.toThrow(expect.objectContaining({
      code: "INVALID_STAGE_OUTPUT", stage: "draft", attempts: 2,
      message: "INVALID_STAGE_OUTPUT (draft, attempts=2)",
    }));
    const error: unknown = await observed.catch((reason: unknown) => reason);
    expect(error).not.toHaveProperty("cause");
    expect(JSON.stringify(error)).not.toContain(canary);
    expect(provider.generate).toHaveBeenCalledTimes(2);
  });

  it.each(["PROVIDER_AUTH", "PROVIDER_TIMEOUT", "SOURCE_PACK_REQUIRED"] as const)(
    "does not repair %s transport/configuration failures",
    async (code) => {
      const provider = fakeProvider();
      provider.generate.mockRejectedValue(Object.assign(new ProviderFault(code), { message: canary }));
      await expect(generateProposal(provider, draftRequest, draftPolicy)).rejects.toThrow(expect.objectContaining({
        code, stage: "draft", attempts: 1, message: `${code} (draft, attempts=1)`,
      }));
      expect(provider.generate).toHaveBeenCalledTimes(1);
    },
  );

  it("maps untyped provider exceptions to sanitized transport errors", async () => {
    const provider = fakeProvider();
    provider.generate.mockRejectedValue(new Error(canary));
    await expect(generateProposal(provider, draftRequest, draftPolicy)).rejects.toThrow(expect.objectContaining({
      code: "PROVIDER_TRANSPORT", stage: "draft", attempts: 1,
      message: "PROVIDER_TRANSPORT (draft, attempts=1)",
    }));
    expect(provider.generate).toHaveBeenCalledTimes(1);
  });

  it("does not repair a wire-valid proposal with an unsupported claim", async () => {
    const provider = fakeProvider();
    provider.generate.mockResolvedValue(goodJson);
    const check = vi.fn(() => { throw new ProviderFault("UNSUPPORTED_CLAIM"); });
    await expect(generateProposal(provider, draftRequest, { ...draftPolicy, check })).rejects.toThrow(
      expect.objectContaining({ code: "UNSUPPORTED_CLAIM", stage: "draft", attempts: 1 }),
    );
    expect(provider.generate).toHaveBeenCalledTimes(1);
    expect(check).toHaveBeenCalledExactlyOnceWith(goodValue);
  });

  it("does not call the provider if already aborted and does not retry an aborted call", async () => {
    const provider = fakeProvider();
    const pre = AbortSignal.abort(canary);
    await expect(generateProposal(provider, draftRequest, draftPolicy, pre)).rejects.toThrow(
      expect.objectContaining({ code: "PROVIDER_ABORTED", attempts: 0, message: "PROVIDER_ABORTED (draft, attempts=0)" }),
    );
    expect(provider.generate).not.toHaveBeenCalled();

    const controller = new AbortController();
    provider.generate.mockImplementation(async () => {
      controller.abort(canary);
      return "invalid";
    });
    await expect(generateProposal(provider, draftRequest, draftPolicy, controller.signal)).rejects.toThrow(
      expect.objectContaining({ code: "PROVIDER_ABORTED", attempts: 1, message: "PROVIDER_ABORTED (draft, attempts=1)" }),
    );
    expect(provider.generate).toHaveBeenCalledExactlyOnceWith(draftRequest, controller.signal);
  });
});
