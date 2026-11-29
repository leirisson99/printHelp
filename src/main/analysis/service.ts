import type { ModelKey } from '../modelKey'
import type { Fetch } from './client'
import { loadServiceConfig, type ServiceConfig } from './config'
import { openRouterFetch, OWN_KEY_SERVICE } from './openRouterFetch'

export interface Service {
  /** Null when there is nothing to answer. */
  config: ServiceConfig | null
  fetch: Fetch
  /** True when the model is called from this computer, with the user's key. */
  ownKey: boolean
}

/** Used when there is no own API: the user's OpenRouter key, or else the company service. */
export async function resolveService(
  modelKey: ModelKey,
  userData: string,
  env: NodeJS.ProcessEnv,
  /** The network of the app, which follows the system proxy. */
  fetch: typeof globalThis.fetch
): Promise<Service> {
  const key = modelKey.read()
  if (key) return { config: OWN_KEY_SERVICE, fetch: openRouterFetch(key, fetch), ownKey: true }
  return {
    config: await loadServiceConfig(userData, env),
    fetch: (url, init) => fetch(url, init),
    ownKey: false
  }
}
