import { writeFile } from "node:fs/promises"
import { join } from "node:path"

export const practiceTemplateMarker = {
  id: "spring-boot-rest",
  version: 2,
  displayName: "Studymate Spring Boot 전체 과정",
  requiredJavaMajor: 21,
  entryFile: "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java",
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
