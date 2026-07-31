import { randomUUID } from "node:crypto"
import { failure, type IpcResult } from "../ipc/errors.js"
import { streamProvider, type ProviderConnection } from "../provider/provider-adapter.js"
import type { CodexCliService } from "../provider/codex-cli.js"
import {
  buildApprovedContext,
  type ApprovedContext,
  type ContextFileReader,
} from "./context-builder.js"
import {
  proposalFrom,
  type AssistantChunkEvent,
  type AssistantEndEvent,
} from "./assistant-proposal.js"
export type {
  AssistantChunkEvent,
  AssistantEndEvent,
  AssistantProposal,
} from "./assistant-proposal.js"

const PREVIEW_TTL_MS = 60_000
const MAX_RESPONSE_BYTES = 2 * 1_024 * 1_024
const ASSISTANT_SYSTEM_PROMPT = [
  "You are the Study Builder programming tutor embedded in a local Java and Spring Boot workspace.",
  "Answer in the language used by the learner.",
  "Use the selected file, related files, terminal output, and prior conversation provided in the JSON snapshot.",
  "Do not pretend that a test failed when no failure appears in the terminal context.",
  "Explain the reasoning, relevant project flow, and the smallest useful next action.",
  "When suggesting code, respect the existing package structure and project conventions.",
  "Only emit a <study-builder-proposal> block when a concrete full-file replacement is genuinely useful.",
  "Never claim that a file or command was changed or executed; the learner must approve those actions separately.",
].join("\n")

type AssistantOptions = {
  readonly readFile: ContextFileReader
  readonly provider: () => Promise<ProviderConnection>
  readonly codex?: CodexCliService
  readonly terminalSummary?: (ownerId: number) => string
  readonly emitChunk: (ownerId: number, event: AssistantChunkEvent) => void
  readonly emitEnd: (ownerId: number, event: AssistantEndEvent) => void
  readonly now?: () => number
}

type Preview = ApprovedContext & {
  readonly ownerId: number
  readonly prompt: string
  readonly expiresAt: number
}

type Request = {
  readonly ownerId: number
  readonly requestId: string
  readonly context: ApprovedContext
  readonly controller: AbortController
  sequence: number
  response: string
  terminal: boolean
}

export class AssistantService {
  private readonly previews = new Map<string, Preview>()
  private readonly requests = new Map<number, Request>()
  private readonly now: () => number

  constructor(private readonly options: AssistantOptions) {
    this.now = options.now ?? Date.now
  }

  async preview(
    ownerId: number,
    input: { readonly relativePath: string; readonly prompt: string },
  ): Promise<IpcResult<{
    readonly previewToken: string
    readonly expiresAt: number
    readonly manifest: ApprovedContext["preview"]["manifest"]
    readonly byteCount: number
  }>> {
    const built = await buildApprovedContext({
      readFile: this.options.readFile,
      relativePath: input.relativePath,
      prompt: input.prompt,
      ...(this.options.terminalSummary === undefined
        ? {}
        : { terminalSummary: this.options.terminalSummary(ownerId) }),
    })
    if (!built.ok) return built
    const previewToken = randomUUID()
    const expiresAt = this.now() + PREVIEW_TTL_MS
    this.previews.set(previewToken, {
      ...built.value,
      ownerId,
      prompt: input.prompt,
      expiresAt,
    })
    return {
      ok: true,
      value: {
        previewToken,
        expiresAt,
        manifest: built.value.preview.manifest,
        byteCount: built.value.preview.byteCount,
      },
    }
  }

