type IpcResult<T> =
  | { readonly ok: true; readonly value: T }
  | {
      readonly ok: false
      readonly error: {
        readonly code:
          | "INVALID_INPUT"
          | "PERMISSION_DENIED"
          | "NOT_FOUND"
          | "CONFLICT"
          | "CANCELLED"
          | "IO_ERROR"
          | "PROCESS_ERROR"
          | "PROVIDER_ERROR"
          | "UNAVAILABLE"
        readonly message: string
        readonly retryable: boolean
      }
    }
type JsonValue =
  | null
  | boolean
  | number
  | string
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue }
type WikiBlock = {
  readonly id: string
  readonly type: string
  readonly content: JsonValue
}
type AppStatePatch = {
  readonly screen?: JsonValue
  readonly book?: JsonValue
  readonly page?: JsonValue
  readonly mode?: JsonValue
  readonly step?: JsonValue
  readonly workspace?: JsonValue
  readonly file?: JsonValue
  readonly run?: JsonValue
  readonly layout?: JsonValue
}
type WikiDocument = {
  readonly id: string
  readonly bookId: string
  readonly title: string
  readonly blocks: readonly WikiBlock[]
}
type RevisionedDocument = {
  readonly revision: number
  readonly document: WikiDocument
}
type ProviderType = "openai" | "gemini" | "openai-compatible" | "codex"
type ReasoningEffort = "default" | "low" | "medium" | "high"
type ProviderMetadata = {
  readonly id: string
  readonly name: string
  readonly type: ProviderType
  readonly baseUrl: string
  readonly model: string
  readonly reasoningEffort: ReasoningEffort
  readonly hasKey: boolean
  readonly maskedKey: string | null
  readonly isDefault: boolean
  readonly requiresApiKey: boolean
  readonly authKind: "api-key" | "codex-cli"
}
type CodexAuthStatus = {
  readonly installed: boolean
  readonly loggedIn: boolean
  readonly executablePath: string | null
  readonly version: string | null
  readonly detail: string
}
type EnvironmentCheck = {
  readonly id: "java" | "javac" | "python" | "git" | "homebrew" | "codex" | "gradle"
  readonly label: string
  readonly required: boolean
  readonly status: "ready" | "warning" | "missing"
  readonly version: string | null
  readonly executable: string | null
  readonly detail: string
  readonly installHint: string | null
  readonly installCommand: string | null
}
type EnvironmentReport = {
  readonly checkedAt: string
  readonly platform: string
  readonly workspacePath: string | null
  readonly template: {
    readonly id: "spring-boot-rest"
    readonly version: number
    readonly displayName: string
    readonly requiredJavaMajor: number
    readonly entryFile: string
    readonly guideFile: string
    readonly testCommand: string
  } | null
  readonly ready: boolean
  readonly canInitializeTemplate: boolean
  readonly items: readonly EnvironmentCheck[]
}
type Unsubscribe = () => void
type WorkspaceTreeEntry = {
  readonly relativePath: string
  readonly name: string
  readonly kind: "file" | "directory"
  readonly revision: number
  readonly depth: number
}
type WorkspaceDidChangeEvent = {
  readonly watchId: string
  readonly sequence: number
  readonly changes: readonly {
    readonly kind: "created" | "changed" | "renamed" | "removed" | "unknown"
    readonly relativePath: string
    readonly previousRelativePath?: string
    readonly revision?: number
  }[]
}
type AssistantContextManifest = {
  readonly page: string
  readonly step: string
  readonly file: {
    readonly relativePath: string
    readonly byteCount: number
    readonly revision: number
  }
  readonly relatedFiles: readonly {
    readonly relativePath: string
    readonly byteCount: number
    readonly includedByteCount: number
    readonly revision: number
    readonly truncated: boolean
  }[]
  readonly history: {
    readonly messageCount: number
    readonly byteCount: number
  }
  readonly terminal: {
    readonly byteCount: number
    readonly truncated: boolean
    readonly included: boolean
  }
}

