import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { IpcContractError } from "../ipc/errors.js"

export type Encryption = {
  readonly isEncryptionAvailable: () => boolean
  readonly encryptString: (value: string) => Buffer
  readonly decryptString: (value: Buffer) => string
}

type SecretVaultOptions = {
  readonly directory: string
  readonly encryption: Encryption
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT"
}

export class SecretVault {
  private readonly sessionKeys = new Map<string, string>()

  constructor(private readonly options: SecretVaultOptions) {}

  isEncryptionAvailable(): boolean {
    return this.options.encryption.isEncryptionAvailable()
  }

  async put(
    providerId: string,
    key: string,
    persist: boolean,
    sessionOnlyConfirmed: boolean,
  ): Promise<void> {
    if (!persist) {
      if (!sessionOnlyConfirmed) {
        throw new IpcContractError("INVALID_INPUT")
      }
      this.sessionKeys.set(providerId, key)
      await this.removeFile(providerId)
      return
    }
    if (!this.isEncryptionAvailable()) {
      throw new IpcContractError("UNAVAILABLE")
    }
    let encrypted: Buffer
    try {
      encrypted = this.options.encryption.encryptString(key)
    } catch (error) {
      throw new IpcContractError("UNAVAILABLE", "encrypt", { cause: error })
    }
    try {
      await mkdir(this.options.directory, { recursive: true, mode: 0o700 })
      await writeFile(this.path(providerId), encrypted, { mode: 0o600 })
      this.sessionKeys.delete(providerId)
    } catch (error) {
      throw new IpcContractError("IO_ERROR", "write-key", { cause: error })
    }
  }

  async get(providerId: string): Promise<string> {
    const sessionKey = this.sessionKeys.get(providerId)
    if (sessionKey !== undefined) return sessionKey
    let encrypted: Buffer
    try {
      encrypted = await readFile(this.path(providerId))
    } catch (error) {
      if (isMissing(error)) throw new IpcContractError("NOT_FOUND")
      throw new IpcContractError("IO_ERROR", "read-key", { cause: error })
    }
    if (!this.isEncryptionAvailable()) {
      throw new IpcContractError("UNAVAILABLE")
    }
    try {
      const decrypted = this.options.encryption.decryptString(encrypted)
      if (decrypted.length === 0) throw new IpcContractError("PROVIDER_ERROR")
      return decrypted
    } catch (error) {
      if (error instanceof IpcContractError) throw error
      throw new IpcContractError("PROVIDER_ERROR", "decrypt-key", { cause: error })
    }
  }

  async has(providerId: string): Promise<boolean> {
    if (this.sessionKeys.has(providerId)) return true
    try {
      await readFile(this.path(providerId))
      return true
    } catch (error) {
      if (isMissing(error)) return false
      throw new IpcContractError("IO_ERROR", "read-key", { cause: error })
    }
  }

  async clear(providerId: string): Promise<void> {
    this.sessionKeys.delete(providerId)
    await this.removeFile(providerId)
  }

  clearSession(): void {
    this.sessionKeys.clear()
  }

  private path(providerId: string): string {
    return join(this.options.directory, `provider-${providerId}.key`)
  }

  private async removeFile(providerId: string): Promise<void> {
    try {
      await rm(this.path(providerId), { force: true })
    } catch (error) {
      throw new IpcContractError("IO_ERROR", "remove-key", { cause: error })
    }
  }
}
