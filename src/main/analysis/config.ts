import { readFile } from 'fs/promises'
import { join } from 'path'

export interface ServiceConfig {
  url: string
  token: string
}

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]'])

/** HTTPS only; plain HTTP is accepted just for a service on this computer. */
export function isAllowedUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname))
  } catch {
    return false
  }
}

/**
 * Reads `service.json` in the app data folder. The environment variables
 * PRINTHELP_SERVICE_URL and PRINTHELP_SERVICE_TOKEN take precedence.
 * Returns null when the analysis is not configured.
 */
export async function loadServiceConfig(
  userData: string,
  env: NodeJS.ProcessEnv
): Promise<ServiceConfig | null> {
  let file: Partial<ServiceConfig> = {}
  try {
    file = JSON.parse(await readFile(join(userData, 'service.json'), 'utf8')) ?? {}
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      // The parser's message could quote the token
      console.error('[analysis] service.json could not be read')
    }
  }

  const url = env.PRINTHELP_SERVICE_URL || file.url
  const token = env.PRINTHELP_SERVICE_TOKEN || file.token
  if (typeof url !== 'string' || typeof token !== 'string' || !url || !token) return null
  if (!isAllowedUrl(url)) {
    console.error('[analysis] The service address must use HTTPS')
    return null
  }
  return { url, token }
}
