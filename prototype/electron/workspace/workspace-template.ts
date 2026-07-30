import { createHash } from "node:crypto"
import {
  chmod,
  mkdir,
  open,
  readFile,
  readdir,
  rm,
} from "node:fs/promises"
import { dirname, isAbsolute, join, resolve, sep } from "node:path"
import { inflateRawSync } from "node:zlib"
import { IpcContractError, type IpcResult } from "../ipc/errors.js"

const EOCD_SIGNATURE = 0x06054b50
const CENTRAL_SIGNATURE = 0x02014b50
const LOCAL_SIGNATURE = 0x04034b50
const MAX_ENTRIES = 500
const MAX_FILE_BYTES = 8 * 1024 * 1024
const MAX_TOTAL_BYTES = 48 * 1024 * 1024
const TEMPLATE_ID = "spring-boot-rest" as const
const MARKER_FILE = ".study-builder-template.json"
const TEST_COMMAND = "./gradlew test --tests '*PostControllerTest'"

export type WorkspaceTemplateMarker = {
  readonly id: typeof TEMPLATE_ID
  readonly version: number
  readonly displayName: string
  readonly requiredJavaMajor: number
  readonly entryFile: string
  readonly guideFile: string
  readonly testCommand: typeof TEST_COMMAND
}

export type TemplateInitializationResult = {
  readonly templateId: typeof TEMPLATE_ID
  readonly templateVersion: number
  readonly displayName: string
  readonly entryFile: string
  readonly guideFile: string
  readonly testCommand: typeof TEST_COMMAND
  readonly createdFiles: number
  readonly totalBytes: number
  readonly archiveSha256: string
}

type ZipEntry = {
  readonly name: string
  readonly method: number
  readonly flags: number
  readonly checksum: number
  readonly compressedSize: number
  readonly size: number
  readonly localOffset: number
  readonly externalAttributes: number
}

type WorkspaceTemplateOptions = {
  readonly workspaceRoot: () => string | null
  readonly archivePath: string
}

const crcTable = new Uint32Array(256)
for (let index = 0; index < crcTable.length; index += 1) {
  let value = index
  for (let bit = 0; bit < 8; bit += 1) {
    value = (value & 1) === 1
      ? 0xedb88320 ^ (value >>> 1)
      : value >>> 1
  }
  crcTable[index] = value >>> 0
}

function crc32(buffer: Buffer): number {
  let value = 0xffffffff
  for (const byte of buffer) {
    const tableValue = crcTable[(value ^ byte) & 0xff]
    if (tableValue === undefined) throw new IpcContractError("IO_ERROR")
    value = tableValue ^ (value >>> 8)
  }
  return (value ^ 0xffffffff) >>> 0
}

function locateEndRecord(buffer: Buffer): number {
  const minimum = Math.max(0, buffer.length - 65_557)
  for (let offset = buffer.length - 22; offset >= minimum; offset -= 1) {
    if (buffer.readUInt32LE(offset) === EOCD_SIGNATURE) return offset
  }
  throw new IpcContractError("IO_ERROR", "invalid-template-archive")
}

function safeRelativePath(rawName: string): string {
  if (
    rawName.length === 0
    || rawName.length > 1_024
    || rawName.includes("\0")
    || rawName.includes("\\")
    || rawName.startsWith("/")
    || isAbsolute(rawName)
  ) {
    throw new IpcContractError("PERMISSION_DENIED", "unsafe-template-entry")
  }
  const parts = rawName.split("/")
  if (parts.some((part) => part === "" || part === "." || part === "..")) {
    throw new IpcContractError("PERMISSION_DENIED", "unsafe-template-entry")
  }
  return parts.join("/")
}

