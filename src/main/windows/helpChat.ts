import { app, net } from 'electron'
import { loadServiceConfig } from '../analysis/config'
import { requestAsk } from '../chat/apiClient'
import { createApiHost } from '../chat/apiHost'
import { requestChat } from '../chat/client'
import { createHelpChat, createTextHost, type HelpChat } from '../chat/helpChat'
import type { Settings } from '../settings'

/** The chat of the main window, with the own API or the company service. */
export function createAppHelpChat(settings: Settings): HelpChat {
  // net.fetch follows the system proxy settings
  const fetch = (url: string, init: RequestInit): Promise<Response> => net.fetch(url, init)

  return createHelpChat(settings.apiAddress, (address) =>
    address
      ? createApiHost(
          // Text only: there is no image to shrink
          (query, _, signal) =>
            requestAsk(address, query, null, () => Buffer.alloc(0), signal, fetch),
          settings.supportEnabled,
          false
        )
      : createTextHost(async (analysis, messages, signal, supportEnabled) => {
          const config = await loadServiceConfig(app.getPath('userData'), process.env)
          return config
            ? requestChat(config, analysis, messages, supportEnabled, signal, fetch)
            : { status: 'error', message: 'O chat não está configurado.' }
        }, settings.supportEnabled)
  )
}
