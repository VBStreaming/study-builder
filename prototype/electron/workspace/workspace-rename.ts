import {
  constants,
  copyFile,
} from "node:fs"
import {
  cp,
  lstat,
  unlink,
} from "node:fs/promises"
import path from "node:path"
import type { IpcResult } from "../ipc/errors.js"
import { IpcContractError, failure } from "../ipc/errors.js"
import {
  resolveWorkspaceDestination,
  resolveWorkspacePath,
  type WorkspaceGrant,
} from "./workspace-policy.js"
import {
  copyManifestsMatch,
  entryRevision,
  strictWorkspaceDirectoryManifest,
} from "./workspace-revision.js"

export type WorkspaceRenameInput = {
  readonly fromRelativePath: string
  readonly toRelativePath: string
  readonly expectedRevision: number
}

type RenameDependencies = {
  readonly trashItem: (path: string) => Promise<void>
  readonly copyFileExclusive?: (source: string, destination: string) => Promise<void>
  readonly copyDirectoryExclusive?: (source: string, destination: string) => Promise<void>
  readonly retireFile?: (source: string) => Promise<void>
  readonly afterCopy?: (
    kind: "file" | "directory",
    source: string,
    destination: string,
  ) => Promise<void>
}

const DIRECTORY_TRASH_FAILURE = {
  ok: false,
  error: {
    code: "IO_ERROR",
    message: "The folder was copied, but the original could not be moved to Trash. Both folders remain; review them before continuing.",
    retryable: false,
  },
} as const satisfies IpcResult<never>

function isErrno(error: unknown, code: string): boolean {
  return error instanceof Error
    && "code" in error
    && error.code === code
}

function publicFailure(error: unknown): IpcResult<never> {
  if (error instanceof IpcContractError) return failure(error.code)
  if (isErrno(error, "ENOENT") || isErrno(error, "ENOTDIR")) {
    return failure("NOT_FOUND")
  }
  if (isErrno(error, "EEXIST")) return failure("CONFLICT")
  if (error instanceof Error) return failure("IO_ERROR")
  throw error
}

async function sourceAtRevision(
  grant: WorkspaceGrant,
  relativePath: string,
  expectedRevision: number,
): Promise<IpcResult<string>> {
  const resolved = await resolveWorkspacePath(grant, relativePath)
  if (!resolved.ok) return resolved
  return await entryRevision(resolved.value) === expectedRevision
    ? { ok: true, value: resolved.value }
    : failure("CONFLICT")
}

export async function renameWorkspaceEntry(
  grant: WorkspaceGrant,
  input: WorkspaceRenameInput,
  dependencies: RenameDependencies,
): Promise<IpcResult<{
  readonly fromRelativePath: string
  readonly relativePath: string
  readonly revision: number
}>> {
  try {
    const source = await sourceAtRevision(
      grant,
      input.fromRelativePath,
      input.expectedRevision,
    )
    if (!source.ok) return source
    const destination = await resolveWorkspaceDestination(
      grant,
      input.toRelativePath,
    )
    if (!destination.ok) return destination
    const sourceStats = await lstat(source.value)

    // ponytail: file copy-then-unlink and directory copy-verify-then-trash are non-atomic, data-preserving best efforts; replace with native atomic no-replace when Node/Electron exposes it or measured failures justify a helper.
    if (sourceStats.isFile()) {
      const copy = dependencies.copyFileExclusive
        ?? ((from, to) => new Promise<void>((resolve, reject) => {
          copyFile(from, to, constants.COPYFILE_EXCL, (error) =>
            error === null ? resolve() : reject(error))
        }))
      await copy(source.value, destination.value)
      await dependencies.afterCopy?.("file", source.value, destination.value)
      const verified = await sourceAtRevision(
        grant,
        input.fromRelativePath,
        input.expectedRevision,
      )
      if (!verified.ok) return verified
      const finalSource = await sourceAtRevision(
        grant,
        input.fromRelativePath,
        input.expectedRevision,
      )
      if (!finalSource.ok) return finalSource
      await (dependencies.retireFile ?? unlink)(finalSource.value)
    } else if (sourceStats.isDirectory()) {
      const initialManifest = await strictWorkspaceDirectoryManifest(
        grant,
        input.fromRelativePath,
      )
      const copy = dependencies.copyDirectoryExclusive
        ?? ((from, to) => cp(from, to, {
          recursive: true,
          force: false,
          errorOnExist: true,
          preserveTimestamps: true,
          filter: async (candidate) => {
            const suffix = path.relative(from, candidate)
            const candidateRelativePath = suffix === ""
              ? input.fromRelativePath
              : path.join(input.fromRelativePath, suffix)
            const allowed = await resolveWorkspacePath(
              grant,
              candidateRelativePath,
            )
            if (!allowed.ok) throw new IpcContractError(allowed.error.code)
            return true
          },
        }))
      await copy(source.value, destination.value)
      await dependencies.afterCopy?.("directory", source.value, destination.value)
      const verified = await sourceAtRevision(
        grant,
        input.fromRelativePath,
        input.expectedRevision,
      )
      if (!verified.ok) return verified
      const [sourceManifest, destinationManifest] = await Promise.all([
        strictWorkspaceDirectoryManifest(grant, input.fromRelativePath),
        strictWorkspaceDirectoryManifest(grant, input.toRelativePath),
      ])
      if (
        !copyManifestsMatch(initialManifest, sourceManifest)
        || !copyManifestsMatch(initialManifest, destinationManifest)
      ) {
        return failure("CONFLICT")
      }
      const finalSource = await sourceAtRevision(
        grant,
        input.fromRelativePath,
        input.expectedRevision,
      )
      if (!finalSource.ok) return finalSource
      try {
        await dependencies.trashItem(finalSource.value)
      } catch (error) {
        if (error instanceof Error) return DIRECTORY_TRASH_FAILURE
        throw error
      }
    } else {
      return failure("PERMISSION_DENIED")
    }

    const finalDestination = await resolveWorkspacePath(
      grant,
      input.toRelativePath,
    )
    if (!finalDestination.ok) return finalDestination
    return {
      ok: true,
      value: {
        fromRelativePath: input.fromRelativePath,
        relativePath: input.toRelativePath,
        revision: await entryRevision(finalDestination.value),
      },
    }
  } catch (error) {
    return publicFailure(error)
  }
}