function parseEntries(buffer: Buffer): readonly ZipEntry[] {
  const endOffset = locateEndRecord(buffer)
  const disk = buffer.readUInt16LE(endOffset + 4)
  const centralDisk = buffer.readUInt16LE(endOffset + 6)
  const entriesOnDisk = buffer.readUInt16LE(endOffset + 8)
  const entryCount = buffer.readUInt16LE(endOffset + 10)
  const centralSize = buffer.readUInt32LE(endOffset + 12)
  const centralOffset = buffer.readUInt32LE(endOffset + 16)
  if (
    disk !== 0
    || centralDisk !== 0
    || entriesOnDisk !== entryCount
    || entryCount === 0
    || entryCount > MAX_ENTRIES
    || centralOffset + centralSize > endOffset
  ) {
    throw new IpcContractError("IO_ERROR", "invalid-template-archive")
  }

  const decoder = new TextDecoder("utf-8", { fatal: true })
  const entries: ZipEntry[] = []
  const names = new Set<string>()
  let offset = centralOffset
  let totalBytes = 0
  for (let index = 0; index < entryCount; index += 1) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== CENTRAL_SIGNATURE) {
      throw new IpcContractError("IO_ERROR", "invalid-template-central-directory")
    }
    const flags = buffer.readUInt16LE(offset + 8)
    const method = buffer.readUInt16LE(offset + 10)
    const checksum = buffer.readUInt32LE(offset + 16)
    const compressedSize = buffer.readUInt32LE(offset + 20)
    const size = buffer.readUInt32LE(offset + 24)
    const nameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const externalAttributes = buffer.readUInt32LE(offset + 38)
    const localOffset = buffer.readUInt32LE(offset + 42)
    const recordEnd = offset + 46 + nameLength + extraLength + commentLength
    if (
      recordEnd > buffer.length
      || (flags & ~0x0800) !== 0
      || (method !== 0 && method !== 8)
      || compressedSize === 0xffffffff
      || size === 0xffffffff
      || size > MAX_FILE_BYTES
    ) {
      throw new IpcContractError("IO_ERROR", "unsupported-template-entry")
    }
    let name: string
    try {
      name = safeRelativePath(
        decoder.decode(buffer.subarray(offset + 46, offset + 46 + nameLength)),
      )
    } catch (error) {
      if (error instanceof IpcContractError) throw error
      throw new IpcContractError("IO_ERROR", "invalid-template-entry-name")
    }
    const unixMode = (externalAttributes >>> 16) & 0xffff
    if ((unixMode & 0o170000) === 0o120000 || name.endsWith("/")) {
      throw new IpcContractError("PERMISSION_DENIED", "template-symlink-blocked")
    }
    if (names.has(name)) throw new IpcContractError("CONFLICT", "duplicate-template-entry")
    names.add(name)
    totalBytes += size
    if (totalBytes > MAX_TOTAL_BYTES) {
      throw new IpcContractError("IO_ERROR", "template-too-large")
    }
    entries.push({
      name,
      method,
      flags,
      checksum,
      compressedSize,
      size,
      localOffset,
      externalAttributes,
    })
    offset = recordEnd
  }
  if (offset !== centralOffset + centralSize) {
    throw new IpcContractError("IO_ERROR", "invalid-template-central-directory")
  }
  return entries
}

function entryContent(buffer: Buffer, entry: ZipEntry): Buffer {
  const offset = entry.localOffset
  if (offset + 30 > buffer.length || buffer.readUInt32LE(offset) !== LOCAL_SIGNATURE) {
    throw new IpcContractError("IO_ERROR", "invalid-template-local-entry")
  }
  const flags = buffer.readUInt16LE(offset + 6)
  const method = buffer.readUInt16LE(offset + 8)
  const nameLength = buffer.readUInt16LE(offset + 26)
  const extraLength = buffer.readUInt16LE(offset + 28)
  const localName = safeRelativePath(
    buffer.subarray(offset + 30, offset + 30 + nameLength).toString("utf8"),
  )
  if (flags !== entry.flags || method !== entry.method || localName !== entry.name) {
    throw new IpcContractError("IO_ERROR", "invalid-template-local-entry")
  }
  const start = offset + 30 + nameLength + extraLength
  const end = start + entry.compressedSize
  if (end > buffer.length) {
    throw new IpcContractError("IO_ERROR", "invalid-template-local-entry")
  }
  const compressed = buffer.subarray(start, end)
  let content: Buffer
  try {
    content = entry.method === 0
      ? Buffer.from(compressed)
      : inflateRawSync(compressed, { maxOutputLength: MAX_FILE_BYTES })
  } catch (error) {
    throw new IpcContractError("IO_ERROR", "invalid-template-compression", {
      cause: error,
    })
  }
  if (content.length !== entry.size || crc32(content) !== entry.checksum) {
    throw new IpcContractError("IO_ERROR", "template-checksum-mismatch")
  }
  return content
}

