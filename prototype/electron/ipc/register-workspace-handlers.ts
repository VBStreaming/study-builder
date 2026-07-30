import type { ServiceHandler } from "./register-handlers.js"
import {
  validateFileCreate,
  validateFileRead,
  validateFileWrite,
  validateWorkspaceCreateDirectory,
  validateWorkspaceRename,
  validateWorkspaceTrash,
  validateWorkspaceTree,
  validateWorkspaceUnwatch,
} from "./validate.js"
import type { WorkspaceDidChangeEvent } from "../workspace/workspace-watch.js"
import type { WorkspaceService } from "../workspace/workspace-service.js"

type WorkspaceMember =
  | "workspace.pick"
  | "workspace.restore"
  | "workspace.tree"
  | "file.read"
  | "file.create"
  | "file.write"
  | "workspace.createDirectory"
  | "workspace.rename"
  | "workspace.trash"
  | "workspace.watch"
  | "workspace.unwatch"

export type WorkspaceHandlers = {
  readonly handlers: Readonly<Record<WorkspaceMember, ServiceHandler>>
  readonly dispose: () => void
}

export function createWorkspaceHandlers(options: {
  readonly service: WorkspaceService
  readonly emit: (ownerId: number, event: WorkspaceDidChangeEvent) => void
}): WorkspaceHandlers {
  return {
    handlers: {
      "workspace.pick": async () => options.service.pick(),
      "workspace.restore": async () => options.service.restore(),
      "workspace.tree": async (input) => {
        const parsed = validateWorkspaceTree(input)
        return parsed.ok ? options.service.tree(parsed.value) : parsed
      },
      "file.read": async (input) => {
        const parsed = validateFileRead(input)
        return parsed.ok ? options.service.readFile(parsed.value) : parsed
      },
      "file.create": async (input) => {
        const parsed = validateFileCreate(input)
        return parsed.ok ? options.service.createFile(parsed.value) : parsed
      },
      "file.write": async (input) => {
        const parsed = validateFileWrite(input)
        return parsed.ok ? options.service.writeFile(parsed.value) : parsed
      },
      "workspace.createDirectory": async (input) => {
        const parsed = validateWorkspaceCreateDirectory(input)
        return parsed.ok ? options.service.createDirectory(parsed.value) : parsed
      },
      "workspace.rename": async (input) => {
        const parsed = validateWorkspaceRename(input)
        return parsed.ok ? options.service.rename(parsed.value) : parsed
      },
      "workspace.trash": async (input) => {
        const parsed = validateWorkspaceTrash(input)
        return parsed.ok ? options.service.trash(parsed.value) : parsed
      },
      "workspace.watch": async (_input, ownerId) =>
        options.service.watch(
          ownerId,
          (event) => options.emit(ownerId, event),
        ),
      "workspace.unwatch": async (input, ownerId) => {
        const parsed = validateWorkspaceUnwatch(input)
        return parsed.ok
          ? options.service.unwatch(ownerId, parsed.value.watchId)
          : parsed
      },
    },
    dispose: () => options.service.dispose(),
  }
}
