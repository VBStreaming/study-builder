import { writeFile } from "node:fs/promises"
import { join } from "node:path"

export const practiceTemplateMarker = {
  id: "spring-boot-rest",
  version: 3,
  displayName: "Studymate Spring Boot 시작 프로젝트",
  requiredJavaMajor: 21,
  entryFile: "src/main/java/com/ducami/studymate/StudymateApplication.java",
  guideFile: "docs/LEARNING.md",
  testCommand: "./gradlew test",
} as const

export async function markPracticeWorkspace(workspace: string): Promise<void> {
  await writeFile(
    join(workspace, ".study-builder-template.json"),
    `${JSON.stringify(practiceTemplateMarker, null, 2)}\n`,
    "utf8",
  )
}
