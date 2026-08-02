import { randomUUID } from "node:crypto"
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { IpcContractError } from "../ipc/errors.js"
import type { SecretVault } from "./secret-vault.js"

const SCHEMA_VERSION = 3 as const
const MASKED_KEY = "••••••••" as const
export const OPENAI_BASE_URL = "https://api.openai.com/v1" as const
export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta" as const

export type ProviderType = "openai" | "gemini" | "openai-compatible" | "codex"
export type ProviderAuthKind = "api-key" | "codex-cli"
export type ReasoningEffort = "default" | "low" | "medium" | "high"

export type ProviderProfile = {
  readonly id: string
  readonly name: string
  readonly type: ProviderType
  readonly baseUrl: string
  readonly model: string
  readonly reasoningEffort: ReasoningEffort
}

type ProviderData = {
  readonly schemaVersion: typeof SCHEMA_VERSION
  readonly defaultProviderId: string | null
  readonly profiles: readonly ProviderProfile[]
}

export type ProviderMetadata = ProviderProfile & {
  readonly requiresApiKey: boolean
  readonly authKind: ProviderAuthKind
  readonly hasKey: boolean
  readonly maskedKey: typeof MASKED_KEY | null
  readonly isDefault: boolean
}

export type ProviderSaveInput = {
  readonly id?: string
  readonly name: string
  readonly type: ProviderType
  readonly baseUrl?: string
  readonly model: string
  readonly reasoningEffort?: ReasoningEffort
  readonly apiKey?: string
  readonly persistKey: boolean
  readonly sessionOnlyConfirmed: boolean
}

type ProviderConfigOptions = {
  readonly directory: string
  readonly vault: SecretVault
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT"
}

function isProviderType(value: unknown): value is ProviderType {
  return value === "openai"
    || value === "gemini"
    || value === "openai-compatible"
    || value === "codex"
}

export function providerRequiresApiKey(type: ProviderType): boolean {
  return type !== "codex"
}

export function providerAuthKind(type: ProviderType): ProviderAuthKind {
  return type === "codex" ? "codex-cli" : "api-key"
}

export function normalizeProviderBaseUrl(value: string): string {
  let url: URL
  try {
    url = new URL(value)
  } catch (error) {
    if (error instanceof TypeError) throw new IpcContractError("INVALID_INPUT")
    throw error
  }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  if (
    url.username !== ""
    || url.password !== ""
    || url.search !== ""
    || url.hash !== ""
    || (url.protocol !== "https:" && !(url.protocol === "http:" && loopback))
  ) {
    throw new IpcContractError("INVALID_INPUT")
  }
  const withoutV1 = url.pathname.replace(/(?:\/v1)+\/?$/u, "").replace(/\/+$/u, "")
  url.pathname = `${withoutV1}/v1`
  return url.toString().replace(/\/$/u, "")
}

export function resolvedProviderBaseUrl(
  type: ProviderType,
  value: string | undefined,
): string {
  if (type === "openai") return OPENAI_BASE_URL
  if (type === "gemini") return GEMINI_BASE_URL
  if (type === "codex") return ""
  if (value === undefined) throw new IpcContractError("INVALID_INPUT")
  return normalizeProviderBaseUrl(value)
}

function parseProfile(candidate: unknown, legacyType = false, legacyEffort = false): ProviderProfile {
  if (
    !isRecord(candidate)
    || Object.keys(candidate).some((key) =>
      !["id", "name", "type", "baseUrl", "model", "reasoningEffort"].includes(key))
    || typeof candidate["id"] !== "string"
    || typeof candidate["name"] !== "string"
    || typeof candidate["baseUrl"] !== "string"
    || typeof candidate["model"] !== "string"
  ) {
    throw new IpcContractError("IO_ERROR", "invalid-provider-profile")
  }
  const type = legacyType ? "openai-compatible" : candidate["type"]
  if (!isProviderType(type)) {
    throw new IpcContractError("IO_ERROR", "invalid-provider-profile")
  }
  const reasoningEffort = legacyEffort ? "default" : candidate["reasoningEffort"]
  if (!["default", "low", "medium", "high"].includes(String(reasoningEffort))) {
    throw new IpcContractError("IO_ERROR", "invalid-provider-profile")
  }
  return {
    id: candidate["id"],
    name: candidate["name"],
    type,
    baseUrl: resolvedProviderBaseUrl(type, candidate["baseUrl"]),
    model: candidate["model"],
    reasoningEffort: reasoningEffort as ReasoningEffort,
  }
}