interface StudyBuilderApi {
  readonly navigation: {
    readonly openExternal: (input: { readonly url: string }) => Promise<IpcResult<{ readonly opened: true }>>
  }
  readonly appState: {
    readonly get: () => Promise<IpcResult<{ readonly revision: number; readonly state: Readonly<Record<string, JsonValue>> }>>
    readonly update: (input: { readonly expectedRevision: number; readonly patch: AppStatePatch }) => Promise<IpcResult<{ readonly revision: number; readonly state: Readonly<Record<string, JsonValue>> }>>
  }
  readonly wiki: {
    readonly list: (input: { readonly bookId: string }) => Promise<IpcResult<readonly { readonly id: string; readonly bookId: string; readonly title: string }[]>>
    readonly get: (input: { readonly documentId: string }) => Promise<IpcResult<RevisionedDocument>>
    readonly create: (input: { readonly bookId: string; readonly title: string; readonly blocks: readonly WikiBlock[] }) => Promise<IpcResult<RevisionedDocument>>
    readonly update: (input: { readonly documentId: string; readonly expectedRevision: number; readonly title: string; readonly blocks: readonly WikiBlock[] }) => Promise<IpcResult<RevisionedDocument>>
    readonly remove: (input: { readonly documentId: string; readonly expectedRevision: number; readonly confirmed: true }) => Promise<IpcResult<{ readonly documentId: string }>>
    readonly savePracticeNote: (input: { readonly documentId: string; readonly expectedRevision: number; readonly anchorId: string; readonly note: string; readonly runSummary: string }) => Promise<IpcResult<RevisionedDocument>>
  }
  readonly workspace: {
    readonly pick: () => Promise<IpcResult<{ readonly id: string; readonly name: string; readonly rootName: string } | null>>
    readonly restore: () => Promise<IpcResult<{ readonly id: string; readonly name: string; readonly rootName: string } | null>>
    readonly tree: (input: { readonly relativePath: string; readonly maxDepth: 20 }) => Promise<IpcResult<readonly WorkspaceTreeEntry[]>>
    readonly createDirectory: (input: { readonly relativePath: string }) => Promise<IpcResult<{ readonly relativePath: string; readonly revision: number }>>
    readonly rename: (input: { readonly fromRelativePath: string; readonly toRelativePath: string; readonly expectedRevision: number }) => Promise<IpcResult<{ readonly fromRelativePath: string; readonly relativePath: string; readonly revision: number }>>
    readonly trash: (input: { readonly relativePath: string; readonly expectedRevision: number; readonly confirmed: true }) => Promise<IpcResult<{ readonly relativePath: string; readonly trashed: true }>>
    readonly watch: () => Promise<IpcResult<{ readonly watchId: string }>>
    readonly unwatch: (input: { readonly watchId: string }) => Promise<IpcResult<{ readonly watchId: string; readonly stopped: boolean }>>
    readonly onDidChange: (listener: (event: WorkspaceDidChangeEvent) => void) => Unsubscribe
    readonly initializeTemplate: (input: { readonly templateId: "spring-boot-rest"; readonly confirmed: true }) => Promise<IpcResult<{
      readonly templateId: "spring-boot-rest"
      readonly templateVersion: number
      readonly displayName: string
      readonly entryFile: string
      readonly guideFile: string
      readonly testCommand: string
      readonly createdFiles: number
      readonly totalBytes: number
      readonly archiveSha256: string
    }>>
  }
  readonly environment: {
    readonly inspect: () => Promise<IpcResult<EnvironmentReport>>
  }
  readonly file: {
    readonly read: (input: { readonly relativePath: string }) => Promise<IpcResult<{ readonly relativePath: string; readonly content: string; readonly revision: number }>>
    readonly create: (input: { readonly relativePath: string; readonly content?: string }) => Promise<IpcResult<{ readonly relativePath: string; readonly revision: number }>>
    readonly write: (input: { readonly relativePath: string; readonly content: string; readonly expectedRevision: number; readonly confirmed: true }) => Promise<IpcResult<{ readonly relativePath: string; readonly revision: number }>>
  }
  readonly terminal: {
    readonly approve: (input: { readonly commandId: string; readonly display: string; readonly executable: string; readonly args: readonly string[] }) => Promise<IpcResult<{ readonly approvalToken: string; readonly expiresAt: number }>>
    readonly start: (input: { readonly approvalToken: string; readonly cols: number; readonly rows: number }) => Promise<IpcResult<{ readonly sessionId: string }>>
    readonly input: (input: { readonly sessionId: string; readonly data: string }) => Promise<IpcResult<{ readonly sessionId: string; readonly accepted: true }>>
    readonly resize: (input: { readonly sessionId: string; readonly cols: number; readonly rows: number }) => Promise<IpcResult<{ readonly sessionId: string }>>
    readonly cancel: (input: { readonly sessionId: string }) => Promise<IpcResult<{ readonly sessionId: string; readonly stopped: boolean }>>
    readonly onData: (listener: (event: { readonly sessionId: string; readonly chunk: string }) => void) => Unsubscribe
    readonly onExit: (listener: (event: { readonly sessionId: string; readonly exitCode: number | null; readonly signal: number | null; readonly summary: string }) => void) => Unsubscribe
  }
  readonly provider: {
    readonly list: () => Promise<IpcResult<readonly ProviderMetadata[]>>
    readonly listModels: (input: { readonly providerId: string }) => Promise<IpcResult<{ readonly models: readonly string[] }>>
    readonly save: (input: { readonly id?: string; readonly name: string; readonly type: ProviderType; readonly baseUrl: string; readonly model: string; readonly reasoningEffort: ReasoningEffort; readonly apiKey?: string; readonly persistKey: boolean; readonly sessionOnlyConfirmed: boolean }) => Promise<IpcResult<ProviderMetadata>>
    readonly test: (input: { readonly providerId: string; readonly requestId: string }) => Promise<IpcResult<{ readonly requestId: string; readonly latencyMs: number; readonly model: string }>>
    readonly cancelTest: (input: { readonly requestId: string }) => Promise<IpcResult<{ readonly requestId: string; readonly cancelled: boolean }>>
    readonly setDefault: (input: { readonly providerId: string }) => Promise<IpcResult<ProviderMetadata>>
    readonly remove: (input: { readonly providerId: string; readonly confirmed: true }) => Promise<IpcResult<{ readonly providerId: string }>>
    readonly replaceKey: (input: { readonly providerId: string; readonly apiKey: string; readonly persistKey: boolean; readonly sessionOnlyConfirmed: boolean }) => Promise<IpcResult<ProviderMetadata>>
    readonly clearKey: (input: { readonly providerId: string; readonly confirmed: true }) => Promise<IpcResult<ProviderMetadata>>
    readonly authStatus: (input: { readonly providerId: string }) => Promise<IpcResult<CodexAuthStatus>>
    readonly login: (input: { readonly providerId: string; readonly confirmed: true }) => Promise<IpcResult<{ readonly started: true }>>
  }
  readonly assistant: {
    readonly preview: (input: { readonly relativePath: string; readonly prompt: string }) => Promise<IpcResult<{ readonly previewToken: string; readonly expiresAt: number; readonly manifest: AssistantContextManifest; readonly byteCount: number }>>
    readonly previewWiki: (input: { readonly documentId: string; readonly blockId: string; readonly selectedText: string; readonly question: string }) => Promise<IpcResult<{ readonly previewToken: string; readonly expiresAt: number; readonly manifest: AssistantContextManifest; readonly byteCount: number }>>
    readonly start: (input: { readonly previewToken: string; readonly requestId: string }) => Promise<IpcResult<{ readonly requestId: string }>>
    readonly cancel: (input: { readonly requestId: string }) => Promise<IpcResult<{ readonly requestId: string; readonly cancelled: boolean }>>
    readonly onChunk: (listener: (event: { readonly requestId: string; readonly sequence: number; readonly text: string }) => void) => Unsubscribe
    readonly onEnd: (listener: (event: { readonly requestId: string; readonly outcome: "completed" | "cancelled" | "failed"; readonly proposal?: { readonly relativePath: string; readonly baseRevision: number; readonly replacement: string } }) => void) => Unsubscribe
  }
}

declare global {
  interface Window {
    readonly studyBuilder?: StudyBuilderApi
  }
}

export {}
