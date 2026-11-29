import {
  app,
  BrowserWindow,
  clipboard,
  ClipboardItem,
  dialog,
  nativeImage,
  net,
  screen,
  shell
} from 'electron'
import { is } from '@electron-toolkit/utils'
import { readFile } from 'fs/promises'
import { join } from 'path'
import { setTimeout as delay } from 'timers/promises'
import {
  CHAT_PARTIAL_CHANNEL,
  CHAT_STAGE_CHANNEL,
  CHAT_SUPPORT_CHANGED_CHANNEL
} from '../../shared/chat'
import type { PreviewAction, PreviewReply } from '../../shared/preview'
import { requestAnalysis } from '../analysis/client'
import { resolveService } from '../analysis/service'
import { requestAsk, type Shrink } from '../chat/apiClient'
import { createApiHost } from '../chat/apiHost'
import { analyzeThenSay, createAttachments } from '../chat/attachment'
import { createAnalysisSession } from '../analysis/session'
import type { StoredAnalysis } from '../analysis/types'
import { requestChat } from '../chat/client'
import { createChatHost } from '../chat/host'
import { applyAnnotatedImage, checkAnnotatedImage } from '../annotatedImage'
import type { CaptureResult } from '../capture/types'
import {
  registerAttachHandlers,
  registerChatHandlers,
  registerPreviewHandlers,
  registerWindowControls
} from '../ipc'
import type { Settings } from '../settings'
import { saveImageAs } from '../saveImageAs'
import { discardCapture, keepCapture } from '../storage'
import { allowVideoPlayer } from './videoPlayer'
import { secureWebPreferences } from './webPreferences'

// Gives the compositor time to remove the window before another capture
const CLOSE_SETTLE_MS = 300

let current: BrowserWindow | null = null

export const hasPreview = (): boolean => current !== null

export function focusPreview(): void {
  current?.show()
  current?.focus()
}

async function copyImage(png: Buffer): Promise<void> {
  const blob = new Blob([new Uint8Array(png)], { type: 'image/png' })
  await clipboard.write([new ClipboardItem({ 'image/png': blob })])
}

const shrinkImage: Shrink = (png, scale, quality) => {
  const image = nativeImage.createFromBuffer(png)
  const width = Math.round(image.getSize().width * scale)
  return (scale < 1 ? image.resize({ width }) : image).toJPEG(quality)
}

export interface PreviewResult {
  action: PreviewAction
  /** Only on confirm, when the saved image is the one that was analyzed. */
  analysis: StoredAnalysis | null
}

