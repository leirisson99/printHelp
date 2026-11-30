import type { WebPreferences } from 'electron'

/** Mandatory web preferences for every BrowserWindow created by the app. */
export function secureWebPreferences(preload: string): WebPreferences {
  return {
    preload,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    // The spellchecker downloads dictionaries from the network
    spellcheck: false
  }
}
