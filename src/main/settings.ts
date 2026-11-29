import { readFileSync, renameSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { SetApiResult } from '../shared/home'
import { parseApiAddress, type ApiSettings } from './apiAddress'
import { createModelKey, type Cipher, type ModelKey } from './modelKey'

export interface Settings {
  supportEnabled: () => boolean
  /** False when it could not be saved; the previous value is then kept. */
  setSupportEnabled: (enabled: boolean) => boolean
  api: () => ApiSettings
  /** The address of the own API, or null to use the company service. */
  apiAddress: () => string | null
  setApi: (url: string, port: string) => SetApiResult
  /** The user's OpenRouter key, used when there is no own API. */
  modelKey: ModelKey
  /** Called after the support handoff changes. Returns how to stop listening. */
  onChange: (listener: (supportEnabled: boolean) => void) => () => void
}

interface Stored {
  supportEnabled: boolean
  api: ApiSettings
}

/** Anything missing or invalid falls back to its default: handoff off and no own API. */
function read(path: string): Stored {
  const stored: Stored = { supportEnabled: false, api: { url: '', port: '' } }
  try {
    const { supportEnabled, api } = JSON.parse(readFileSync(path, 'utf8')) ?? {}
    if (typeof supportEnabled === 'boolean') stored.supportEnabled = supportEnabled
    else if (supportEnabled !== undefined || api === undefined) {
      console.error('[settings] settings.json has no valid value; using the default')
    }
    if (api !== undefined) {
      const valid =
        typeof api?.url === 'string' &&
        typeof api.port === 'string' &&
        !('error' in parseApiAddress(api))
      if (valid) stored.api = { url: api.url, port: api.port }
      else console.error('[settings] The saved API address is invalid; ignoring it')
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('[settings] settings.json could not be read', error)
    }
  }
  return stored
}

/** Preferences of this computer, kept in `settings.json` in the app data folder. */
export function createSettings(userData: string, cipher: Cipher | null = null): Settings {
  const path = join(userData, 'settings.json')
  const listeners = new Set<(supportEnabled: boolean) => void>()
  let current = read(path)

  const save = (next: Stored): boolean => {
    try {
      // Written aside and renamed, so a failure never leaves half a file
      writeFileSync(`${path}.tmp`, JSON.stringify(next, null, 2))
      renameSync(`${path}.tmp`, path)
    } catch (error) {
      console.error('[settings] Could not save', error)
      return false
    }
    current = next
    return true
  }

  const address = (api: ApiSettings): string | null => {
    const parsed = parseApiAddress(api)
    return 'address' in parsed ? parsed.address : null
  }

  return {
    modelKey: createModelKey(userData, cipher),
    supportEnabled: () => current.supportEnabled,
    api: () => ({ ...current.api }),
    apiAddress: () => address(current.api),

    setApi(url, port) {
      const api = { url: url.trim(), port: url.trim() ? port.trim() : '' }
      const parsed = parseApiAddress(api)
      if ('error' in parsed) return { status: 'invalid', message: parsed.error }
      return save({ ...current, api }) ? { status: 'ok' } : { status: 'failed' }
    },

    setSupportEnabled(enabled) {
      if (!save({ ...current, supportEnabled: enabled })) return false
      for (const listener of listeners) listener(enabled)
      return true
    },

    onChange(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    }
  }
}
