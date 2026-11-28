import { app, BrowserWindow, clipboard, ClipboardItem, net } from 'electron'
import { is } from '@electron-toolkit/utils'
import { readFile } from 'fs/promises'
import { join } from 'path'
import type { PreviewAction } from '../../shared/preview'
import { loadServiceConfig } from '../analysis/config'
import { createAnalysisSession } from '../analysis/session'
import type { StoredAnalysis } from '../analysis/types'
import { applyAnnotatedImage } from '../annotatedImage'
import type { CaptureResult } from '../capture/types'
import { registerPreviewHandlers } from '../ipc'
import { secureWebPreferences } from './webPreferences'

// Gives the compositor time to remove the window before another capture
const CLOSE_SETTLE_MS = 300

let current: BrowserWindow | null = null

export function focusPreview(): void {
  current?.show()
  current?.focus()
}

async function copyImage(png: Buffer): Promise<void> {
  const blob = new Blob([new Uint8Array(png)], { type: 'image/png' })
  await clipboard.write([new ClipboardItem({ 'image/png': blob })])
}

export interface PreviewResult {
  action: PreviewAction
  /** Only on confirm, when the saved image is the one that was analyzed. */
  analysis: StoredAnalysis | null
}

/** Shows the capture and resolves once the window is gone. Closing it cancels. */
export async function showPreview(capture: CaptureResult): Promise<PreviewResult> {
  const png = await readFile(capture.path)
  // net.fetch follows the system proxy settings
  const analysis = createAnalysisSession(
    capture,
    png,
    await loadServiceConfig(app.getPath('userData'), process.env),
    (url, init) => net.fetch(url, init)
  )

  const window = new BrowserWindow({
    width: 960,
    height: 700,
    minWidth: 520,
    minHeight: 360,
    title: 'PrintHelp - Pré-visualização',
    show: false,
    autoHideMenuBar: true,
    webPreferences: secureWebPreferences(join(__dirname, '../preload/index.js'))
  })
  current = window

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  window.once('ready-to-show', () => window.show())

  return new Promise<PreviewResult>((resolve, reject) => {
    const result: PreviewResult = { action: 'cancel', analysis: null }
    let responded = false

    window.once('closed', () => {
      current = null
      analysis.cancel()
      setTimeout(() => resolve(result), CLOSE_SETTLE_MS)
    })

    registerPreviewHandlers(
      window.webContents,
      {
        imageDataUrl: `data:image/png;base64,${png.toString('base64')}`,
        width: capture.metadata.width,
        height: capture.metadata.height,
        analysisAvailable: analysis.available
      },
      analysis,
      async (response, copyToClipboard, annotatedImage) => {
        if (responded) return
        responded = true
        result.action = response
        let finalPng: Buffer = png
        if (response === 'confirm' && annotatedImage !== undefined) {
          try {
            finalPng = await applyAnnotatedImage(capture, annotatedImage)
          } catch (error) {
            // The flow discards the temporary capture and shows the message
            reject(error)
            window.close()
            return
          }
        }
        if (response === 'confirm') result.analysis = analysis.resultFor(finalPng)
        // Wayland only lets a focused app set the clipboard, so copy before closing
        if (response === 'confirm' && copyToClipboard) {
          await copyImage(finalPng).catch((error) => {
            console.error('[preview] Could not copy to the clipboard', error)
          })
        }
        window.close()
      }
    )

    const load =
      is.dev && process.env['ELECTRON_RENDERER_URL']
        ? window.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/preview/index.html`)
        : window.loadFile(join(__dirname, '../renderer/preview/index.html'))

    load.catch((error) => {
      reject(error)
      window.destroy()
    })
  })
}