/** Shows the capture and resolves once the window is gone. Closing it cancels. */
export async function showPreview(
  capture: CaptureResult,
  /** Takes one more capture, to be added to the conversation. */
  captureAnother: () => Promise<CaptureResult | null>,
  /** The main window, for the "Início" button. */
  home: { open: () => void; changed: () => void },
  settings: Settings
): Promise<PreviewResult> {
  const png = await readFile(capture.path)
  // Decided once per window, so what the notice says is where things go
  const apiAddress = settings.apiAddress()
  // net.fetch follows the system proxy settings
  const fetch = (url: string, init: RequestInit): Promise<Response> => net.fetch(url, init)
  // With the own API neither the key nor the company service is used
  const service = apiAddress
    ? null
    : await resolveService(settings.modelKey, app.getPath('userData'), process.env, (url, init) =>
        net.fetch(url as string, init)
      )
  const config = service?.config ?? null
  const serviceFetch = service?.fetch ?? fetch
  const analysis = createAnalysisSession(capture, png, config, serviceFetch)
  const apiChat = apiAddress
    ? createApiHost(
        (query, image, signal) =>
          requestAsk(apiAddress, query, image, shrinkImage, signal, fetch, undefined, {
            stage: (stage) => current?.webContents.send(CHAT_STAGE_CHANNEL, stage),
            text: (text) => current?.webContents.send(CHAT_PARTIAL_CHANNEL, text)
          }),
        settings.supportEnabled
      )
    : null
  // The service chat gets the text of the analysis, never the image
  const chat =
    apiChat ??
    createChatHost(
      () => analysis.latest()?.analysis ?? null,
      async (context, messages, signal, supportEnabled) =>
        config
          ? requestChat(config, context, messages, supportEnabled, signal, serviceFetch)
          : { status: 'error', message: 'O chat não está configurado.' },
      settings.supportEnabled
    )

  // "Pedir ajuda": the own API answers right away; the service reads the screen first
  const askApiWithImage = async (annotated: unknown, question: unknown): Promise<PreviewReply> => {
    let image: Buffer
    try {
      // An invalid image is an error: the original is never sent in its place
      image = annotated === undefined ? png : checkAnnotatedImage(capture, annotated)
    } catch (error) {
      console.error('[api] Could not prepare the image', error)
      return { status: 'error', message: 'Não foi possível preparar a imagem. Nada foi enviado.' }
    }
    const result = await apiChat!.sendImage(image, question, false)
    return result.status === 'ok' ? { status: 'ok', analysis: null } : result
  }
  // What was sent for help is kept, exactly as sent: with the marks and the pixelation
  const keepSent = async (annotated: unknown): Promise<void> => {
    try {
      const image = annotated === undefined ? png : checkAnnotatedImage(capture, annotated)
      await keepCapture(capture, image)
      home.changed()
    } catch (error) {
      // Not being able to keep a copy does not stop the request for help
      console.error('[preview] Could not keep the sent capture', error)
    }
  }
  const answerHelp = apiChat ? askApiWithImage : analysis.analyze
  const help = {
    analyze: async (annotated: unknown, question: unknown): Promise<PreviewReply> => {
      if (apiChat || analysis.available) await keepSent(annotated)
      return answerHelp(annotated, question)
    },
    cancel: apiChat ? () => apiChat.cancel() : analysis.cancel
  }
  const { workAreaSize } = screen.getPrimaryDisplay()

  const window = new BrowserWindow({
    // Room for the image and the chat sidebar
    width: Math.min(1200, workAreaSize.width),
    height: Math.min(760, workAreaSize.height),
    minWidth: 860,
    minHeight: 480,
    title: 'PrintHelp - Pré-visualização',
    show: false,
    // Own title bar, drawn by the page
    frame: false,
    autoHideMenuBar: true,
    webPreferences: secureWebPreferences(join(__dirname, '../preload/index.js'))
  })
  current = window

  registerWindowControls(window.webContents, {
    minimize: () => window.minimize(),
    close: () => window.close(),
    openHome: () => home.open()
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  allowVideoPlayer(window.webContents.session)
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  window.once('ready-to-show', () => window.show())
  home.changed()
  const stopListening = settings.onChange((enabled) => {
    window.webContents.send(CHAT_SUPPORT_CHANGED_CHANNEL, enabled)
  })

  const attachments = createAttachments({
    capture: async () => {
      // The window must not appear in the new capture
      window.hide()
      try {
        await delay(CLOSE_SETTLE_MS)
        return await captureAnother()
      } finally {
        if (!window.isDestroyed()) window.show()
      }
    },
    discard: discardCapture,
    deliver: apiChat
      ? async (image, signal) => {
          const result = await apiChat.sendImage(image, '', true, signal)
          return result.status === 'cancelled'
            ? { status: 'error', message: 'Envio cancelado.' }
            : result
        }
      : analyzeThenSay(
          async (image, signal) =>
            config
              ? requestAnalysis(config, image, signal, serviceFetch)
              : { status: 'error', message: 'A análise não está configurada.' },
          (text) => chat.send(text)
        )
  })

  return new Promise<PreviewResult>((resolve, reject) => {
    const result: PreviewResult = { action: 'cancel', analysis: null }
    let responded = false

    window.once('closed', () => {
      current = null
      stopListening()
      home.changed()
      analysis.cancel()
      chat.cancel()
      attachments.cancel()
      setTimeout(() => resolve(result), CLOSE_SETTLE_MS)
    })

    registerChatHandlers(
      window.webContents,
      chat,
      (text) => clipboard.writeText(text),
      (url) => shell.openExternal(url)
    )
    registerAttachHandlers(window.webContents, attachments)
    registerPreviewHandlers(
      window.webContents,
      {
        imageDataUrl: `data:image/png;base64,${png.toString('base64')}`,
        width: capture.metadata.width,
        height: capture.metadata.height,
        info: {
          mode: capture.metadata.mode,
          capturedAt: capture.metadata.capturedAt,
          sessionType: capture.metadata.sessionType,
          windowTitle: capture.metadata.windowTitle
        },
        analysisAvailable: apiAddress !== null || analysis.available,
        apiAddress,
        ownKey: service?.ownKey ?? false
      },
      help,
      (annotated) =>
        saveImageAs(capture, png, annotated, app.getPath('pictures'), async (defaultPath) => {
          const { canceled, filePath } = await dialog.showSaveDialog(window, {
            title: 'Salvar imagem',
            defaultPath,
            filters: [{ name: 'Imagem PNG', extensions: ['png'] }]
          })
          return canceled ? null : filePath
        }),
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
