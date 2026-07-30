#!/usr/bin/env node
import { createHash } from "node:crypto"
import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
import { basename, isAbsolute, join, relative, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { spawnSync } from "node:child_process"

const prototypeRoot = resolve(fileURLToPath(new URL("..", import.meta.url)))
const repositoryRoot = resolve(prototypeRoot, "..")
const DEFAULT_PLAN = resolve(repositoryRoot, ".omo/plans/electron-mvp.md")
const MANIFEST_NAME = "compliance-manifest.json"
const F1_JSON_NAME = "final-f1-plan-compliance.json"

function sha256(value) {
  return createHash("sha256").update(value).digest("hex")
}

function cleanEvidenceReference(value) {
  return value
    .replace(/^<attemptDir>\//u, "")
    .replace(/[`,.;:)]+$/u, "")
}

export function parsePlanSections(planText) {
  const matches = [...planText.matchAll(
    /^- \[[ xX]\] ((?:[1-9]|1[0-8])|F[1-4])\.\s+(.+)$/gmu,
  )]
  return matches.map((match, index) => {
    const start = match.index ?? 0
    const end = matches[index + 1]?.index ?? planText.length
    const body = planText.slice(start, end)
    const evidenceLines = [...body.matchAll(/^\s*Evidence:\s*(.+)$/gmu)]
      .map((item) => item[1])
      .join("\n")
    const evidence = [...evidenceLines.matchAll(/<attemptDir>\/([^`\s,)]+)/gu)]
      .map((item) => cleanEvidenceReference(`<attemptDir>/${item[1]}`))
      .filter((item, itemIndex, values) => values.indexOf(item) === itemIndex)
    const commit = body.match(/Commit:\s*YES\s*\|\s*Message:\s*`([^`]+)`/u)
    const filesLine = body.match(/Commit:\s*YES[^\n]*\|\s*Files:\s*\[([^\n]+)\]/u)
    const files = filesLine === null
      ? []
      : [...filesLine[1].matchAll(/`([^`]+)`/gu)].map((item) => item[1])
    return {
      id: match[1],
      title: match[2].trim(),
      implementation: !match[1].startsWith("F"),
      evidence,
      commitMessage: commit?.[1] ?? null,
      files,
    }
  })
}

export function validateTaskRecord(section, record) {
  const errors = []
  if (record === null || typeof record !== "object" || Array.isArray(record)) {
    return ["manifest entry is missing or not an object"]
  }
  if (record.status !== "passed") errors.push("status is not passed")
  if (typeof record.commit !== "string" || !/^[0-9a-f]{40}$/u.test(record.commit)) {
    errors.push("commit is not a full SHA")
  }
  if (record.testedCommit !== record.commit) {
    errors.push("testedCommit does not match the owning commit")
  }
  if (typeof record.completedAt !== "string" || Number.isNaN(Date.parse(record.completedAt))) {
    errors.push("completedAt is not an ISO timestamp")
  }
  if (!Array.isArray(record.commands) || record.commands.length === 0) {
    errors.push("commands are missing")
  } else if (record.commands.some((command) =>
    command === null
    || typeof command !== "object"
    || typeof command.command !== "string"
    || command.command.length === 0
    || command.exitCode !== 0)) {
    errors.push("one or more commands did not exit 0")
  }
  if (!Array.isArray(record.acceptance) || record.acceptance.length === 0) {
    errors.push("acceptance results are missing")
  } else if (record.acceptance.some((item) =>
    item === null
    || typeof item !== "object"
    || typeof item.id !== "string"
    || item.status !== "passed")) {
    errors.push("one or more acceptance results did not pass")
  }
  if (!Array.isArray(record.evidence)) {
    errors.push("evidence list is missing")
  } else {
    for (const expected of section.evidence) {
      if (section.id === "F1" && expected === F1_JSON_NAME) continue
      if (!record.evidence.includes(expected)) {
        errors.push(`evidence list does not include ${expected}`)
      }
    }
  }
  return errors
}

function parseArguments(argv) {
  const options = {
    plan: DEFAULT_PLAN,
    evidence: process.env["EVIDENCE_DIR"]
      ? resolve(process.env["EVIDENCE_DIR"])
      : null,
    verifyCommits: false,
  }
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === "--verify-commits") {
      options.verifyCommits = true
      continue
    }
    if (argument === "--plan" || argument === "--evidence") {
      const value = argv[index + 1]
      if (value === undefined) throw new Error(`${argument} requires a value`)
      options[argument === "--plan" ? "plan" : "evidence"] = resolve(value)
      index += 1
      continue
    }
    if (argument === "--help") {
      process.stdout.write([
        "Usage: node scripts/verify-plan-compliance.mjs [options]",
        "  --plan <path>       Omo plan path",
        "  --evidence <dir>    evidence directory containing compliance-manifest.json",
        "  --verify-commits    verify task and provenance commit data",
        "",
        "The central manifest must contain schemaVersion, planSha256, head, scopeViolations,",
        "and a tasks object keyed by 1..18 and F1..F4. Prose or checked boxes are not evidence.",
      ].join("\n") + "\n")
      process.exit(0)
    }
    throw new Error(`Unknown argument: ${argument}`)
  }
  return options
}

