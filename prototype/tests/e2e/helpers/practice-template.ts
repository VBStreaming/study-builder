import { writeFile } from "node:fs/promises"
import { join } from "node:path"

export const practiceTemplateMarker = {
  id: "spring-boot-rest",
  version: 4,
  displayName: "StudyMate Spring Boot 학습",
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
