import { watch } from "node:fs"
import { lstat } from "node:fs/promises"
import type { FSWatcher } from "node:fs"
import {
  isIgnoredWorkspacePath,
  normalizeWorkspaceRelativePath,
  resolveWorkspaceEventPath,
  type WorkspaceGrant,
} from "./workspace-policy.js"
import { entryRevision } from "./workspace-revision.js"

export type WorkspaceChange = {
  readonly kind: "created" | "changed" | "renamed" | "removed" | "unknown"
  readonly relativePath: string
  readonly previousRelativePath?: string
  readonly revision?: number
}

export type WorkspaceDidChangeEvent = {
  readonly watchId: string
  readonly sequence: number
  readonly changes: readonly WorkspaceChange[]
}

type WatchListener = (
  eventType: "rename" | "change",
  filename: string | null,
) => void

export type WorkspaceWatchFactory = (
  path: string,
  options: { readonly recursive: true; readonly encoding: "utf8" },
  listener: WatchListener,
) => Pick<FSWatcher, "close">

type WorkspaceWatcherOptions = {
  readonly grant: WorkspaceGrant
  readonly watchId: string
  readonly emit: (event: WorkspaceDidChangeEvent) => void
  readonly watchFactory?: WorkspaceWatchFactory
  readonly debounceMs?: number
}

function nativeWatchFactory(
  root: string,
  options: { readonly recursive: true; readonly encoding: "utf8" },
  listener: WatchListener,
): FSWatcher {
  return watch(root, options, listener)
}

function isMissing(error: unknown): boolean {
  return error instanceof Error
    && "code" in error
    && (error.code === "ENOENT" || error.code === "ENOTDIR")
}

export class WorkspaceWatcher {
  readonly pending = new Map<string, "rename" | "change">()
  readonly debounceMs: number
  readonly watchFactory: WorkspaceWatchFactory
  readonly options: WorkspaceWatcherOptions
  native: Pick<FSWatcher, "close"> | null = null
  timer: NodeJS.Timeout | null = null
  sequence = 0
  closed = false

  constructor(options: WorkspaceWatcherOptions) {
    this.options = options
    this.debounceMs = options.debounceMs ?? 100
    this.watchFactory = options.watchFactory ?? nativeWatchFactory
  }

  async start(): Promise<void> {
    if (this.closed || this.native !== null) return
    this.native = this.watchFactory(
      this.options.grant.canonicalRoot,
      { recursive: true, encoding: "utf8" },
      (eventType, filename) => {
        if (this.closed || filename === null) return
        const parsed = normalizeWorkspaceRelativePath(filename, "file")
        if (!parsed.ok || isIgnoredWorkspacePath(parsed.value)) return
        this.pending.set(parsed.value, eventType)
        if (this.timer !== null) clearTimeout(this.timer)
        this.timer = setTimeout(async () => {
          this.timer = null
          await this.flush()
        }, this.debounceMs)
      },
    )
  }

  async flush(): Promise<void> {
    if (this.closed || this.pending.size === 0) return
    const raw = [...this.pending.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
    this.pending.clear()
    const changes: WorkspaceChange[] = []
    for (const [relativePath, eventType] of raw) {
      const allowed = await resolveWorkspaceEventPath(
        this.options.grant,
        relativePath,
      )
      if (!allowed.ok) continue
      try {
        const stats = await lstat(allowed.value.absolutePath)
        if (stats.isSymbolicLink()) continue
        const revalidated = await resolveWorkspaceEventPath(
          this.options.grant,
          relativePath,
        )
        if (!revalidated.ok || !revalidated.value.exists) continue
        changes.push({
          kind: eventType === "change" ? "changed" : "created",
          relativePath,
          revision: await entryRevision(revalidated.value.absolutePath),
        })
      } catch (error) {
        if (isMissing(error)) {
          const removed = await resolveWorkspaceEventPath(
            this.options.grant,
            relativePath,
          )
          if (removed.ok && !removed.value.exists) {
            changes.push({ kind: "removed", relativePath })
          }
          continue
        }
        if (error instanceof Error) {
          changes.push({ kind: "unknown", relativePath })
          continue
        }
        throw error
      }
    }
    for (let offset = 0; offset < changes.length; offset += 256) {
      const batch = changes.slice(offset, offset + 256)
      if (batch.length === 0 || this.closed) continue
      this.options.emit({
        watchId: this.options.watchId,
        sequence: this.sequence,
        changes: batch,
      })
      this.sequence += 1
    }
  }

  close(): void {
    if (this.closed) return
    this.closed = true
    if (this.timer !== null) clearTimeout(this.timer)
    this.timer = null
    this.pending.clear()
    this.native?.close()
    this.native = null
  }
}
