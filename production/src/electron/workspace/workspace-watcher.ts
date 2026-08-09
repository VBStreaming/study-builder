import { watch as watchDirectory, type FSWatcher } from "node:fs"
import { lstat, readdir } from "node:fs/promises"
import { join, relative, sep } from "node:path"
import { failure, success, type Result } from "../../shared/result.js"
import {
  type FileSystemError,
  type WorkspaceChangeListener,
  type WorkspaceWatchHandle,
} from "../../shared/filesystem-contracts.js"
import { filesystemError } from "./path-policy.js"

function relativeWorkspacePath(root: string, path: string): string | null {
  const value = relative(root, path)
  if (value === "" || value === ".." || value.startsWith(`..${sep}`)) return null
  return value.replaceAll(sep, "/")
}

export async function startWorkspaceWatch(
  root: string,
  listener: WorkspaceChangeListener,
): Promise<Result<WorkspaceWatchHandle, FileSystemError>> {
  const watchers = new Map<string, FSWatcher>()
  let stopped = false

  const stop = (): void => {
    if (stopped) return
    stopped = true
    for (const watcher of watchers.values()) watcher.close()
    watchers.clear()
  }

  const addDirectory = (directory: string): void => {
    if (stopped || watchers.has(directory)) return
    const watcher = watchDirectory(directory, { persistent: false }, (eventType, filename) => {
      if (stopped || filename === null) return
      const changedPath = join(directory, filename.toString())
      const relativePath = relativeWorkspacePath(root, changedPath)
      if (relativePath === null) return
      void handleEvent(eventType, changedPath, relativePath)
    })
    watcher.on("error", (error) => {
      if (stopped) return
      listener({
        kind: "error",
        message: error.message || "Workspace watcher failed",
        recoverable: true,
      })
      stop()
    })
    watchers.set(directory, watcher)
  }

  const handleEvent = async (
    eventType: "rename" | "change",
    changedPath: string,
    relativePath: string,
  ): Promise<void> => {
    if (stopped) return
    try {
      const information = await lstat(changedPath)
      if (information.isDirectory()) await addTree(changedPath)
      listener({ kind: eventType === "rename" ? "created" : "changed", relativePath })
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") {
        closeTree(changedPath)
        listener({ kind: "removed", relativePath })
        return
      }
      stop()
    }
  }

  const closeTree = (directory: string): void => {
    for (const [watchedPath, watcher] of watchers) {
      if (watchedPath === directory || watchedPath.startsWith(`${directory}${sep}`)) {
        watcher.close()
        watchers.delete(watchedPath)
      }
    }
  }

  const addTree = async (directory: string): Promise<void> => {
    addDirectory(directory)
    const children = await readdir(directory, { withFileTypes: true })
    for (const child of children) {
      if (child.isDirectory()) await addTree(join(directory, child.name))
    }
  }

  try {
    const information = await lstat(root)
    if (!information.isDirectory()) return failure(filesystemError("NOT_DIRECTORY"))
    await addTree(root)
    return success({ stop })
  } catch (error) {
    stop()
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return failure(filesystemError("NOT_FOUND"))
    }
    return failure(filesystemError("IO_ERROR"))
  }
}
