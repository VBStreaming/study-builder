import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  buildChapterPractice, defaultPracticeAdapter, PracticeSpecSchema, PublicExerciseSchema,
} from "../packages/core/src/domain/practice.js";
import type { PracticeAdapter, PracticeSpec } from "../packages/core/src/domain/practice.js";

const first = { id: "chapter-1", conceptIds: ["rest", "data-boundary"], objectiveIds: ["design-resource-uri"] };
const second = { id: "chapter-2", conceptIds: ["shared-database", "db-access-control"], objectiveIds: ["assign-privileges"] };
const canary = "SYNTHETIC-HIDDEN-ONLY";
const invalid = { code: "INVALID_PRACTICE_SPEC", message: "INVALID_PRACTICE_SPEC" };

function replacement(edit: (spec: PracticeSpec) => void = () => {}): PracticeAdapter {
  const identity = { id: "test-practice-adapter", version: 2 };
  return {
    ...identity,
    build(chapter) {
      const spec = PracticeSpecSchema.parse(defaultPracticeAdapter.build(chapter));
      spec.hiddenSet.cases[0].expected = canary;
      edit(spec);
      return spec;
    },
    validate: () => true,
  };
}

describe("practice boundary", () => {
  it("builds deterministic, distinct chapter exercises with versioned public/private views", () => {
    const one = buildChapterPractice(first);
    const two = buildChapterPractice(second);
    expect(buildChapterPractice(first)).toEqual(one);
    for (const { exercise, privateSet } of [one, two]) {
      expect(PublicExerciseSchema.parse(exercise)).toEqual(exercise);
      expect(PracticeSpecSchema.parse(privateSet)).toEqual(privateSet);
      expect(privateSet).toMatchObject({ id: exercise.id, chapterId: exercise.chapterId, hiddenSet: { id: exercise.hiddenSetId } });
      expect(exercise).not.toHaveProperty("hiddenSet");
      expect(exercise.schemaVersion).toBe("practice-spec-public/1");
      expect(exercise.hiddenCaseCount).toBe(privateSet.hiddenSet.cases.length);
      expect(exercise.starterFiles[0].path).toBe("solution.mjs");
      expect(exercise.criteria.length).toBeGreaterThan(1);
    }
    expect(one.exercise.problem).not.toEqual(two.exercise.problem);
    expect(one.exercise.hiddenSetId).not.toEqual(two.exercise.hiddenSetId);
  });

  it("only shares the chapter projection with the adapter and keeps hidden cases out of public metadata", () => {
    const custom = replacement();
    const build = vi.spyOn(custom, "build");
    const withPrivateEvidence = { ...first, mastery: { evidence: [{ notePath: canary }] } };
    const { exercise, privateSet } = buildChapterPractice(withPrivateEvidence, custom);
    expect(build).toHaveBeenCalledWith(first);
    expect(exercise.adapter).toEqual({ id: custom.id, version: custom.version });
    expect(JSON.stringify(exercise)).not.toContain(canary);
    expect(JSON.stringify(privateSet)).toContain(canary);

    const changedCases = buildChapterPractice(first, replacement((spec) => { spec.hiddenSet.cases[0].expected = "changed"; }));
    expect(changedCases.exercise).toEqual(exercise);
    expect(changedCases.privateSet).not.toEqual(privateSet);
  });

  it.each([
    "../outside.mjs", "/absolute.mjs", "C:/drive.mjs", "safe/../x.mjs", "safe/./x.mjs", "safe\\x.mjs",
    "safe//x.mjs", "safe/aux.mjs", "safe/file.mjs.", "safe/file.mjs ", "safe/dir:stream/x.mjs",
  ])("rejects nonportable starter path %s before adapter validation", (path) => {
    const custom = replacement((spec) => { spec.starterFiles[0].path = path; });
    const validate = vi.spyOn(custom, "validate");
    expect(() => buildChapterPractice(first, custom)).toThrow(expect.objectContaining(invalid));
    expect(validate).not.toHaveBeenCalled();
  });

  it.each([
    ["case-insensitive duplicate", [{ path: "SOLUTION.MJS", content: "x" }]],
    ["file-directory conflict", [{ path: "solution.mjs/child", content: "x" }]],
    ["nonportable Unicode path", [{ path: "cafÉ.mjs", content: "x" }]],
    ["aggregate byte limit", Array.from({ length: 5 }, (_, i) => ({ path: `file-${i}.mjs`, content: "x".repeat(8192) }))],
    ["path length limit", [{ path: `safe/${"x".repeat(210)}.mjs`, content: "x" }]],
    ["UTF-8 per-file limit", [{ path: "hangul.mjs", content: "가".repeat(3000) }]],
    ["file count limit", Array.from({ length: 20 }, (_, i) => ({ path: `file-${i}.mjs`, content: "x" }))],
  ])("rejects %s", (_why, files) => {
    expect(() => buildChapterPractice(first, replacement((spec) => { spec.starterFiles.push(...files); })))
      .toThrow(expect.objectContaining(invalid));
  });

  it.each([
    ["foreign chapter", (spec: PracticeSpec) => { spec.chapterId = "chapter-9"; }],
    ["foreign concept", (spec: PracticeSpec) => { spec.conceptIds.push("other"); }],
    ["foreign objective", (spec: PracticeSpec) => { spec.objectiveIds.push("other"); }],
    ["unsafe image identifier", (spec: PracticeSpec) => { spec.runtime.image = "image; echo unsafe"; }],
    ["literal build command", (spec: PracticeSpec) => { spec.runtime.buildCommandId = "npm run example"; }],
    ["missing entry file", (spec: PracticeSpec) => { spec.deliverable.entry = "missing.mjs"; }],
    ["foreign criterion objective", (spec: PracticeSpec) => { spec.criteria[0].objectiveId = "foreign-objective"; }],
    ["foreign case concept", (spec: PracticeSpec) => { spec.hiddenSet.cases[0].conceptIds = ["foreign-concept"]; }],
    ["duplicate criterion ID", (spec: PracticeSpec) => { spec.criteria.push({ ...spec.criteria[0] }); }],
    ["missing function name", (spec: PracticeSpec) => { Reflect.deleteProperty(spec.deliverable, "functionName"); }],
    ["network enabled", (spec: PracticeSpec) => { Object.assign(spec.limits, { network: true }); }],
    ["duplicate refs", (spec: PracticeSpec) => { spec.objectiveIds.push(spec.objectiveIds[0]); }],
    ["same case input", (spec: PracticeSpec) => { spec.hiddenSet.cases[0].input = spec.publicExamples[0].input; }],
    ["oversized case bytes", (spec: PracticeSpec) => { spec.hiddenSet.cases[0].input = "가".repeat(1000); }],
    ["duplicate case", (spec: PracticeSpec) => { spec.hiddenSet.cases.push({ ...spec.publicExamples[0] }); }],
    ["case as a command", (spec: PracticeSpec) => { Object.assign(spec.hiddenSet.cases[0], { command: canary }); }],
  ] as const)("rejects %s despite a permissive replacement", (_why, edit) => {
    expect(() => buildChapterPractice(first, replacement(edit))).toThrow(expect.objectContaining(invalid));
  });

  it("rejects adapter failure without exposing details and does not accept validator mutation", () => {
    const custom = replacement();
    expect(() => buildChapterPractice(first, { ...custom, validate: () => false })).toThrow(expect.objectContaining(invalid));
    expect(() => buildChapterPractice(first, { ...custom, build() { throw new Error(canary); } }))
      .toThrow(expect.objectContaining(invalid));
    const mutated = buildChapterPractice(first, {
      ...custom,
      validate(spec) {
        spec.problem = canary;
        spec.starterFiles[0].path = "../outside";
        return true;
      },
    });
    expect(JSON.stringify(mutated.exercise)).not.toContain(canary);
    expect(mutated.exercise.starterFiles[0].path).toBe("solution.mjs");
  });

  it("returns not_implemented even under a permission model that disallows writes and subprocesses", () => {
    const root = new URL("../", import.meta.url);
    const dist = new URL("packages/core/dist/", root);
    const cwd = mkdtempSync(join(tmpdir(), "study-practice-stub-"));
    const resultScript = `
      const { buildChapterPractice, runPractice } = await import(${JSON.stringify(new URL("domain/practice.js", dist))});
      const { exercise } = buildChapterPractice(${JSON.stringify(first)});
      const submission = new Proxy({}, { get() { throw new Error("unexpected submission inspection"); } });
      console.log(JSON.stringify(runPractice(exercise, submission)));
    `;
    try {
      const result = spawnSync(process.execPath, [
        "--permission",
        ...[dist, new URL("packages/core/package.json", root), new URL("node_modules/zod/", root)]
          .map((url) => `--allow-fs-read=${fileURLToPath(url)}`),
        "--input-type=module", "--eval", resultScript,
      ], { cwd, env: {}, encoding: "utf8", timeout: 5000 });
      expect(result.stderr).toBe("");
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual({ status: "not_implemented" });
      expect(readdirSync(cwd)).toEqual([]);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
});