function parseData(value: unknown): ProviderData {
  if (
    !isRecord(value)
    || !(value["defaultProviderId"] === null || typeof value["defaultProviderId"] === "string")
    || !Array.isArray(value["profiles"])
  ) {
    throw new IpcContractError("IO_ERROR", "invalid-provider-metadata")
  }
  const legacyType = value["schemaVersion"] === 1
  const legacyEffort = value["schemaVersion"] === 1 || value["schemaVersion"] === 2
  if (!legacyEffort && value["schemaVersion"] !== SCHEMA_VERSION) {
    throw new IpcContractError("IO_ERROR", "invalid-provider-metadata")
  }
  const profiles = value["profiles"].map((candidate) => parseProfile(candidate, legacyType, legacyEffort))
  const defaultProviderId = value["defaultProviderId"]
  if (
    defaultProviderId !== null
    && !profiles.some((profile) => profile.id === defaultProviderId)
  ) {
    throw new IpcContractError("IO_ERROR", "invalid-default-provider")
  }
  return { schemaVersion: SCHEMA_VERSION, defaultProviderId, profiles }
}

export class ProviderConfigStore {
  private queue: Promise<void> = Promise.resolve()
  readonly metadataPath: string

  constructor(private readonly options: ProviderConfigOptions) {
    this.metadataPath = join(options.directory, "provider-profiles.json")
  }

  list(): Promise<readonly ProviderMetadata[]> {
    return this.serialized(async () => {
      const data = await this.load()
      return await Promise.all(data.profiles.map(async (profile) =>
        await this.metadata(profile, data.defaultProviderId)))
    })
  }

  save(input: ProviderSaveInput): Promise<ProviderMetadata> {
    return this.serialized(async () => {
      const data = await this.load()
      const id = input.id ?? randomUUID()
      const index = data.profiles.findIndex((profile) => profile.id === id)
      if (input.id !== undefined && index < 0) throw new IpcContractError("NOT_FOUND")
      const profile: ProviderProfile = {
        id,
        name: input.name,
        type: input.type,
        baseUrl: resolvedProviderBaseUrl(input.type, input.baseUrl),
        model: input.model,
        reasoningEffort: input.reasoningEffort ?? "default",
      }
      if (providerRequiresApiKey(profile.type)) {
        if (input.apiKey !== undefined) {
          await this.options.vault.put(
            id,
            input.apiKey,
            input.persistKey,
            input.sessionOnlyConfirmed,
          )
        }
      } else {
        await this.options.vault.clear(id)
      }
      const profiles = [...data.profiles]
      if (index < 0) profiles.push(profile)
      else profiles[index] = profile
      const defaultProviderId = data.defaultProviderId ?? id
      const updated: ProviderData = { ...data, profiles, defaultProviderId }
      await this.write(updated)
      return await this.metadata(profile, defaultProviderId)
    })
  }

  setDefault(providerId: string): Promise<ProviderMetadata> {
    return this.serialized(async () => {
      const data = await this.load()
      const profile = data.profiles.find((candidate) => candidate.id === providerId)
      if (profile === undefined) throw new IpcContractError("NOT_FOUND")
      await this.write({ ...data, defaultProviderId: providerId })
      return await this.metadata(profile, providerId)
    })
  }

