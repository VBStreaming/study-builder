import type { ApprovedContext } from "./context-builder.js"

const MAX_PROPOSAL_BYTES = 2 * 1_024 * 1_024
const PROPOSAL_PATTERN =
  /<study-builder-proposal>([\s\S]*?)<\/study-builder-proposal>/u

export type AssistantChunkEvent = {
  readonly requestId: string
  readonly sequence: number
  readonly text: string
}

export type AssistantProposal = {
  readonly relativePath: string
  readonly baseRevision: number
  readonly replacement: string
}

export type AssistantEndEvent = {
  readonly requestId: string
  readonly outcome: "completed" | "cancelled" | "failed"
  readonly proposal?: AssistantProposal
}

export function proposalFrom(
  response: string,
  context: ApprovedContext,
): AssistantProposal | undefined {
  const matched = PROPOSAL_PATTERN.exec(response)
  if (matched?.[1] === undefined) return undefined
  try {
    const parsed: unknown = JSON.parse(matched[1])
    if (
      typeof parsed !== "object"
      || parsed === null
      || Array.isArray(parsed)
      || Object.keys(parsed).some((key) =>
        !["relativePath", "baseRevision", "replacement"].includes(key))
      || !("relativePath" in parsed)
      || parsed.relativePath !== context.relativePath
      || !("baseRevision" in parsed)
      || parsed.baseRevision !== context.revision
      || !("replacement" in parsed)
      || typeof parsed.replacement !== "string"
      || Buffer.byteLength(parsed.replacement, "utf8") > MAX_PROPOSAL_BYTES
    ) {
      return undefined
    }
    return {
      relativePath: context.relativePath,
      baseRevision: context.revision,
      replacement: parsed.replacement,
    }
  } catch (error) {
    if (error instanceof SyntaxError) return undefined
    throw error
  }
}
