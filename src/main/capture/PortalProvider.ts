import { randomUUID } from 'crypto'
import { copyFile, mkdir, readFile, rm } from 'fs/promises'
import { join } from 'path'
import { setTimeout as delay } from 'timers/promises'
import { fileURLToPath } from 'url'
import { readPngSize } from './png'
import { isScreenshotPortalAvailable, requestScreenshot } from './portalRequest'
import type { CaptureMode, CaptureProvider, CaptureResult } from './types'

// Lets the tray menu leave the screen before an immediate capture
const MENU_SETTLE_MS = 300

/** Wayland capture through xdg-desktop-portal. */
export class PortalProvider implements CaptureProvider {
  readonly name = 'portal'

  constructor(private readonly temporaryDir: string) {}

  isAvailable(): Promise<boolean> {
    return isScreenshotPortalAvailable()
  }

  captureArea(): Promise<CaptureResult | null> {
    // GNOME shows its own selection UI in interactive mode
    return this.capture('area', true)
  }

  async captureScreen(): Promise<CaptureResult | null> {
    await delay(MENU_SETTLE_MS)
    return this.capture('screen', false)
  }

  captureWindow(): Promise<CaptureResult | null> {
    // Wayland hides the active window from apps: the user picks it in the GNOME UI
    return this.capture('window', true)
  }

  private async capture(mode: CaptureMode, interactive: boolean): Promise<CaptureResult | null> {
    const uri = await requestScreenshot(interactive)
    if (uri === null) return null

    const source = fileURLToPath(uri)
    const id = randomUUID()
    const path = join(this.temporaryDir, `${id}.png`)
    await mkdir(this.temporaryDir, { recursive: true })
    await copyFile(source, path)

    // The print may hold sensitive data, so the portal's copy is not left behind
    await rm(source, { force: true }).catch((error) => {
      console.warn('[capture] Could not delete the portal file', error)
    })

    const { width, height } = readPngSize(await readFile(path))

    return {
      id,
      path,
      metadata: {
        capturedAt: new Date().toISOString(),
        mode,
        platform: 'linux',
        sessionType: 'wayland',
        provider: this.name,
        width,
        height,
        scaleFactor: null,
        displayId: null,
        windowTitle: null,
        processName: null
      }
    }
  }
}
