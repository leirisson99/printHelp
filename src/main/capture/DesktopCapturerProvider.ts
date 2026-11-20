import { randomUUID } from 'crypto'
import { BrowserWindow, desktopCapturer, screen, type Display, type NativeImage } from 'electron'
import { mkdir, writeFile } from 'fs/promises'
import { join } from 'path'
import { setTimeout as delay } from 'timers/promises'
import { CaptureError } from './errors'
import { readPngSize } from './png'
import { findTargetWindow, type SystemWindow, type WindowList } from './targetWindow'
import type { CaptureMetadata, CaptureMode, CaptureProvider, CaptureResult } from './types'

// Lets the tray menu and our own windows leave the screen
const SETTLE_MS = 300

// get-windows is ESM only and has a native binary, so it is loaded on demand
const systemWindows: WindowList = {
  activeWindow: async () => (await import('get-windows')).activeWindow(),
  openWindows: async () => (await import('get-windows')).openWindows()
}

type Details = Pick<CaptureMetadata, 'windowTitle' | 'processName'>

/** Capture for Windows and Linux X11. */
export class DesktopCapturerProvider implements CaptureProvider {
  readonly name = 'desktop-capturer'

  constructor(
    private readonly temporaryDir: string,
    private readonly platform: 'win32' | 'linux',
    private readonly windows: WindowList = systemWindows
  ) {}

  isAvailable(): Promise<boolean> {
    return Promise.resolve(true)
  }

  captureArea(): Promise<CaptureResult | null> {
    return Promise.reject(
      new CaptureError('A captura de área ainda não está disponível neste sistema.')
    )
  }

  captureScreen(): Promise<CaptureResult | null> {
    return this.withOwnWindowsHidden(async () => {
      const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: {
          width: Math.round(display.size.width * display.scaleFactor),
          height: Math.round(display.size.height * display.scaleFactor)
        }
      })
      // display_id may be empty on X11, which is only unambiguous with one source
      const source =
        sources.find((item) => item.display_id === String(display.id)) ??
        (sources.length === 1 ? sources[0] : undefined)
      if (!source) throw new Error(`No screen source for display ${display.id}`)

      return this.store('screen', source.thumbnail, display, {
        windowTitle: null,
        processName: null
      })
    })
  }

  captureWindow(): Promise<CaptureResult | null> {
    return this.withOwnWindowsHidden(async () => {
      const target = await findTargetWindow(this.windows, process.pid)
      if (!target) throw new CaptureError('Nenhuma janela ativa foi encontrada para capturar.')

      const sources = await desktopCapturer.getSources({
        types: ['window'],
        thumbnailSize: { width: target.bounds.width, height: target.bounds.height }
      })
      // Source ids look like "window:<handle>:<flag>"
      const source = sources.find((item) => item.id.split(':')[1] === String(target.id))
      if (!source) throw new CaptureError('Não foi possível capturar a janela ativa.')

      return this.store('window', source.thumbnail, this.displayOf(target), {
        windowTitle: target.title,
        processName: target.owner.name
      })
    })
  }

  private displayOf(window: SystemWindow): Display {
    // Native bounds are physical pixels; Electron's screen API uses DIPs on Windows
    const bounds =
      this.platform === 'win32' ? screen.screenToDipRect(null, window.bounds) : window.bounds
    return screen.getDisplayMatching(bounds)
  }

  private async withOwnWindowsHidden<T>(capture: () => Promise<T>): Promise<T> {
    const visible = BrowserWindow.getAllWindows().filter((window) => window.isVisible())
    visible.forEach((window) => window.hide())
    try {
      await delay(SETTLE_MS)
      return await capture()
    } finally {
      visible.forEach((window) => window.show())
    }
  }

  private async store(
    mode: CaptureMode,
    image: NativeImage,
    display: Display,
    details: Details
  ): Promise<CaptureResult> {
    if (image.isEmpty()) throw new Error(`Empty image for ${mode} capture`)

    const png = image.toPNG()
    const id = randomUUID()
    const path = join(this.temporaryDir, `${id}.png`)
    await mkdir(this.temporaryDir, { recursive: true })
    await writeFile(path, png)

    return {
      id,
      path,
      metadata: {
        capturedAt: new Date().toISOString(),
        mode,
        platform: this.platform,
        sessionType: this.platform === 'win32' ? 'windows' : 'x11',
        provider: this.name,
        ...readPngSize(png),
        scaleFactor: display.scaleFactor,
        displayId: String(display.id),
        ...details
      }
    }
  }
}
