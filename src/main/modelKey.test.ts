import { mkdtempSync, readFileSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createModelKey, type Cipher } from './modelKey'

const KEY = 'sk-or-v1-0123456789abcdef0123456789'
const cipher: Cipher = {
  isEncryptionAvailable: () => true,
  getSelectedStorageBackend: () => 'gnome_libsecret',
  encryptString: (text) => Buffer.from(text).reverse(),
  decryptString: (data) => Buffer.from(data).reverse().toString()
}

describe('createModelKey', () => {
  let dir: string

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'printhelp-'))
  })

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  it('saves the key encrypted, reads it back and deletes it', () => {
    const modelKey = createModelKey(dir, cipher)
    expect(modelKey.has()).toBe(false)

    expect(modelKey.save(` ${KEY} `)).toEqual({ status: 'ok' })
    expect(readFileSync(join(dir, 'openrouter-key.bin'), 'utf8')).not.toContain(KEY)
    expect(createModelKey(dir, cipher).read()).toBe(KEY)

    expect(modelKey.remove()).toBe(true)
    expect(modelKey.read()).toBeNull()
  })

  it('refuses what is not an OpenRouter key', () => {
    for (const value of ['', 'sk-123', 'sk-or-curta', `${KEY}\nx`]) {
      expect(createModelKey(dir, cipher).save(value).status).toBe('error')
    }
  })

  it.each([
    ['no cipher', null],
    ['no encryption', { ...cipher, isEncryptionAvailable: () => false }],
    ['no keyring', { ...cipher, getSelectedStorageBackend: () => 'basic_text' }]
  ])('saves nothing with %s', (_, other) => {
    vi.stubGlobal('process', { ...process, platform: 'linux' })
    const modelKey = createModelKey(dir, other)

    expect(modelKey.save(KEY).status).toBe('error')
    expect(modelKey.has()).toBe(false)
    vi.unstubAllGlobals()
  })
})
