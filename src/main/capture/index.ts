import { DesktopCapturerProvider } from './DesktopCapturerProvider'
import { PortalProvider } from './PortalProvider'
import type { CaptureProvider } from './types'

/** Returns the provider for this environment, or null when it is not supported. */
export function createCaptureProvider(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
  temporaryDir: string
): CaptureProvider | null {
  if (platform === 'win32') return new DesktopCapturerProvider(temporaryDir, 'win32')
  if (platform === 'linux') {
    if (env.XDG_SESSION_TYPE === 'wayland') return new PortalProvider(temporaryDir)
    if (env.XDG_SESSION_TYPE === 'x11') return new DesktopCapturerProvider(temporaryDir, 'linux')
  }
  return null
}