  async start(
    ownerId: number,
    input: { readonly previewToken: string; readonly requestId: string },
  ): Promise<IpcResult<{ readonly requestId: string }>> {
    const preview = this.previews.get(input.previewToken)
    if (preview === undefined || preview.ownerId !== ownerId) {
      return failure("PERMISSION_DENIED")
    }
    this.previews.delete(input.previewToken)
    if (preview.expiresAt <= this.now()) return failure("PERMISSION_DENIED")
    const current = await buildApprovedContext({
      readFile: this.options.readFile,
      relativePath: preview.relativePath,
      prompt: preview.prompt,
      ...(this.options.terminalSummary === undefined
        ? {}
        : { terminalSummary: this.options.terminalSummary(ownerId) }),
    })
    if (
      !current.ok
      || current.value.revision !== preview.revision
      || current.value.snapshot !== preview.snapshot
    ) {
      return failure("CONFLICT")
    }
    const existing = this.requests.get(ownerId)
    if (existing !== undefined) {
      existing.controller.abort()
      this.finish(existing, { outcome: "cancelled" })
    }
    const request: Request = {
      ownerId,
      requestId: input.requestId,
      context: preview,
      controller: new AbortController(),
      sequence: 0,
      response: "",
      terminal: false,
    }
    this.requests.set(ownerId, request)
    void this.run(request)
    return { ok: true, value: { requestId: input.requestId } }
  }

  cancel(
    ownerId: number,
    input: { readonly requestId: string },
  ): IpcResult<{ readonly requestId: string; readonly cancelled: boolean }> {
    const request = this.requests.get(ownerId)
    if (request?.requestId !== input.requestId) {
      return {
        ok: true,
        value: { requestId: input.requestId, cancelled: false },
      }
    }
    request.controller.abort()
    this.finish(request, { outcome: "cancelled" })
    return {
      ok: true,
      value: { requestId: input.requestId, cancelled: true },
    }
  }

  disposeOwner(ownerId: number): void {
    for (const [token, preview] of this.previews) {
      if (preview.ownerId === ownerId) this.previews.delete(token)
    }
    const request = this.requests.get(ownerId)
    if (request === undefined) return
    request.controller.abort()
    this.finish(request, { outcome: "cancelled" })
  }

  dispose(): void {
    for (const ownerId of this.requests.keys()) this.disposeOwner(ownerId)
    this.previews.clear()
  }

  private async run(request: Request): Promise<void> {
    try {
      const provider = await this.options.provider()
      await streamProvider({
        connection: provider,
        ...(this.options.codex === undefined ? {} : { codex: this.options.codex }),
        messages: [
          { role: "system", content: ASSISTANT_SYSTEM_PROMPT },
          { role: "user", content: request.context.snapshot },
        ],
        timeoutMs: 30_000,
        maxBytes: 1_024 * 1_024,
        signal: request.controller.signal,
        onEvent: (event) => {
          if (request.terminal) return
          if (event.kind === "chunk") {
            request.response += event.text
            if (Buffer.byteLength(request.response, "utf8") > MAX_RESPONSE_BYTES) {
              request.controller.abort()
              this.finish(request, { outcome: "failed" })
              return
            }
            this.options.emitChunk(request.ownerId, {
              requestId: request.requestId,
              sequence: request.sequence,
              text: event.text,
            })
            request.sequence += 1
            return
          }
          if (event.kind === "done") {
            const proposal = proposalFrom(request.response, request.context)
            this.finish(request, {
              outcome: "completed",
              ...(proposal === undefined ? {} : { proposal }),
            })
            return
          }
          this.finish(request, {
            outcome: event.kind === "cancelled" ? "cancelled" : "failed",
          })
        },
      })
    } catch (error) {
      if (error instanceof Error) {
        this.finish(request, { outcome: "failed" })
        return
      }
      throw error
    }
  }

  private finish(
    request: Request,
    terminal: Omit<AssistantEndEvent, "requestId">,
  ): void {
    if (request.terminal) return
    request.terminal = true
    if (this.requests.get(request.ownerId) === request) {
      this.requests.delete(request.ownerId)
    }
    this.options.emitEnd(request.ownerId, {
      requestId: request.requestId,
      ...terminal,
    })
  }
}
