import { describe, expect, it } from "vitest"
import {
  buildApprovedContext,
  type ContextFileReader,
} from "../../electron/assistant/context-builder.js"

function reader(files: Readonly<Record<string, { content: string; revision: number }>>): ContextFileReader {
  return async ({ relativePath }) => {
    const file = files[relativePath]
    return file === undefined
      ? {
          ok: false,
          error: {
            code: "NOT_FOUND",
            message: "찾을 수 없습니다.",
            retryable: false,
          },
        }
      : {
          ok: true,
          value: { relativePath, ...file },
        }
  }
}

describe("expanded assistant context", () => {
  it("includes approved related files, conversation history, and terminal context", async () => {
    const result = await buildApprovedContext({
      readFile: reader({
        "src/main/java/study/AuthService.java": {
          content: "class AuthService {}\n",
          revision: 3,
        },
        "src/main/java/study/AuthController.java": {
          content: "class AuthController {}\n",
          revision: 4,
        },
      }),
      relativePath: "src/main/java/study/AuthService.java",
      terminalSummary: "BUILD FAILED\n",
      prompt: JSON.stringify({
        question: "두 클래스가 어떻게 연결되나요?",
        page: "Chapter 05",
        step: "로그인 검증",
        terminalSummary: "",
        includeTerminal: true,
        relatedPaths: ["src/main/java/study/AuthController.java"],
        history: [
          { role: "user", content: "서비스의 역할은 무엇인가요?" },
          { role: "assistant", content: "인증 규칙을 처리합니다." },
        ],
      }),
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.preview.manifest.relatedFiles).toHaveLength(1)
    expect(result.value.preview.manifest.history.messageCount).toBe(2)
    expect(result.value.preview.manifest.terminal.included).toBe(true)
    const snapshot = JSON.parse(result.value.snapshot) as {
      readonly question: string
      readonly relatedFiles: readonly { readonly relativePath: string }[]
      readonly conversation: readonly { readonly role: string }[]
      readonly terminalSummary: string
    }
    expect(snapshot.question).toContain("연결")
    expect(snapshot.relatedFiles[0]?.relativePath).toContain("AuthController")
    expect(snapshot.conversation.map((message) => message.role)).toEqual([
      "user",
      "assistant",
    ])
    expect(snapshot.terminalSummary).toContain("BUILD FAILED")
  })

  it("drops lower-priority related files before truncating the selected file", async () => {
    const files: Record<string, { content: string; revision: number }> = {
      "src/Main.java": { content: "x".repeat(80_000), revision: 1 },
    }
    for (let index = 0; index < 8; index += 1) {
      files[`src/Related${index}.java`] = {
        content: String(index).repeat(16_000),
        revision: index + 2,
      }
    }
    const result = await buildApprovedContext({
      readFile: reader(files),
      relativePath: "src/Main.java",
      prompt: JSON.stringify({
        question: "설명해 주세요.",
        page: "page",
        step: "step",
        terminalSummary: "",
        relatedPaths: Array.from({ length: 8 }, (_, index) => `src/Related${index}.java`),
        history: [],
      }),
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.preview.manifest.file.byteCount).toBe(80_000)
    expect(result.value.preview.manifest.relatedFiles.length).toBeLessThan(8)
    expect(Buffer.byteLength(result.value.snapshot, "utf8")).toBeLessThanOrEqual(128 * 1_024)
  })
})
