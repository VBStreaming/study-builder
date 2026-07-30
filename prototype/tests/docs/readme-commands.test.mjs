#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const prototypeRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)))
const repositoryRoot = resolve(prototypeRoot, "..")
const packageJson = JSON.parse(readFileSync(resolve(prototypeRoot, "package.json"), "utf8"))
const rootReadme = readFileSync(resolve(repositoryRoot, "README.md"), "utf8")
const prototypeReadme = readFileSync(resolve(prototypeRoot, "README.md"), "utf8")
const design = readFileSync(resolve(repositoryRoot, "design.md"), "utf8")
const builderConfig = readFileSync(resolve(prototypeRoot, "electron-builder.yml"), "utf8")
const nvmVersion = readFileSync(resolve(prototypeRoot, ".nvmrc"), "utf8").trim()
const scripts = packageJson.scripts ?? {}

function shellBlocks(markdown) {
  return [...markdown.matchAll(/```(?:bash|sh|shell)\n([\s\S]*?)```/gu)]
    .map((match) => match[1])
}

function shellLines(markdown) {
  return shellBlocks(markdown)
    .flatMap((block) => block.split("\n"))
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"))
}

function npmScripts(markdown) {
  return [...markdown.matchAll(/\bnpm run ([A-Za-z0-9:_-]+)/gu)]
    .map((match) => match[1])
}

function requireText(text, value, label) {
  assert.ok(text.includes(value), `${label} is missing: ${value}`)
}

function run(command, args, label) {
  const result = spawnSync(command, args, {
    cwd: prototypeRoot,
    encoding: "utf8",
    env: process.env,
  })
  if (result.status !== 0) {
    process.stderr.write(result.stdout)
    process.stderr.write(result.stderr)
    throw new Error(`${label} failed with exit code ${result.status ?? "unknown"}`)
  }
  process.stdout.write(result.stdout)
  process.stderr.write(result.stderr)
}

const documents = [rootReadme, prototypeReadme]
const commands = documents.flatMap(shellLines)
assert.ok(commands.length > 0, "README shell command blocks are missing")
for (const command of commands) {
  assert.match(command, /^(?:cd prototype|npm (?:ci|rebuild node-pty|run [A-Za-z0-9:_-]+))$/u,
    `README contains an unexpected or destructive shell command: ${command}`)
}

for (const script of new Set(documents.flatMap(npmScripts))) {
  assert.equal(typeof scripts[script], "string", `README references unknown npm script: ${script}`)
}

const requiredScripts = [
  "dev",
  "build:templates",
  "dev:desktop",
  "typecheck",
  "test",
  "test:sites",
  "test:e2e",
  "build",
  "build:desktop",
  "package:dir",
  "package:mac",
  "inspect:package",
  "test:packaged",
]
for (const script of requiredScripts) {
  requireText(rootReadme, `npm run ${script}`, "root README command set")
  assert.equal(typeof scripts[script], "string", `package.json is missing ${script}`)
}

assert.equal(nvmVersion, "22.23.1", "Node version pin changed")
assert.equal(packageJson.engines?.node, ">=22.23.1 <23", "Node engine range changed")
requireText(builderConfig, "appId: com.studybuilder.desktop", "electron-builder configuration")
requireText(builderConfig, "productName: Study Builder", "electron-builder configuration")
requireText(builderConfig, "identity: null", "unsigned package configuration")
requireText(builderConfig, "target: dmg", "DMG target")
requireText(builderConfig, "target: zip", "ZIP target")
requireText(builderConfig, "node_modules/node-pty/**/*", "native PTY unpack rule")
requireText(builderConfig, "resources/templates", "practice template resource")
requireText(builderConfig, "*.zip", "practice template archive filter")

for (const section of [
  "## 현재 MVP 기능",
  "## 아키텍처",
  "## 요구 환경",
  "## 데이터 저장 위치와 정책",
  "## Workspace와 앱 내부 데이터의 차이",
  "## API Key 저장 정책",
  "## BYOP Provider 설정",
  "## 지원 Provider 범위",
  "## AI Context 포함·제외 정보",
  "## 터미널 승인 정책",
  "## 보안 정책",
  "## unsigned macOS 앱 실행 주의 사항",
  "## 문제 해결",
  "## 테스트 자격 증명",
  "## 알려진 제한과 MVP 제외 범위",
  "## 프로젝트 디렉터리 구조",
]) requireText(rootReadme, section, "root README handoff")

for (const dataSuffix of [
  "study-builder/app-data.json",
  "study-builder/app-data.json.bak",
  "study-builder/app-data.json.corrupt-<timestamp>-<id>",
  "study-builder/providers/provider-profiles.json",
  "study-builder/providers/provider-<id>.key",
]) requireText(rootReadme + prototypeReadme, dataSuffix, "data recovery documentation")

for (const requiredPolicy of [
  "contextIsolation: true",
  "sandbox: true",
  "nodeIntegration: false",
  "./gradlew test --tests '*PostControllerTest'",
  "openai-compatible",
  "safeStorage",
  "실제 API Key가 필요하지 않습니다",
  "서명되지 않았고 공증되지 않았습니다",
]) requireText(rootReadme, requiredPolicy, "security and release documentation")

const combined = `${rootReadme}\n${prototypeReadme}\n${design}`
const forbidden = [
  { pattern: /\bsk-[A-Za-z0-9_-]{10,}\b/u, label: "credential-looking key" },
  { pattern: /Authorization:/iu, label: "authorization header" },
  { pattern: /\/Users\//u, label: "local absolute path" },
  { pattern: /\b(?:TODO|TBD)\b/u, label: "unresolved placeholder" },
]
for (const { pattern, label } of forbidden) {
  assert.equal(pattern.test(combined), false, `Documentation contains ${label}`)
}
assert.match(rootReadme, /Windows와 Linux 패키지는 지원 대상으로 인증하지 않습니다/u)
assert.match(rootReadme, /Developer ID 서명, hardened runtime, notarization은 MVP 이후 작업/u)

run(process.execPath, ["--check", "scripts/inspect-package.mjs"], "package inspection syntax check")
run("npm", ["run", "test:sites"], "documented Sites verification")

if (process.env["STUDY_BUILDER_README_FULL"] === "1") {
  for (const script of [
    "typecheck",
    "test",
    "test:sites",
    "build",
    "build:desktop",
    "test:e2e",
    "package:dir",
    "package:mac",
    "inspect:package",
    "test:packaged",
  ]) run("npm", ["run", script], `documented full verification: ${script}`)
}

process.stdout.write(JSON.stringify({
  readmes: ["README.md", "prototype/README.md"],
  fencedCommands: commands.length,
  referencedScripts: [...new Set(documents.flatMap(npmScripts))].sort(),
  executed: ["node --check scripts/inspect-package.mjs", "npm run test:sites"],
  fullVerificationRequested: process.env["STUDY_BUILDER_README_FULL"] === "1",
}, null, 2) + "\n")
