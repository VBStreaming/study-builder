import { randomUUID } from "node:crypto"
import { failure, type IpcResult } from "../ipc/errors.js"
import { streamProvider, type ProviderConnection } from "../provider/provider-adapter.js"
import type { CodexCliService } from "../provider/codex-cli.js"
import type { RevisionedDocument } from "../storage/app-repository.js"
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
  "You are the Study Builder learning tutor embedded in a local-first wiki and programming workspace.",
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
  readonly readWikiDocument?: (documentId: string) => Promise<RevisionedDocument>
  readonly provider: () => Promise<ProviderConnection>
  readonly codex?: CodexCliService
  readonly terminalSummary?: (ownerId: number) => string
  readonly emitChunk: (ownerId: number, event: AssistantChunkEvent) => void
  readonly emitEnd: (ownerId: number, event: AssistantEndEvent) => void
  readonly now?: () => number
}

type WikiInput = {
  readonly documentId: string
  readonly blockId: string
  readonly selectedText: string
  readonly question: string
}

type Preview = ApprovedContext & {
  readonly ownerId: number
  readonly prompt: string
  readonly expiresAt: number
  readonly kind: "workspace" | "wiki"
  readonly wikiInput?: WikiInput
}

type Request = {
  readonly ownerId: number
  readonly requestId: string
  readonly context: ApprovedContext
  readonly controller: AbortController
  readonly kind: Preview["kind"]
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
      kind: "workspace",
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

  async previewWiki(
    ownerId: number,
    input: WikiInput,
  ): Promise<IpcResult<{
    readonly previewToken: string
    readonly expiresAt: number
    readonly manifest: ApprovedContext["preview"]["manifest"]
    readonly byteCount: number
  }>> {
    const built = await this.buildWikiContext(input)
    if (!built.ok) return built
    const previewToken = randomUUID()
    const expiresAt = this.now() + PREVIEW_TTL_MS
    this.previews.set(previewToken, {
      ...built.value,
      ownerId,
      prompt: input.question,
      expiresAt,
      kind: "wiki",
      wikiInput: input,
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
    const current = preview.kind === "wiki" && preview.wikiInput
      ? await this.buildWikiContext(preview.wikiInput)
      : await buildApprovedContext({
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
      kind: preview.kind,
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
            const proposal = request.kind === "workspace"
              ? proposalFrom(request.response, request.context)
              : undefined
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

  private async buildWikiContext(input: WikiInput): Promise<IpcResult<ApprovedContext>> {
    if (this.options.readWikiDocument === undefined) return failure("UNAVAILABLE")
    const current = await this.options.readWikiDocument(input.documentId)
    const block = current.document.blocks.find((candidate) => candidate.id === input.blockId)
    if (
      block === undefined
      || typeof block.content !== "string"
      || !block.content.includes(input.selectedText)
    ) {
      return failure("CONFLICT")
    }
    const snapshot = JSON.stringify({
      instructions: [
        "선택한 문장을 현재 학습 문서의 문맥 안에서 설명하세요.",
        "문서에 없는 사실은 일반 지식임을 구분하고, 이해하기 쉬운 한국어로 답하세요.",
        "파일 수정안이나 명령 실행을 제안하지 마세요.",
      ],
      question: input.question,
      selectedText: input.selectedText,
      document: {
        id: current.document.id,
        title: current.document.title,
        blocks: current.document.blocks.map(({ id, type, content }) => ({ id, type, content })),
      },
    })
    if (Buffer.byteLength(snapshot, "utf8") > 128 * 1_024) return failure("INVALID_INPUT")
    const byteCount = Buffer.byteLength(block.content, "utf8")
    return {
      ok: true,
      value: {
        snapshot,
        relativePath: `wiki/${current.document.id}.md`,
        revision: current.revision,
        preview: {
          byteCount: Buffer.byteLength(snapshot, "utf8"),
          manifest: {
            page: current.document.title,
            step: "선택 문장 질문",
            file: {
              relativePath: `wiki/${current.document.id}.md`,
              byteCount,
              revision: current.revision,
            },
            relatedFiles: [],
            history: { messageCount: 0, byteCount: 0 },
            terminal: { byteCount: 0, truncated: false, included: false },
          },
        },
      },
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