  remove(providerId: string): Promise<void> {
    return this.serialized(async () => {
      const data = await this.load()
      if (!data.profiles.some((profile) => profile.id === providerId)) {
        throw new IpcContractError("NOT_FOUND")
      }
      await this.options.vault.clear(providerId)
      const profiles = data.profiles.filter((profile) => profile.id !== providerId)
      await this.write({
        ...data,
        defaultProviderId: data.defaultProviderId === providerId
          ? profiles[0]?.id ?? null
          : data.defaultProviderId,
        profiles,
      })
    })
  }

  replaceKey(
    providerId: string,
    key: string,
    persist: boolean,
    sessionOnlyConfirmed: boolean,
  ): Promise<ProviderMetadata> {
    return this.serialized(async () => {
      const data = await this.load()
      const profile = data.profiles.find((candidate) => candidate.id === providerId)
      if (profile === undefined) throw new IpcContractError("NOT_FOUND")
      if (!providerRequiresApiKey(profile.type)) throw new IpcContractError("INVALID_INPUT")
      await this.options.vault.put(providerId, key, persist, sessionOnlyConfirmed)
      return await this.metadata(profile, data.defaultProviderId)
    })
  }

  clearKey(providerId: string): Promise<ProviderMetadata> {
    return this.serialized(async () => {
      const data = await this.load()
      const profile = data.profiles.find((candidate) => candidate.id === providerId)
      if (profile === undefined) throw new IpcContractError("NOT_FOUND")
      await this.options.vault.clear(providerId)
      return await this.metadata(profile, data.defaultProviderId)
    })
  }

  async get(providerId: string): Promise<ProviderProfile> {
    const data = await this.load()
    const profile = data.profiles.find((candidate) => candidate.id === providerId)
    if (profile === undefined) throw new IpcContractError("NOT_FOUND")
    return profile
  }

  async getDefault(): Promise<ProviderProfile> {
    const data = await this.load()
    if (data.defaultProviderId === null) throw new IpcContractError("UNAVAILABLE")
    const profile = data.profiles.find((candidate) => candidate.id === data.defaultProviderId)
    if (profile === undefined) throw new IpcContractError("UNAVAILABLE")
    return profile
  }

  async getKey(providerId: string): Promise<string> {
    const profile = await this.get(providerId)
    if (!providerRequiresApiKey(profile.type)) throw new IpcContractError("INVALID_INPUT")
    return await this.options.vault.get(providerId)
  }

  private async metadata(
    profile: ProviderProfile,
    defaultProviderId: string | null,
  ): Promise<ProviderMetadata> {
    const requiresApiKey = providerRequiresApiKey(profile.type)
    const hasKey = requiresApiKey && await this.options.vault.has(profile.id)
    return {
      ...profile,
      requiresApiKey,
      authKind: providerAuthKind(profile.type),
      hasKey,
      maskedKey: hasKey ? MASKED_KEY : null,
      isDefault: profile.id === defaultProviderId,
    }
  }

  private async load(): Promise<ProviderData> {
    try {
      return parseData(JSON.parse(await readFile(this.metadataPath, "utf8")))
    } catch (error) {
      if (isMissing(error)) {
        return { schemaVersion: SCHEMA_VERSION, defaultProviderId: null, profiles: [] }
      }
      if (error instanceof IpcContractError) throw error
      if (error instanceof SyntaxError) {
        throw new IpcContractError("IO_ERROR", "corrupt-provider-metadata")
      }
      throw new IpcContractError("IO_ERROR", "read-provider-metadata", { cause: error })
    }
  }

  private async write(data: ProviderData): Promise<void> {
    await mkdir(this.options.directory, { recursive: true, mode: 0o700 })
    const temporaryPath = `${this.metadataPath}.${randomUUID()}.tmp`
    try {
      await writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 })
      await rename(temporaryPath, this.metadataPath)
    } catch (error) {
      await rm(temporaryPath, { force: true })
      throw new IpcContractError("IO_ERROR", "write-provider-metadata", { cause: error })
    }
  }

  private serialized<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.queue.then(operation)
    this.queue = result.then(() => undefined, () => undefined)
    return result
  }
}
