import { failure, type IpcResult } from "../ipc/errors.js"

const MAX_CONTEXT_BYTES = 128 * 1_024
const MAX_TERMINAL_BYTES = 64 * 1_024

type FileReadResult = IpcResult<{
  readonly relativePath: string
  readonly content: string
  readonly revision: number
}>

export type ContextFileReader = (
  input: { readonly relativePath: string },
) => Promise<FileReadResult>

type ContextInput = {
  readonly question: string
  readonly page: string
  readonly step: string
  readonly terminalSummary: string
}

type ContextManifest = {
  readonly page: string
  readonly step: string
  readonly file: {
    readonly relativePath: string
    readonly byteCount: number
    readonly revision: number
  }
  readonly terminal: {
    readonly byteCount: number
    readonly truncated: boolean
  }
}

export type ApprovedContext = {
  readonly snapshot: string
  readonly relativePath: string
  readonly revision: number
  readonly preview: {
    readonly manifest: ContextManifest
    readonly byteCount: number
  }
}

type BuildContextOptions = {
  readonly readFile: ContextFileReader
  readonly relativePath: string
  readonly prompt: string
  readonly terminalSummary?: string
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseContextInput(value: string): IpcResult<ContextInput> {
  try {
    const parsed: unknown = JSON.parse(value)
    if (
      !isRecord(parsed)
      || Object.keys(parsed).some((key) =>
        !["question", "page", "step", "terminalSummary"].includes(key))
      || typeof parsed["question"] !== "string"
      || typeof parsed["page"] !== "string"
      || typeof parsed["step"] !== "string"
      || typeof parsed["terminalSummary"] !== "string"
      || Buffer.byteLength(parsed["question"], "utf8") > 8 * 1_024
      || Buffer.byteLength(parsed["page"], "utf8") > 1_024
      || Buffer.byteLength(parsed["step"], "utf8") > 1_024
      || Buffer.byteLength(parsed["terminalSummary"], "utf8") > MAX_TERMINAL_BYTES
    ) {
      return failure("INVALID_INPUT")
    }
    return {
      ok: true,
      value: {
        question: parsed["question"],
        page: parsed["page"],
        step: parsed["step"],
        terminalSummary: parsed["terminalSummary"],
      },
    }
  } catch (error) {
    if (error instanceof SyntaxError) return failure("INVALID_INPUT")
    throw error
  }
}

export async function buildApprovedContext(
  options: BuildContextOptions,
): Promise<IpcResult<ApprovedContext>> {
  const input = parseContextInput(options.prompt)
  if (!input.ok) return input
  const file = await options.readFile({ relativePath: options.relativePath })
  if (!file.ok) return file
  const fileBytes = Buffer.byteLength(file.value.content, "utf8")
  const terminalSummary = options.terminalSummary ?? input.value.terminalSummary
  if (Buffer.byteLength(terminalSummary, "utf8") > MAX_TERMINAL_BYTES) {
    return failure("INVALID_INPUT")
  }
  const terminalBytes = Buffer.byteLength(terminalSummary, "utf8")
  const manifest: ContextManifest = {
    page: input.value.page,
    step: input.value.step,
    file: {
      relativePath: file.value.relativePath,
      byteCount: fileBytes,
      revision: file.value.revision,
    },
    terminal: {
      byteCount: terminalBytes,
      truncated: terminalBytes === MAX_TERMINAL_BYTES,
    },
  }
  const snapshot = JSON.stringify({
    question: input.value.question,
    page: input.value.page,
    step: input.value.step,
    selectedFile: {
      relativePath: file.value.relativePath,
      revision: file.value.revision,
      content: file.value.content,
    },
    terminalSummary,
  })
  const byteCount = Buffer.byteLength(snapshot, "utf8")
  return byteCount <= MAX_CONTEXT_BYTES
    ? {
        ok: true,
        value: {
          snapshot,
          relativePath: file.value.relativePath,
          revision: file.value.revision,
          preview: { manifest, byteCount },
        },
      }
    : failure("UNAVAILABLE")
}
