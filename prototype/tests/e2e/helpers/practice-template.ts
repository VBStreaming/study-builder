import { writeFile } from "node:fs/promises"
import { join } from "node:path"

export const practiceTemplateMarker = {
  id: "spring-boot-rest",
  version: 1,
  displayName: "Spring Boot REST API 실습",
  requiredJavaMajor: 21,
  entryFile: "src/main/java/com/studybuilder/practice/post/controller/PostController.java",
  guideFile: "docs/LEARNING.md",
  testCommand: "./gradlew test --tests '*PostControllerTest'",
} as const

export async function markPracticeWorkspace(workspace: string): Promise<void> {
  await writeFile(
    join(workspace, ".study-builder-template.json"),
    `${JSON.stringify(practiceTemplateMarker, null, 2)}\n`,
    "utf8",
  )
}
