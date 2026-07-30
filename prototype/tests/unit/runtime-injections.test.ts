import { resolve } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"

const native = vi.hoisted(() => ({
  showOpenDialog: vi.fn(),
  trashItem: vi.fn(),
  safeStorage: {
    isEncryptionAvailable: vi.fn(() => true),
    encryptString: vi.fn((value: string) => Buffer.from(value)),
    decryptString: vi.fn((value: Buffer) => value.toString("utf8")),
  },
}))

vi.mock("electron", () => ({
  dialog: { showOpenDialog: native.showOpenDialog },
  safeStorage: native.safeStorage,
  shell: { trashItem: native.trashItem },
}))

import {
  providerEncryption,
  storageFailureInjection,
  workspacePicker,
  workspaceRenameFailureInjection,
  workspaceTrashItem,
} from "../../electron/runtime-injections.js"

const MANAGED_ENVIRONMENT_KEYS = [
  "NODE_ENV",
  "STUDY_BUILDER_TEST_PICKER_RESULT",
  "STUDY_BUILDER_TEST_WORKSPACE",
  "STUDY_BUILDER_TEST_FAIL_WRITES",
  "STUDY_BUILDER_TEST_DISABLE_ENCRYPTION",
  "STUDY_BUILDER_TEST_RENAME_FAILURE",
  "STUDY_BUILDER_TEST_TRASH_DIR",
] as const
const originalEnvironment: Readonly<Record<
  (typeof MANAGED_ENVIRONMENT_KEYS)[number],
  string | undefined
>> = {
  NODE_ENV: process.env["NODE_ENV"],
  STUDY_BUILDER_TEST_PICKER_RESULT:
    process.env["STUDY_BUILDER_TEST_PICKER_RESULT"],
  STUDY_BUILDER_TEST_WORKSPACE:
    process.env["STUDY_BUILDER_TEST_WORKSPACE"],
  STUDY_BUILDER_TEST_FAIL_WRITES:
    process.env["STUDY_BUILDER_TEST_FAIL_WRITES"],
  STUDY_BUILDER_TEST_DISABLE_ENCRYPTION:
    process.env["STUDY_BUILDER_TEST_DISABLE_ENCRYPTION"],
  STUDY_BUILDER_TEST_RENAME_FAILURE:
    process.env["STUDY_BUILDER_TEST_RENAME_FAILURE"],
  STUDY_BUILDER_TEST_TRASH_DIR:
    process.env["STUDY_BUILDER_TEST_TRASH_DIR"],
}

function setEnvironment(
  values: Readonly<Partial<Record<(typeof MANAGED_ENVIRONMENT_KEYS)[number], string | undefined>>>,
): void {
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
}

afterEach(() => {
  setEnvironment(originalEnvironment)
  native.showOpenDialog.mockReset()
  native.trashItem.mockReset()
  native.safeStorage.isEncryptionAvailable.mockClear()
  native.safeStorage.encryptString.mockClear()
  native.safeStorage.decryptString.mockClear()
})

describe("workspace picker runtime injection", () => {
  it("returns deterministic cancelled and denied outcomes only in test mode", async () => {
    // Given: the main-owned picker running in the test environment.
    setEnvironment({
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_PICKER_RESULT: "cancelled",
      STUDY_BUILDER_TEST_WORKSPACE: undefined,
    })

    // When: tests select each fixed native edge outcome.
    const cancelled = await workspacePicker(undefined)({
      properties: ["openDirectory"],
    })
    process.env["STUDY_BUILDER_TEST_PICKER_RESULT"] = "denied"
    const denied = workspacePicker(undefined)({ properties: ["openDirectory"] })

    // Then: no native dialog is touched and denial remains a main-process failure.
    expect(cancelled).toEqual({ canceled: true, filePaths: [] })
    await expect(denied).rejects.toThrow()
    expect(native.showOpenDialog).not.toHaveBeenCalled()
  })

  it("returns only an absolute injected workspace root in test mode", async () => {
    // Given: an absolute fixture root and no forced picker outcome.
    const workspace = resolve("/tmp/study-builder-picker-workspace")
    setEnvironment({
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_PICKER_RESULT: undefined,
      STUDY_BUILDER_TEST_WORKSPACE: workspace,
    })

    // When: the main-process picker is invoked.
    const selected = await workspacePicker(undefined)({
      properties: ["openDirectory"],
    })

    // Then: the fixture path is returned without exposing an IPC test capability.
    expect(selected).toEqual({ canceled: false, filePaths: [workspace] })
    expect(native.showOpenDialog).not.toHaveBeenCalled()
  })

  it("ignores every test setting in production and rejects relative injection roots", async () => {
    // Given: test settings that must never alter the production picker.
    native.showOpenDialog.mockResolvedValue({ canceled: true, filePaths: [] })
    setEnvironment({
      NODE_ENV: "production",
      STUDY_BUILDER_TEST_PICKER_RESULT: "denied",
      STUDY_BUILDER_TEST_WORKSPACE: "/tmp/production-bypass",
    })

    // When: production and a relative test fixture invoke the picker.
    const production = await workspacePicker(undefined)({
      properties: ["openDirectory"],
    })
    setEnvironment({
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_PICKER_RESULT: undefined,
      STUDY_BUILDER_TEST_WORKSPACE: "relative/workspace",
    })
    const relative = await workspacePicker(undefined)({
      properties: ["openDirectory"],
    })

    // Then: both paths stay on Electron's native dialog edge.
    expect(production).toEqual({ canceled: true, filePaths: [] })
    expect(relative).toEqual({ canceled: true, filePaths: [] })
    expect(native.showOpenDialog).toHaveBeenCalledTimes(2)
  })

  it("keeps every main-only failure hook disabled in production", async () => {
    // Given: all test injection variables are present in a production process.
    native.trashItem.mockResolvedValue(undefined)
    setEnvironment({
      NODE_ENV: "production",
      STUDY_BUILDER_TEST_PICKER_RESULT: "denied",
      STUDY_BUILDER_TEST_WORKSPACE: "/tmp/production-bypass",
      STUDY_BUILDER_TEST_FAIL_WRITES: "1",
      STUDY_BUILDER_TEST_DISABLE_ENCRYPTION: "1",
      STUDY_BUILDER_TEST_RENAME_FAILURE: "directory-trash",
      STUDY_BUILDER_TEST_TRASH_DIR: "/tmp/production-trash",
    })

    // When: storage, encryption, rename and trash dependencies are created.
    const storage = storageFailureInjection()
    const encryption = providerEncryption()
    const rename = workspaceRenameFailureInjection()
    await workspaceTrashItem()("/tmp/approved-target")

    // Then: production uses only native dependencies and exposes no injected hook.
    expect(storage).toEqual({})
    expect(rename).toEqual({})
    expect(encryption).toBe(native.safeStorage)
    expect(native.trashItem).toHaveBeenCalledWith("/tmp/approved-target")
  })

})
