#!/usr/bin/env node
import { access, readdir, stat } from "node:fs/promises"
import { constants } from "node:fs"
import { spawnSync } from "node:child_process"
import { join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { extractFile, listPackage } from "@electron/asar"

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)))
const releaseRoot = resolve(projectRoot, "release")
const productName = "Study Builder"

async function exists(path) {
  try {
    await access(path)
    return true
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return false
    }
    throw error
  }
}

async function walk(root, predicate, depth = 0) {
  if (depth > 8 || !(await exists(root))) return []
  const found = []
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name)
    if (predicate(path, entry)) found.push(path)
    if (entry.isDirectory()) found.push(...await walk(path, predicate, depth + 1))
  }
  return found
}

async function newest(paths) {
  const candidates = await Promise.all(paths.map(async (path) => ({
    path,
    modifiedAt: (await stat(path)).mtimeMs,
  })))
  candidates.sort((left, right) => right.modifiedAt - left.modifiedAt)
  return candidates[0]?.path ?? null
}

function normalizeEntry(path) {
  return path.replaceAll("\\", "/").replace(/^\/+/, "")
}

function requireEntry(entries, matcher, label) {
  if (!entries.some((entry) => typeof matcher === "string"
    ? entry === matcher
    : matcher.test(entry))) {
    throw new Error(`Packaged application is missing ${label}`)
  }
}

function assertForbiddenEntries(entries) {
  const forbidden = [
    /(?:^|\/)\.env(?:\.|$)/iu,
    /(?:^|\/)(?:tests?|__tests__|audit|research|\.figma-state|user-data|userdata)(?:\/|$)/iu,
    /(?:^|\/)dist\/(?:server|\.openai)(?:\/|$)/iu,
    /\.map$/iu,
  ]
  const matches = entries.filter((entry) => forbidden.some((pattern) => pattern.test(entry)))
  if (matches.length > 0) {
    throw new Error(`Forbidden package entries:\n${matches.slice(0, 40).join("\n")}`)
  }
}

function assertNoEmbeddedSecrets(asarPath, entries) {
  const ownTextFiles = entries.filter((entry) =>
    /^(?:dist\/(?:client|electron)\/|package\.json$)/u.test(entry)
    && /\.(?:c?js|mjs|html|css|json)$/u.test(entry),
  )
  const secretPatterns = [
    /\bsk-[A-Za-z0-9_-]{20,}\b/u,
    /\b(?:OPENAI|ANTHROPIC|GOOGLE|AZURE_OPENAI)_API_KEY\s*[:=]\s*["'][^"']+["']/u,
    /Authorization:\s*Bearer\s+[A-Za-z0-9._-]{16,}/iu,
  ]
  for (const entry of ownTextFiles) {
    const text = extractFile(asarPath, entry).toString("utf8")
    if (secretPatterns.some((pattern) => pattern.test(text))) {
      throw new Error(`Potential credential embedded in ${entry}`)
    }
  }
}

async function nativePtyAudit(resourcesPath, executablePath) {
  const unpackedRoot = join(resourcesPath, "app.asar.unpacked", "node_modules", "node-pty")
  const nativeFiles = await walk(unpackedRoot, (path, entry) =>
    entry.isFile() && (entry.name === "pty.node" || entry.name === "spawn-helper"),
  )
  const pty = nativeFiles.find((path) => path.endsWith(`${sep}pty.node`))
  const helper = nativeFiles.find((path) => path.endsWith(`${sep}spawn-helper`))
  if (pty === undefined || helper === undefined) {
    throw new Error("Packaged node-pty native binary or spawn-helper is missing")
  }
  await access(helper, constants.X_OK)
  const probe = spawnSync(executablePath, [
    "-e",
    [
      "const pty = require(process.argv[1]);",
      "const shell = process.env.SHELL || '/bin/sh';",
      "const child = pty.spawn(shell, ['-lc', 'printf packaged-pty-ok'], { cwd: process.cwd(), env: process.env });",
      "let output = '';",
      "child.onData((chunk) => { output += chunk; });",
      "child.onExit(({ exitCode }) => { process.stdout.write(output); process.exit(exitCode); });",
    ].join(""),
    join(resourcesPath, "app.asar", "node_modules", "node-pty"),
  ], {
    cwd: projectRoot,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
    encoding: "utf8",
    timeout: 15_000,
  })
  if (probe.status !== 0 || !probe.stdout.includes("packaged-pty-ok")) {
    throw new Error(`Packaged node-pty ABI probe failed: ${probe.stderr || probe.stdout}`)
  }
  return {
    pty: relative(releaseRoot, pty),
    helper: relative(releaseRoot, helper),
  }
}

if (process.platform !== "darwin") {
  throw new Error("Package inspection requires macOS because this MVP only certifies an unsigned macOS build")
}

const applications = await walk(
  releaseRoot,
  (path, entry) => entry.isDirectory() && path.endsWith(`${productName}.app`),
)
const appPath = process.env["STUDY_BUILDER_PACKAGED_APP"]
  ? resolve(process.env["STUDY_BUILDER_PACKAGED_APP"])
  : await newest(applications)
if (appPath === null || !(await exists(appPath))) {
  throw new Error("No unpacked Study Builder.app found under release/. Run npm run package:dir first.")
}

const resourcesPath = join(appPath, "Contents", "Resources")
const executablePath = join(appPath, "Contents", "MacOS", productName)
const asarPath = join(resourcesPath, "app.asar")
const templateArchivePath = join(resourcesPath, "templates", "spring-boot-rest.zip")
await Promise.all([
  access(executablePath, constants.X_OK),
  access(asarPath, constants.R_OK),
  access(templateArchivePath, constants.R_OK),
])
const entries = listPackage(asarPath, { isPack: false }).map(normalizeEntry)
requireEntry(entries, "dist/client/index.html", "renderer entry")
requireEntry(entries, "dist/electron/main.mjs", "Electron main entry")
requireEntry(entries, "dist/electron/preload.cjs", "preload entry")
requireEntry(entries, /^dist\/client\/assets\/.*(?:editor|codicon|xterm|index).*$/u, "renderer/editor assets")
requireEntry(entries, "package.json", "production package metadata")
requireEntry(entries, /^node_modules\/node-pty\/lib\/index\.js$/u, "node-pty JavaScript runtime")
assertForbiddenEntries(entries)
assertNoEmbeddedSecrets(asarPath, entries)
const native = await nativePtyAudit(resourcesPath, executablePath)
const artifacts = await walk(releaseRoot, (path, entry) =>
  entry.isFile() && (/\.dmg$/iu.test(path) || /\.zip$/iu.test(path)),
)

const result = {
  appPath: relative(projectRoot, appPath),
  asarEntries: entries.length,
  native,
  artifacts: artifacts.map((path) => relative(projectRoot, path)).sort(),
  templateArchive: relative(projectRoot, templateArchivePath),
  unsigned: true,
  notarized: false,
}
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
