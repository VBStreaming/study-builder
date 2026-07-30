import { chmod, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { EnvironmentService } from "../../electron/environment/environment-service.js"

const roots: string[] = []

async function fixture(javaVersion = 21) {
  const root = await mkdtemp(join(tmpdir(), "study-builder-environment-test-"))
  roots.push(root)
  const bin = join(root, "bin")
  const workspace = join(root, "workspace")
  await mkdir(bin)
  await mkdir(workspace)
  for (const name of ["java", "javac", "python3", "git", "brew", "codex"]) {
    const executable = join(bin, name)
    await writeFile(executable, "#!/bin/sh\nexit 0\n", "utf8")
    await chmod(executable, 0o755)
  }
  await writeFile(join(workspace, ".study-builder-template.json"), JSON.stringify({
    id: "spring-boot-rest",
    version: 1,
    displayName: "Spring Boot REST API 실습",
    requiredJavaMajor: 21,
    entryFile: "src/main/java/com/studybuilder/practice/post/controller/PostController.java",
    guideFile: "docs/LEARNING.md",
    testCommand: "./gradlew test --tests '*PostControllerTest'",
  }))
  const gradlew = join(workspace, "gradlew")
  await writeFile(gradlew, "#!/bin/sh\nexit 0\n", "utf8")
  await chmod(gradlew, 0o755)

  const service = new EnvironmentService({
    workspaceRoot: () => workspace,
    platform: "darwin",
    env: { PATH: bin },
    now: () => new Date("2026-07-30T00:00:00.000Z"),
    run: async (executable) => {
      const name = basename(executable)
      if (name === "java") return { exitCode: 0, stdout: "", stderr: `openjdk version \"${javaVersion}.0.1\"` }
      if (name === "javac") return { exitCode: 0, stdout: `javac ${javaVersion}.0.1`, stderr: "" }
      if (name === "python3") return { exitCode: 0, stdout: "Python 3.13.1", stderr: "" }
      if (name === "git") return { exitCode: 0, stdout: "git version 2.50.0", stderr: "" }
      if (name === "brew") return { exitCode: 0, stdout: "Homebrew 4.6.0", stderr: "" }
      return { exitCode: 0, stdout: "codex-cli 1.0.0", stderr: "" }
    },
  })
  return { root, workspace, service }
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map(async (root) => {
    await rm(root, { recursive: true, force: true })
  }))
})

describe("EnvironmentService", () => {
  it("marks Java 21, javac, and the generated Gradle project as runnable", async () => {
    const { workspace, service } = await fixture(21)

    const result = await service.inspect()

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toMatchObject({
      checkedAt: "2026-07-30T00:00:00.000Z",
      workspacePath: workspace,
      ready: true,
      canInitializeTemplate: false,
      template: { id: "spring-boot-rest", version: 1, requiredJavaMajor: 21 },
    })
    expect(result.value.items.filter((item) => item.required)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "java", status: "ready" }),
        expect.objectContaining({ id: "javac", status: "ready" }),
        expect.objectContaining({ id: "gradle", status: "ready" }),
      ]),
    )
  })

  it("blocks execution for an old JDK and exposes a reviewable install command", async () => {
    const { service } = await fixture(17)

    const result = await service.inspect()

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.ready).toBe(false)
    expect(result.value.items).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "java",
        status: "warning",
        installCommand: "brew install --cask temurin@21",
      }),
      expect.objectContaining({
        id: "javac",
        status: "warning",
        installCommand: "brew install --cask temurin@21",
      }),
    ]))
  })

  it("offers template creation only for a selected empty workspace", async () => {
    const root = await mkdtemp(join(tmpdir(), "study-builder-empty-environment-test-"))
    roots.push(root)
    const service = new EnvironmentService({
      workspaceRoot: () => root,
      platform: "linux",
      env: { PATH: "" },
      run: async () => ({ exitCode: null, stdout: "", stderr: "" }),
    })

    const result = await service.inspect()

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.canInitializeTemplate).toBe(true)
    expect(result.value.ready).toBe(false)
    expect(result.value.items).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "gradle", status: "missing" }),
    ]))
  })
})
