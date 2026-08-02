import { mkdtemp, readFile, readdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { providerFailure } from "../../electron/ipc/errors.js"
import {
  GEMINI_BASE_URL,
  normalizeProviderBaseUrl,
  OPENAI_BASE_URL,
  ProviderConfigStore,
} from "../../electron/provider/provider-config.js"
import { SecretVault } from "../../electron/provider/secret-vault.js"

const SECRET = "unit-secret-42"

function fakeEncryption(available = true) {
  return {
    isEncryptionAvailable: () => available,
    encryptString: (value: string) => Buffer.from(`sealed:${value}`, "utf8"),
    decryptString: (value: Buffer) => {
      const encrypted = value.toString("utf8")
      if (!encrypted.startsWith("sealed:")) throw new Error("corrupt")
      return encrypted.slice("sealed:".length)
    },
  }
}

async function fixture(available = true) {
  const root = await mkdtemp(join(tmpdir(), "study-builder-provider-"))
  const vault = new SecretVault({ directory: root, encryption: fakeEncryption(available) })
  return { root, vault, store: new ProviderConfigStore({ directory: root, vault }) }
}

describe("normalizeProviderBaseUrl", () => {
  it.each([
    ["https://example.test", "https://example.test/v1"],
    ["https://example.test/", "https://example.test/v1"],
    ["https://example.test/v1/", "https://example.test/v1"],
    ["http://127.0.0.1:8765/api", "http://127.0.0.1:8765/api/v1"],
    ["http://localhost:8765/v1/v1", "http://localhost:8765/v1"],
  ])("normalizes exactly one v1 when endpoint is safe", (input, expected) => {
    // Given a safe provider endpoint
    // When it is normalized
    // Then exactly one v1 suffix remains
    expect(normalizeProviderBaseUrl(input)).toBe(expected)
  })

  it.each([
    "http://example.test",
    "file:///tmp/provider",
    "https://user:pass@example.test",
    "https://example.test?token=value",
    "https://example.test/#fragment",
  ])("rejects unsafe endpoint %s", (input) => {
    // Given an unsafe provider endpoint
    // When it is normalized
    // Then the trust boundary rejects it
    expect(() => normalizeProviderBaseUrl(input)).toThrow()
  })
})

describe("providerFailure", () => {
  it.each([
    ["timeout", true],
    ["rate-limit", true],
    ["server", true],
    ["network", true],
    ["auth", false],
    ["protocol", false],
  ] as const)("maps %s retryability for the public IPC error", (kind, retryable) => {
    // Given a classified provider failure
    // When it crosses the public IPC boundary
    const result = providerFailure(kind)

    // Then retryability matches the safe fixed policy
    expect(result).toEqual({
      ok: false,
      error: {
        code: "PROVIDER_ERROR",
        message: "제공자 요청에 실패했습니다.",
        retryable,
      },
    })
  })
})

describe("ProviderConfigStore", () => {
  it("adds edits defaults clears and deletes redacted profiles", async () => {
    // Given an empty encrypted provider store
    const { store } = await fixture()

    // When a profile is saved and edited
    const saved = await store.save({
      name: "로컬 모델",
      type: "openai-compatible",
      baseUrl: "http://127.0.0.1:8765",
      model: "model-a",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    await store.save({
      id: saved.id,
      name: "로컬 모델 수정",
      type: "openai-compatible",
      baseUrl: "http://127.0.0.1:8765/v1",
      model: "model-b",
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    await store.setDefault(saved.id)

    // Then only masked metadata is listed and lifecycle actions work
    expect(await store.list()).toEqual([
      {
        id: saved.id,
        name: "로컬 모델 수정",
        type: "openai-compatible",
        baseUrl: "http://127.0.0.1:8765/v1",
        model: "model-b",
        reasoningEffort: "default",
        requiresApiKey: true,
        authKind: "api-key",
        hasKey: true,
        maskedKey: "••••••••",
        isDefault: true,
      },
    ])
    expect(await store.getKey(saved.id)).toBe(SECRET)
    await store.clearKey(saved.id)
    expect((await store.list())[0]?.hasKey).toBe(false)
    await store.remove(saved.id)
    expect(await store.list()).toEqual([])
  })

  it("keeps encrypted blobs separate from versioned redacted metadata", async () => {
    // Given a profile with a persistent key
    const { root, store } = await fixture()

    // When it is saved
    const saved = await store.save({
      name: "보안 프로필",
      type: "openai-compatible",
      baseUrl: "https://example.test",
      model: "model",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })

    // Then JSON is versioned and contains neither raw nor encrypted key bytes
    const metadata = await readFile(join(root, "provider-profiles.json"), "utf8")
    expect(JSON.parse(metadata).schemaVersion).toBe(3)
    expect(metadata).not.toContain(SECRET)
    expect(metadata).not.toContain("sealed:")
    expect(await readFile(join(root, `provider-${saved.id}.key`), "utf8")).not.toBe(SECRET)
  })


  it("uses fixed official endpoints and never stores a Codex credential", async () => {
    const { root, store } = await fixture()

    const openai = await store.save({
      name: "OpenAI",
      type: "openai",
      model: "gpt-test",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    const gemini = await store.save({
      name: "Gemini",
      type: "gemini",
      model: "gemini-test",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    const codex = await store.save({
      name: "Codex",
      type: "codex",
      model: "",
      persistKey: false,
      sessionOnlyConfirmed: false,
    })

    expect(openai.baseUrl).toBe(OPENAI_BASE_URL)
    expect(gemini.baseUrl).toBe(GEMINI_BASE_URL)
    expect(codex).toMatchObject({
      baseUrl: "",
      requiresApiKey: false,
      authKind: "codex-cli",
      hasKey: false,
      maskedKey: null,
    })
    expect((await readdir(root)).filter((name) => name === `provider-${codex.id}.key`)).toEqual([])
    await expect(store.getKey(codex.id)).rejects.toMatchObject({ code: "INVALID_INPUT" })
  })

  it("migrates schema version 1 OpenAI-compatible metadata without exposing keys", async () => {
    const { root, vault } = await fixture()
    await import("node:fs/promises").then(({ writeFile }) => writeFile(
      join(root, "provider-profiles.json"),
      `${JSON.stringify({
        schemaVersion: 1,
        defaultProviderId: "legacy_1",
        profiles: [{
          id: "legacy_1",
          name: "Legacy",
          type: "openai-compatible",
          baseUrl: "http://localhost:11434",
          model: "legacy-model",
        }],
      }, null, 2)}\n`,
    ))
    const store = new ProviderConfigStore({ directory: root, vault })

    expect(await store.list()).toEqual([
      expect.objectContaining({
        id: "legacy_1",
        type: "openai-compatible",
        baseUrl: "http://localhost:11434/v1",
        isDefault: true,
      }),
    ])
  })

  it("promotes the first remaining profile when deleting the default", async () => {
    // Given two profiles where the first profile is the default
    const { root, store } = await fixture()
    const first = await store.save({
      name: "첫 번째",
      type: "openai-compatible",
      baseUrl: "https://first.example.test",
      model: "first-model",
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    const second = await store.save({
      name: "두 번째",
      type: "openai-compatible",
      baseUrl: "https://second.example.test",
      model: "second-model",
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    await store.setDefault(first.id)

    // When the current default is deleted
    await store.remove(first.id)

    // Then the first remaining profile stays default after restart
    const restarted = new ProviderConfigStore({
      directory: root,
      vault: new SecretVault({ directory: root, encryption: fakeEncryption() }),
    })
    expect(await restarted.list()).toEqual([
      expect.objectContaining({ id: second.id, isDefault: true }),
    ])
  })

  it("requires confirmation and never writes a key when encryption is unavailable", async () => {
    // Given safeStorage is unavailable
    const { root, store } = await fixture(false)

    // When persistent or unconfirmed session storage is requested
    // Then both are rejected
    const input = {
      name: "세션 모델",
      type: "openai-compatible" as const,
      baseUrl: "http://localhost:8765",
      model: "model",
      apiKey: SECRET,
    }
    await expect(
      store.save({ ...input, persistKey: true, sessionOnlyConfirmed: false }),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" })
    await expect(
      store.save({ ...input, persistKey: false, sessionOnlyConfirmed: false }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" })

    // When explicit session-only confirmation is supplied
    const saved = await store.save({
      ...input,
      persistKey: false,
      sessionOnlyConfirmed: true,
    })

    // Then the key exists only in memory
    expect(await store.getKey(saved.id)).toBe(SECRET)
    expect((await readdir(root)).filter((name) => name.endsWith(".key"))).toEqual([])
    expect(await readFile(join(root, "provider-profiles.json"), "utf8")).not.toContain(SECRET)
  })

  it("fails safely when an encrypted key blob is missing or corrupt", async () => {
    // Given profiles referencing unusable encrypted blobs
    const missing = await fixture()
    const saved = await missing.store.save({
      name: "누락",
      type: "openai-compatible",
      baseUrl: "https://example.test",
      model: "model",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    await missing.vault.clear(saved.id)

    // When the key is requested
    // Then no secret-like detail escapes
    await expect(missing.store.getKey(saved.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    })

    const corrupt = await fixture()
    const corruptSaved = await corrupt.store.save({
      name: "손상",
      type: "openai-compatible",
      baseUrl: "https://example.test",
      model: "model",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(join(corrupt.root, `provider-${corruptSaved.id}.key`), "corrupt"),
    )
    await expect(corrupt.store.getKey(corruptSaved.id)).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
    })
  })
})
