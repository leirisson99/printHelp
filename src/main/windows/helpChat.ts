import { app, net } from 'electron'
import { resolveService } from '../analysis/service'
import { requestAsk, type Progress } from '../chat/apiClient'
import { createApiHost } from '../chat/apiHost'
import { requestChat } from '../chat/client'
import { createHelpChat, createTextHost, type HelpChat } from '../chat/helpChat'
import type { Settings } from '../settings'

/** The chat of the main window: own API, the user's key or the company service. */
export function createAppHelpChat(
  settings: Settings,
  /** What the own API sends before the answer, for the window that is waiting. */
  progress: Progress = { stage: () => {}, text: () => {} }
): HelpChat {
  // net.fetch follows the system proxy settings
  const fetch = (url: string, init: RequestInit): Promise<Response> => net.fetch(url, init)

  return createHelpChat(settings.apiAddress, (address) =>
    address
      ? createApiHost(
          // Text only: there is no image to shrink
          (query, _, signal) =>
            requestAsk(
              address,
              query,
              null,
              () => Buffer.alloc(0),
              signal,
              fetch,
              undefined,
              progress
            ),
          settings.supportEnabled,
          false
        )
      : createTextHost(async (analysis, messages, signal, supportEnabled) => {
          const service = await resolveService(
            settings.modelKey,
            app.getPath('userData'),
            process.env,
            (url, init) => net.fetch(url as string, init)
          )
          return service.config
            ? requestChat(service.config, analysis, messages, supportEnabled, signal, service.fetch)
            : { status: 'error', message: 'O chat não está configurado.' }
        }, settings.supportEnabled)
  )
}
