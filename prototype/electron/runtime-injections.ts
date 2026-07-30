import { mkdir, rename, writeFile } from "node:fs/promises"
import { basename, isAbsolute, join } from "node:path"
import {
  dialog,
  safeStorage,
  shell,
  type BrowserWindow,
} from "electron"
import type { Encryption } from "./provider/secret-vault.js"
import type { NativeDirectoryPicker } from "./workspace/workspace-picker.js"

class InjectedStorageFailure extends Error {}
class InjectedWorkspaceRenameFailure extends Error {}
class InjectedWorkspacePickerFailure extends Error {}

export function storageFailureInjection(): {
  readonly beforeRename?: () => Promise<void>
} {
  return process.env["NODE_ENV"] === "test" &&
    process.env["STUDY_BUILDER_TEST_FAIL_WRITES"] === "1"
    ? {
        beforeRename: async () => {
          throw new InjectedStorageFailure()
        },
      }
    : {}
}

export function providerEncryption(): Encryption {
  if (
    process.env["NODE_ENV"] === "test" &&
    process.env["STUDY_BUILDER_TEST_DISABLE_ENCRYPTION"] === "1"
  ) {
    return {
      isEncryptionAvailable: () => false,
      encryptString: (value) => Buffer.from(value),
      decryptString: (value) => value.toString("utf8"),
    }
  }
  return safeStorage
}

export function workspacePicker(window: BrowserWindow | undefined): NativeDirectoryPicker {
  if (process.env["NODE_ENV"] === "test") {
    switch (process.env["STUDY_BUILDER_TEST_PICKER_RESULT"]) {
      case "cancelled":
        return async () => ({ canceled: true, filePaths: [] })
      case "denied":
        return async () => {
          throw new InjectedWorkspacePickerFailure()
        }
    }
  }
  const injectedRoot = process.env["STUDY_BUILDER_TEST_WORKSPACE"]
  if (
    process.env["NODE_ENV"] === "test"
    && injectedRoot !== undefined
    && isAbsolute(injectedRoot)
  ) {
    return async () => ({ canceled: false, filePaths: [injectedRoot] })
  }
  return (options) => window === undefined
    ? dialog.showOpenDialog({ properties: [...options.properties] })
    : dialog.showOpenDialog(window, { properties: [...options.properties] })
}

export function workspaceTrashItem(): (target: string) => Promise<void> {
  if (
    process.env["NODE_ENV"] === "test"
    && process.env["STUDY_BUILDER_TEST_RENAME_FAILURE"] === "directory-trash"
  ) {
    return async () => {
      throw new InjectedWorkspaceRenameFailure()
    }
  }
  const injectedTrashRoot = process.env["STUDY_BUILDER_TEST_TRASH_DIR"]
  if (
    process.env["NODE_ENV"] === "test"
    && injectedTrashRoot !== undefined
    && isAbsolute(injectedTrashRoot)
  ) {
    return async (target) => {
      await mkdir(injectedTrashRoot, { recursive: true })
      await rename(target, join(injectedTrashRoot, basename(target)))
    }
  }
  return (target) => shell.trashItem(target)
}

export function workspaceRenameFailureInjection(): {
  readonly copyFileExclusive?: (source: string, destination: string) => Promise<void>
  readonly copyDirectoryExclusive?: (source: string, destination: string) => Promise<void>
  readonly retireFile?: (source: string) => Promise<void>
  readonly afterCopy?: (
    kind: "file" | "directory",
    source: string,
    destination: string,
  ) => Promise<void>
} {
  if (process.env["NODE_ENV"] !== "test") return {}
  switch (process.env["STUDY_BUILDER_TEST_RENAME_FAILURE"]) {
    case "file-copy":
      return {
        copyFileExclusive: async () => {
          throw new InjectedWorkspaceRenameFailure()
        },
      }
    case "file-recheck":
      return {
        afterCopy: async (kind, source) => {
          if (kind === "file") await writeFile(source, "changed during rename\n")
        },
      }
    case "file-unlink":
      return {
        retireFile: async () => {
          throw new InjectedWorkspaceRenameFailure()
        },
      }
    case "directory-copy":
      return {
        copyDirectoryExclusive: async () => {
          throw new InjectedWorkspaceRenameFailure()
        },
      }
    case "directory-source-recheck":
      return {
        afterCopy: async (kind, source) => {
          if (kind === "directory") {
            await writeFile(join(source, "late.ts"), "late source mutation\n")
          }
        },
      }
    case "destination-manifest":
      return {
        afterCopy: async (kind, _source, destination) => {
          if (kind === "directory") {
            await writeFile(join(destination, "main.ts"), "tampered destination\n")
          }
        },
      }
    default:
      return {}
  }
}