function runGit(args, allowFailure = false) {
  const result = spawnSync("git", args, {
    cwd: repositoryRoot,
    encoding: "utf8",
  })
  if (result.status !== 0 && !allowFailure) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`)
  }
  return {
    status: result.status ?? 1,
    stdout: result.stdout,
    stderr: result.stderr,
  }
}

function git(args, allowFailure = false) {
  const result = runGit(args, allowFailure)
  return {
    ...result,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  }
}

function commitMetadata(sha) {
  const result = git(["show", "-s", "--format=%H%x00%cI%x00%s", sha], true)
  if (result.status !== 0) return null
  const [commit, committedAt, subject] = result.stdout.split("\0")
  return { commit, committedAt, subject }
}

function commitFiles(sha) {
  const result = git(["diff-tree", "--root", "--no-commit-id", "--name-only", "-r", sha], true)
  return result.status === 0 && result.stdout.length > 0
    ? result.stdout.split("\n").sort()
    : []
}

function checkProvenance(sections) {
  const violations = []
  const commits = git(["rev-list", "--reverse", "HEAD"]).stdout.split("\n").filter(Boolean)
  const first = commits[0]
  const second = commits[1]
  const taskOne = sections.find((section) => section.id === "1")
  const taskTwo = sections.find((section) => section.id === "2")
  if (first === undefined || second === undefined) {
    return ["history has fewer than two commits"]
  }
  const firstMeta = commitMetadata(first)
  const secondMeta = commitMetadata(second)
  if (firstMeta?.subject !== taskOne?.commitMessage) {
    violations.push(`first commit subject is ${JSON.stringify(firstMeta?.subject ?? null)}`)
  }
  const expectedFirstFiles = [".omo/plans/electron-mvp.md", "docs/development-plan.md"]
  if (JSON.stringify(commitFiles(first)) !== JSON.stringify(expectedFirstFiles)) {
    violations.push("first commit does not contain exactly the two plan artifacts")
  } else {
    const left = runGit(["show", `${first}:.omo/plans/electron-mvp.md`], true)
    const right = runGit(["show", `${first}:docs/development-plan.md`], true)
    if (left.status !== 0 || right.status !== 0 || left.stdout !== right.stdout) {
      violations.push("first commit plan artifacts are not byte-identical")
    }
  }
  if (secondMeta?.subject !== taskTwo?.commitMessage) {
    violations.push(`second commit subject is ${JSON.stringify(secondMeta?.subject ?? null)}`)
  }
  const baselineFiles = commitFiles(second)
  const allowedRoots = [
    ".gitignore",
    ".figma-state/",
    "audit/",
    "audit-alignment/",
    "design.md",
    "design-qa.md",
    "prototype/",
    "research/",
  ]
  const outsideBaseline = baselineFiles.filter((path) =>
    !allowedRoots.some((allowed) => allowed.endsWith("/")
      ? path.startsWith(allowed)
      : path === allowed))
  if (outsideBaseline.length > 0) {
    violations.push(`second commit has paths outside the baseline allowlist: ${outsideBaseline.join(", ")}`)
  }
  return violations
}

async function loadManifest(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"))
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null
    if (error instanceof SyntaxError) throw new Error(`Invalid JSON manifest: ${path}`)
    throw error
  }
}

function resolveEvidencePath(evidenceDir, value) {
  if (typeof value !== "string" || value.length === 0 || isAbsolute(value)) return null
  const candidate = resolve(evidenceDir, value)
  const relativePath = relative(evidenceDir, candidate)
  if (relativePath === ".." || relativePath.startsWith("../")) return null
  return candidate
}

async function evidenceTimestamp(path) {
  try {
    return (await stat(path)).mtimeMs
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null
    throw error
  }
}

export async function auditPlanCompliance({
  planPath = DEFAULT_PLAN,
  evidenceDir = null,
  verifyCommits = false,
} = {}) {
  const planText = await readFile(planPath, "utf8")
  const sections = parsePlanSections(planText)
  const implementation = sections.filter((section) => section.implementation)
  const final = sections.filter((section) => !section.implementation)
  const head = git(["rev-parse", "HEAD"]).stdout
  const summary = {
    approved: false,
    head,
    plan: relative(repositoryRoot, planPath),
    planSha256: sha256(planText),
    implementationTasks: implementation.length,
    finalTasks: final.length,
    missingEvidence: [],
    failedAcceptance: [],
    scopeViolations: [],
    commitViolations: [],
  }
  if (implementation.length !== 18) {
    summary.scopeViolations.push(`expected 18 implementation tasks, found ${implementation.length}`)
  }
  if (final.length !== 4) {
    summary.scopeViolations.push(`expected 4 final tasks, found ${final.length}`)
  }
  if (evidenceDir === null) {
    summary.missingEvidence.push(MANIFEST_NAME)
  } else {
    const manifestPath = join(evidenceDir, MANIFEST_NAME)
    const manifest = await loadManifest(manifestPath)
    if (manifest === null) {
      summary.missingEvidence.push(relative(repositoryRoot, manifestPath))
    } else {
      if (manifest.schemaVersion !== 1) summary.scopeViolations.push("unsupported evidence schemaVersion")
      if (manifest.planSha256 !== summary.planSha256) summary.scopeViolations.push("evidence plan hash does not match")
      if (manifest.head !== head) summary.scopeViolations.push("evidence head is not the final HEAD")
      if (!Array.isArray(manifest.scopeViolations)) {
        summary.scopeViolations.push("manifest scopeViolations is missing")
      } else {
        summary.scopeViolations.push(...manifest.scopeViolations.map((item) => `manifest: ${String(item)}`))
      }
      const records = manifest.tasks
      if (records === null || typeof records !== "object" || Array.isArray(records)) {
        summary.missingEvidence.push("manifest.tasks")
      } else {
        for (const section of sections) {
          const record = records[section.id]
          const errors = validateTaskRecord(section, record)
          if (errors.length > 0) {
            if (record === undefined) summary.missingEvidence.push(`manifest task ${section.id}`)
            else summary.failedAcceptance.push(...errors.map((error) => `${section.id}: ${error}`))
            continue
          }
          const metadata = verifyCommits ? commitMetadata(record.commit) : null
          if (verifyCommits && metadata === null) {
            summary.commitViolations.push(`${section.id}: owning commit does not exist`)
            continue
          }
          if (verifyCommits && section.commitMessage !== null && metadata.subject !== section.commitMessage) {
            summary.commitViolations.push(`${section.id}: commit subject does not match plan`)
          }
          const commitTime = metadata === null ? null : Date.parse(metadata.committedAt)
          for (const evidence of record.evidence) {
            const path = resolveEvidencePath(evidenceDir, evidence)
            if (path === null) {
              summary.scopeViolations.push(`${section.id}: unsafe evidence path ${String(evidence)}`)
              continue
            }
            if (section.id === "F1" && basename(path) === F1_JSON_NAME) continue
            const modifiedAt = await evidenceTimestamp(path)
            if (modifiedAt === null) {
              summary.missingEvidence.push(`${section.id}: ${evidence}`)
            } else if (commitTime !== null && modifiedAt < commitTime) {
              summary.failedAcceptance.push(`${section.id}: evidence predates owning commit: ${evidence}`)
            }
          }
          if (commitTime !== null && Date.parse(record.completedAt) < commitTime) {
            summary.failedAcceptance.push(`${section.id}: completedAt predates owning commit`)
          }
        }
        const known = new Set(sections.map((section) => section.id))
        for (const id of Object.keys(records)) {
          if (!known.has(id)) summary.scopeViolations.push(`unknown manifest task ${id}`)
        }
      }
    }
  }
  if (verifyCommits) summary.commitViolations.push(...checkProvenance(sections))
  for (const key of ["missingEvidence", "failedAcceptance", "scopeViolations", "commitViolations"]) {
    summary[key] = [...new Set(summary[key])].sort()
  }
  summary.approved = summary.implementationTasks === 18
    && summary.finalTasks === 4
    && summary.missingEvidence.length === 0
    && summary.failedAcceptance.length === 0
    && summary.scopeViolations.length === 0
    && summary.commitViolations.length === 0
  return summary
}

async function main() {
  const options = parseArguments(process.argv.slice(2))
  const summary = await auditPlanCompliance({
    planPath: options.plan,
    evidenceDir: options.evidence,
    verifyCommits: options.verifyCommits,
  })
  if (options.evidence !== null) {
    await mkdir(options.evidence, { recursive: true })
    await writeFile(join(options.evidence, F1_JSON_NAME), `${JSON.stringify(summary, null, 2)}\n`)
  }
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
  process.exitCode = summary.approved ? 0 : 1
}

const entry = process.argv[1] === undefined ? null : pathToFileURL(resolve(process.argv[1])).href
if (entry === import.meta.url) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`)
    process.exitCode = 1
  })
}
