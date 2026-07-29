import { describe, expect, it } from "vitest"
import {
  buildApprovedContext,
  type ContextFileReader,
} from "../../electron/assistant/context-builder.js"

function reader(
  result: Awaited<ReturnType<ContextFileReader>>,
): ContextFileReader {
  return async () => result
}

describe("assistant context builder", () => {
  it("previews the exact UTF-8 snapshot bytes when the selected file is valid", async () => {
    // Given: a Task-8 reader and multi-byte learning context.
    const readFile = reader({
      ok: true,
      value: {
        relativePath: "src/안녕.ts",
        content: "export const 인사 = '안녕'\n",
        revision: 7,
      },
    })

    // When: main builds the approved snapshot.
    const result = await buildApprovedContext({
      readFile,
      relativePath: "src/안녕.ts",
      prompt: JSON.stringify({
        question: "왜 실패했나요?",
        page: "04-2. Controller에서 요청 받기",
        step: "POST /posts 구현",
        terminalSummary: "FAIL 한글",
      }),
    })

    // Then: the preview byte count is the exact serialized content sent later.
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.preview.byteCount).toBe(
      Buffer.byteLength(result.value.snapshot, "utf8"),
    )
    expect(result.value.preview.manifest.file).toEqual({
      relativePath: "src/안녕.ts",
      byteCount: Buffer.byteLength("export const 인사 = '안녕'\n", "utf8"),
      revision: 7,
    })
  })

  it("rejects context that exceeds the exact 128 KiB approved cap", async () => {
    // Given: a valid text file whose approved snapshot cannot fit.
    const readFile = reader({
      ok: true,
      value: {
        relativePath: "src/main.ts",
        content: "x".repeat(128 * 1_024),
        revision: 1,
      },
    })

    // When: main attempts to build the snapshot.
    const result = await buildApprovedContext({
      readFile,
      relativePath: "src/main.ts",
      prompt: JSON.stringify({
        question: "",
        page: "page",
        step: "step",
        terminalSummary: "",
      }),
    })

    // Then: no partial or silently truncated file context is approved.
    expect(result).toMatchObject({
      ok: false,
      error: { code: "UNAVAILABLE" },
    })
  })

  it("passes Task-8 secret and outside-workspace exclusions through unchanged", async () => {
    // Given: Task 8 rejects the selected path before returning content.
    const readFile = reader({
      ok: false,
      error: {
        code: "PERMISSION_DENIED",
        message: "허용되지 않은 작업입니다.",
        retryable: false,
      },
    })

    // When: assistant context is requested for that path.
    const result = await buildApprovedContext({
      readFile,
      relativePath: ".env",
      prompt: JSON.stringify({
        question: "",
        page: "page",
        step: "step",
        terminalSummary: "",
      }),
    })

    // Then: assistant cannot widen Task 8's authority.
    expect(result).toMatchObject({
      ok: false,
      error: { code: "PERMISSION_DENIED" },
    })
  })
})
