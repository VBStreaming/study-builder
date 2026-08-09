import type {
  FileContent,
  FileMutation,
  FileSystemEntry,
  FileSystemError,
  RenameMutation,
  WorkspaceChange,
} from "./filesystem-contracts.js"
import type { WorkspaceError, WorkspaceSnapshot } from "./workspace-contracts.js"
import type { Result } from "./result.js"
import type { TerminalDataListener, TerminalError, TerminalExitListener, TerminalSize, TerminalSnapshot } from "./terminal-contracts.js"
import type { AssistantDeltaListener, AssistantRequest, ConversationError, ConversationReply } from "./assistant-contracts.js"

export type StudyBuilderApi = {
  readonly workspace: {
    readonly pick: () => Promise<Result<WorkspaceSnapshot, WorkspaceError>>
    readonly restore: () => Promise<Result<WorkspaceSnapshot, WorkspaceError>>
    readonly list: (relativePath?: string) => Promise<Result<readonly FileSystemEntry[], FileSystemError>>
    readonly onChanged: (listener: (change: WorkspaceChange) => void) => () => void
  }
  readonly file: {
    readonly read: (relativePath: string) => Promise<Result<FileContent, FileSystemError>>
    readonly create: (relativePath: string, content?: string) => Promise<Result<FileMutation, FileSystemError>>
    readonly createDirectory: (relativePath: string) => Promise<Result<FileMutation, FileSystemError>>
    readonly write: (input: {
      readonly relativePath: string
      readonly content: string
      readonly expectedRevision: string
    }) => Promise<Result<FileMutation, FileSystemError>>
    readonly rename: (input: {
      readonly fromRelativePath: string
      readonly toRelativePath: string
      readonly expectedRevision: string
    }) => Promise<Result<RenameMutation, FileSystemError>>
    readonly trash: (input: {
      readonly relativePath: string
      readonly expectedRevision: string
      readonly confirmed: boolean
    }) => Promise<Result<{ readonly relativePath: string; readonly trashed: true }, FileSystemError>>
  }
  readonly terminal: {
    readonly open: (size: TerminalSize) => Promise<Result<TerminalSnapshot, TerminalError>>
    readonly write: (data: string) => Promise<Result<null, TerminalError>>
    readonly resize: (size: TerminalSize) => Promise<Result<null, TerminalError>>
    readonly close: () => Promise<Result<null, TerminalError>>
    readonly onData: (listener: TerminalDataListener) => () => void
    readonly onExit: (listener: TerminalExitListener) => () => void
  }
  readonly assistant: {
    readonly ask: (request: AssistantRequest) => Promise<Result<ConversationReply, ConversationError>>
    readonly cancel: () => Promise<Result<null, ConversationError>>
    readonly reset: () => Promise<Result<null, ConversationError>>
    readonly onDelta: (listener: AssistantDeltaListener) => () => void
  }
}
