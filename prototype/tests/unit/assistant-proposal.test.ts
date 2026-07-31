import { describe, expect, it } from "vitest"
import {
  proposalFrom,
  type AssistantProposal,
} from "../../electron/assistant/assistant-proposal.js"
import type { ApprovedContext } from "../../electron/assistant/context-builder.js"

const context: ApprovedContext = {
  snapshot: "{}",
  relativePath: "src/main.ts",
  revision: 7,
  preview: {
    manifest: {
      page: "fixture-page",
      step: "fixture-step",
      file: {
        relativePath: "src/main.ts",
        byteCount: 4,
        revision: 7,
      },
      terminal: { byteCount: 0, truncated: false, included: false },
      relatedFiles: [],
      history: { messageCount: 0, byteCount: 2 },
    },
    byteCount: 2,
  },
}
const valid: AssistantProposal = {
  relativePath: "src/main.ts",
  baseRevision: 7,
  replacement: "new\n",
}

describe("assistant proposal parser", () => {
  it("returns the one bounded proposal matching the approved path and revision", () => {
    // Given: a complete machine-consumed proposal marker.
    const response =
      `<study-builder-proposal>${JSON.stringify(valid)}</study-builder-proposal>`

    // When: main parses the completed response.
    const proposal = proposalFrom(response, context)

    // Then: the proposal remains inert typed data.
    expect(proposal).toEqual(valid)
  })

  it.each([
    ["malformed JSON", "{not-json"],
    [
      "wrong path",
      JSON.stringify({ ...valid, relativePath: ".env" }),
    ],
    [
      "absolute path",
      JSON.stringify({ ...valid, relativePath: "/tmp/outside.ts" }),
    ],
    [
      "wrong revision",
      JSON.stringify({ ...valid, baseRevision: 8 }),
    ],
    [
      "extra capability field",
      JSON.stringify({ ...valid, command: "rm -rf ./workspace" }),
    ],
  ])("keeps a %s proposal inert", (_case, encoded) => {
    // Given: an untrusted proposal that violates the approved snapshot.
    const response =
      `sb:terminal:start\n<study-builder-proposal>${encoded}</study-builder-proposal>`

    // When: main parses the completed response.
    const proposal = proposalFrom(response, context)

    // Then: no applicable proposal exists.
    expect(proposal).toBeUndefined()
  })

  it("keeps an oversized replacement inert", () => {
    // Given: a replacement one byte over the 2 MiB proposal cap.
    const oversized = JSON.stringify({
      ...valid,
      replacement: "x".repeat(2 * 1_024 * 1_024 + 1),
    })

    // When: main parses the completed response.
    const proposal = proposalFrom(
      `<study-builder-proposal>${oversized}</study-builder-proposal>`,
      context,
    )

    // Then: the oversized proposal is discarded.
    expect(proposal).toBeUndefined()
  })
})
