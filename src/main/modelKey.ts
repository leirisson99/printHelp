import { readFileSync, renameSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { SetKeyResult } from '../shared/home'

/** The part of Electron's safeStorage that is used. */
export interface Cipher {
  isEncryptionAvailable: () => boolean
  encryptString: (text: string) => Buffer
  decryptString: (data: Buffer) => string
  /** Linux only. */
  getSelectedStorageBackend?: () => string
}

export interface ModelKey {
  has: () => boolean
  /** The saved key, or null. Never send it to the renderer or to the log. */
  read: () => string | null
  save: (key: string) => SetKeyResult
  remove: () => boolean
}

const FILE = 'openrouter-key.bin'
const KEY = /^sk-or-[A-Za-z0-9_-]{16,200}$/

/** The OpenRouter key of this computer, kept encrypted by the system's keyring. */
export function createModelKey(userData: string, cipher: Cipher | null): ModelKey {
  const path = join(userData, FILE)

  const usable = (): boolean => {
    // Without a keyring, Linux "encrypts" with a fixed password: that is as good as plain text
    if (!cipher?.isEncryptionAvailable()) return false
    return process.platform !== 'linux' || cipher.getSelectedStorageBackend?.() !== 'basic_text'
  }

  const read = (): string | null => {
    try {
      const data = readFileSync(path)
      return usable() ? cipher!.decryptString(data) : null
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.error('[key] Could not read the saved key')
      }
      return null
    }
  }

  return {
    read,
    has: () => read() !== null,

    save(value) {
      const key = value.trim()
      if (!KEY.test(key)) {
        return { status: 'error', message: 'Chave inválida. Ela começa com “sk-or-”.' }
      }
      try {
        if (!usable()) {
          return {
            status: 'error',
            message: 'Este computador não tem um cofre de senhas disponível. A chave não foi salva.'
          }
        }
        // Written aside and renamed, so a failure never leaves half a file
        writeFileSync(`${path}.tmp`, cipher!.encryptString(key), { mode: 0o600 })
        renameSync(`${path}.tmp`, path)
        return { status: 'ok' }
      } catch {
        // The error could quote the key
        console.error('[key] Could not save the key')
        return { status: 'error', message: 'Não foi possível salvar a chave.' }
      }
    },

    remove() {
      try {
        rmSync(path, { force: true })
        return true
      } catch {
        console.error('[key] Could not delete the key')
        return false
      }
    }
  }
}
