import { PortalProvider } from './PortalProvider'
import type { CaptureProvider } from './types'

/** Returns the provider for this environment, or null when there is none yet. */
export function createCaptureProvider(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
  temporaryDir: string
): CaptureProvider | null {
  if (platform === 'linux' && env.XDG_SESSION_TYPE === 'wayland') {
    return new PortalProvider(temporaryDir)
  }
  return null
}
