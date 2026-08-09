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
}
