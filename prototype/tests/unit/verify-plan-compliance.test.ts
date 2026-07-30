import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import {
  auditPlanCompliance,
  parsePlanSections,
  validateTaskRecord,
} from "../../scripts/verify-plan-compliance.mjs"

const prototypeRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)))
const planPath = resolve(prototypeRoot, "../.omo/plans/electron-mvp.md")

describe("plan compliance verifier", () => {
  it("parses all implementation and final gates from the canonical plan", async () => {
    const sections = parsePlanSections(await readFile(planPath, "utf8"))

    expect(sections.filter((section) => section.implementation)).toHaveLength(18)
    expect(sections.filter((section) => !section.implementation)).toHaveLength(4)
    expect(sections.map((section) => section.id)).toEqual([
      "1", "2", "3", "4", "5", "6", "7", "8", "9",
      "10", "11", "12", "13", "14", "15", "16", "17", "18",
      "F1", "F2", "F3", "F4",
    ])
    expect(sections.find((section) => section.id === "16")?.evidence)
      .toContain("task-16-package.txt")
    expect(sections.find((section) => section.id === "F3")?.evidence).toEqual([
      "final-f3-electron-qa.txt",
      "final-manual-qa/",
    ])
  })

  it("does not infer completion from prose or a passed status alone", () => {
    const section = {
      id: "14",
      title: "Real Electron QA",
      implementation: true,
      evidence: ["task-14-real-electron.txt"],
      commitMessage: "test(desktop): cover privileged Electron flows end to end",
      files: [],
    }

    expect(validateTaskRecord(section, { status: "passed" })).toEqual(expect.arrayContaining([
      "commit is not a full SHA",
      "commands are missing",
      "acceptance results are missing",
      "evidence list is missing",
    ]))
  })

  it("accepts only a full commit-bound record with successful commands and evidence", () => {
    const section = {
      id: "14",
      title: "Real Electron QA",
      implementation: true,
      evidence: ["task-14-real-electron.txt"],
      commitMessage: "test(desktop): cover privileged Electron flows end to end",
      files: [],
    }
    const commit = "a".repeat(40)

    expect(validateTaskRecord(section, {
      status: "passed",
      commit,
      testedCommit: commit,
      completedAt: "2026-07-30T00:00:00.000Z",
      commands: [{ command: "npm run test:e2e", exitCode: 0 }],
      acceptance: [{ id: "e2e-twice", status: "passed" }],
      evidence: ["task-14-real-electron.txt"],
    })).toEqual([])
  })


  it("requires the F1 tee log while allowing the verifier to create its own JSON", () => {
    const section = {
      id: "F1",
      title: "Plan compliance audit",
      implementation: false,
      evidence: ["final-f1-plan-compliance.txt", "final-f1-plan-compliance.json"],
      commitMessage: null,
      files: [],
    }
    const commit = "b".repeat(40)
    const record: {
      status: string
      commit: string
      testedCommit: string
      completedAt: string
      commands: Array<{ command: string; exitCode: number }>
      acceptance: Array<{ id: string; status: string }>
      evidence: string[]
    } = {
      status: "passed",
      commit,
      testedCommit: commit,
      completedAt: "2026-07-30T00:00:00.000Z",
      commands: [{ command: "node scripts/verify-plan-compliance.mjs", exitCode: 0 }],
      acceptance: [{ id: "f1", status: "passed" }],
      evidence: [],
    }

    expect(validateTaskRecord(section, record)).toContain(
      "evidence list does not include final-f1-plan-compliance.txt",
    )
    record.evidence.push("final-f1-plan-compliance.txt")
    expect(validateTaskRecord(section, record)).toEqual([])
  })

  it("rejects an audit with no machine-readable evidence manifest", async () => {
    const result = await auditPlanCompliance({
      planPath,
      evidenceDir: null,
      verifyCommits: false,
    })

    expect(result).toMatchObject({
      approved: false,
      implementationTasks: 18,
      finalTasks: 4,
    })
    expect(result.missingEvidence).toContain("compliance-manifest.json")
  })
})
