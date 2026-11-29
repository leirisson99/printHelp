import { readFileSync, renameSync, writeFileSync } from 'fs'
import { join } from 'path'

export interface Settings {
  supportEnabled: () => boolean
  /** False when it could not be saved; the previous value is then kept. */
  setSupportEnabled: (enabled: boolean) => boolean
  /** Called after a new value is saved. Returns how to stop listening. */
  onChange: (listener: (supportEnabled: boolean) => void) => () => void
}

/** The support handoff is off unless the file says otherwise. */
function readSupportEnabled(path: string): boolean {
  try {
    const { supportEnabled } = JSON.parse(readFileSync(path, 'utf8')) ?? {}
    if (typeof supportEnabled === 'boolean') return supportEnabled
    console.error('[settings] settings.json has no valid value; using the default')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('[settings] settings.json could not be read', error)
    }
  }
  return false
}

/** Preferences of this computer, kept in `settings.json` in the app data folder. */
export function createSettings(userData: string): Settings {
  const path = join(userData, 'settings.json')
  const listeners = new Set<(supportEnabled: boolean) => void>()
  let supportEnabled = readSupportEnabled(path)

  return {
    supportEnabled: () => supportEnabled,

    setSupportEnabled(enabled) {
      try {
        // Written aside and renamed, so a failure never leaves half a file
        writeFileSync(`${path}.tmp`, JSON.stringify({ supportEnabled: enabled }, null, 2))
        renameSync(`${path}.tmp`, path)
      } catch (error) {
        console.error('[settings] Could not save', error)
        return false
      }
      supportEnabled = enabled
      for (const listener of listeners) listener(enabled)
      return true
    },

    onChange(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    }
  }
}