function parseMarker(value: unknown): WorkspaceTemplateMarker {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new IpcContractError("IO_ERROR", "invalid-template-marker")
  }
  const marker = value as Readonly<Record<string, unknown>>
  const entryFile = typeof marker["entryFile"] === "string"
    ? safeRelativePath(marker["entryFile"])
    : null
  const guideFile = typeof marker["guideFile"] === "string"
    ? safeRelativePath(marker["guideFile"])
    : null
  if (
    marker["id"] !== TEMPLATE_ID
    || typeof marker["version"] !== "number"
    || !Number.isSafeInteger(marker["version"])
    || marker["version"] < 1
    || typeof marker["displayName"] !== "string"
    || marker["displayName"].length < 1
    || marker["displayName"].length > 120
    || marker["requiredJavaMajor"] !== 21
    || entryFile === null
    || guideFile === null
    || marker["testCommand"] !== TEST_COMMAND
  ) {
    throw new IpcContractError("IO_ERROR", "invalid-template-marker")
  }
  return {
    id: TEMPLATE_ID,
    version: marker["version"],
    displayName: marker["displayName"],
    requiredJavaMajor: 21,
    entryFile,
    guideFile,
    testCommand: TEST_COMMAND,
  }
}

export async function readWorkspaceTemplateMarker(
  workspaceRoot: string,
): Promise<WorkspaceTemplateMarker | null> {
  try {
    return parseMarker(JSON.parse(await readFile(join(workspaceRoot, MARKER_FILE), "utf8")))
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null
    if (error instanceof SyntaxError || error instanceof IpcContractError) return null
    throw error
  }
}

function destinationFor(root: string, name: string): string {
  const destination = resolve(root, ...name.split("/"))
  const prefix = root.endsWith(sep) ? root : `${root}${sep}`
  if (!destination.startsWith(prefix)) {
    throw new IpcContractError("PERMISSION_DENIED", "template-path-escape")
  }
  return destination
}

export class WorkspaceTemplateService {
  constructor(private readonly options: WorkspaceTemplateOptions) {}

  async initialize(input: {
    readonly templateId: typeof TEMPLATE_ID
    readonly confirmed: true
  }): Promise<IpcResult<TemplateInitializationResult>> {
    if (input.templateId !== TEMPLATE_ID || input.confirmed !== true) {
      throw new IpcContractError("INVALID_INPUT")
    }
    const root = this.options.workspaceRoot()
    if (root === null) throw new IpcContractError("PERMISSION_DENIED")
    const currentEntries = (await readdir(root)).filter((name) => name !== ".DS_Store")
    if (currentEntries.length !== 0) throw new IpcContractError("CONFLICT", "workspace-not-empty")

    let archive: Buffer
    try {
      archive = await readFile(this.options.archivePath)
    } catch (error) {
      throw new IpcContractError("IO_ERROR", "template-archive-unavailable", { cause: error })
    }
    const entries = parseEntries(archive)
    const createdTopLevels = new Set<string>()
    let createdFiles = 0
    let totalBytes = 0
    try {
      for (const entry of entries) {
        const destination = destinationFor(root, entry.name)
        const topLevel = entry.name.split("/")[0]
        if (topLevel !== undefined) createdTopLevels.add(topLevel)
        await mkdir(dirname(destination), { recursive: true, mode: 0o755 })
        const content = entryContent(archive, entry)
        const unixMode = (entry.externalAttributes >>> 16) & 0xffff
        const mode = entry.name === "gradlew" || (unixMode & 0o111) !== 0
          ? 0o755
          : 0o644
        const handle = await open(destination, "wx", mode)
        try {
          await handle.writeFile(content)
          await handle.sync()
        } finally {
          await handle.close()
        }
        createdFiles += 1
        totalBytes += content.length
      }
      await chmod(join(root, "gradlew"), 0o755)
      const marker = parseMarker(
        JSON.parse(await readFile(join(root, MARKER_FILE), "utf8")),
      )
      return {
        ok: true,
        value: {
          templateId: TEMPLATE_ID,
          templateVersion: marker.version,
          displayName: marker.displayName,
          entryFile: marker.entryFile,
          guideFile: marker.guideFile,
          testCommand: marker.testCommand,
          createdFiles,
          totalBytes,
          archiveSha256: createHash("sha256").update(archive).digest("hex"),
        },
      }
    } catch (error) {
      await Promise.all([...createdTopLevels].map(async (name) => {
        await rm(destinationFor(root, name), { recursive: true, force: true })
      }))
      if (error instanceof IpcContractError) throw error
      throw new IpcContractError("IO_ERROR", "initialize-template", { cause: error })
    }
  }
}
