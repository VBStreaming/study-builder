import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"
import { WorkspaceTemplateService } from "../../electron/workspace/workspace-template.js"

const archivePath = fileURLToPath(new URL(
  "../../resources/templates/spring-boot-rest.zip",
  import.meta.url,
))
const roots: string[] = []

async function workspace(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "study-builder-template-test-"))
  roots.push(root)
  return root
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map(async (root) => {
    await rm(root, { recursive: true, force: true })
  }))
})

describe("WorkspaceTemplateService", () => {
  it("extracts the runnable Spring Boot template into an empty granted workspace", async () => {
    const root = await workspace()
    const service = new WorkspaceTemplateService({
      workspaceRoot: () => root,
      archivePath,
    })

    const result = await service.initialize({
      templateId: "spring-boot-rest",
      confirmed: true,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toMatchObject({
      templateId: "spring-boot-rest",
      templateVersion: 3,
      entryFile: "src/main/java/com/ducami/studymate/StudymateApplication.java",
      guideFile: "docs/LEARNING.md",
      testCommand: "./gradlew test",
    })
    expect(result.value.createdFiles).toBe(15)
    expect(result.value.archiveSha256).toMatch(/^[a-f0-9]{64}$/u)
    expect(await readFile(join(root, "build.gradle"), "utf8")).toContain("JavaLanguageVersion.of(21)")
    expect(await readFile(join(root, result.value.entryFile), "utf8")).toContain("@SpringBootApplication")
    await expect(
      readFile(
        join(root, "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java"),
        "utf8",
      ),
    ).rejects.toMatchObject({ code: "ENOENT" })
    expect(await readFile(join(root, "gradlew"), "utf8")).toContain("gradle-wrapper.jar")
  })

  it("refuses a non-empty workspace and preserves every existing file", async () => {
    const root = await workspace()
    await writeFile(join(root, "keep.txt"), "do not replace", "utf8")
    const service = new WorkspaceTemplateService({
      workspaceRoot: () => root,
      archivePath,
    })

    await expect(service.initialize({
      templateId: "spring-boot-rest",
      confirmed: true,
    })).rejects.toMatchObject({ code: "CONFLICT" })

    expect(await readFile(join(root, "keep.txt"), "utf8")).toBe("do not replace")
    expect(await readdir(root)).toEqual(["keep.txt"])
  })

  it("requires an active canonical workspace grant", async () => {
    const service = new WorkspaceTemplateService({
      workspaceRoot: () => null,
      archivePath,
    })

    await expect(service.initialize({
      templateId: "spring-boot-rest",
      confirmed: true,
    })).rejects.toMatchObject({ code: "PERMISSION_DENIED" })
  })
})
