import { app, BrowserWindow, clipboard, nativeImage, screen, shell } from 'electron'
import { is } from '@electron-toolkit/utils'
import { mkdir } from 'fs/promises'
import { join } from 'path'
import { CHAT_PARTIAL_CHANNEL, CHAT_STAGE_CHANNEL } from '../../shared/chat'
import { HOME_CHANGED_CHANNEL, type HomeState, type RecentCapture } from '../../shared/home'
import { loadServiceConfig } from '../analysis/config'
import type { CaptureMode } from '../capture/types'
import type { HelpChat } from '../chat/helpChat'
import { captureButtons, describeCapture, MAX_RECENT } from '../homeView'
import {
  registerChatHandlers,
  registerChatReset,
  registerHomeHandlers,
  registerWindowControls
} from '../ipc'
import type { Settings } from '../settings'
import { capturesDir, getAnalysis, getCapture, listCaptures } from '../storage'
import { allowVideoPlayer } from './videoPlayer'
import { secureWebPreferences } from './webPreferences'

const THUMBNAIL_WIDTH = 420

export interface HomeOptions {
  isWayland: boolean
  shortcut: string
  onCapture: (mode: CaptureMode) => void
  settings: Settings
  /** Outlives the window, so the conversation is still there when it reopens. */
  chat: HelpChat
  /** The capture window, if one is open. */
  capture: { isOpen: () => boolean; focus: () => void }
}

let current: BrowserWindow | null = null

async function recentCaptures(): Promise<RecentCapture[]> {
  const captures = (await listCaptures()).reverse().slice(0, MAX_RECENT)
  const now = new Date()

  return Promise.all(
    captures.map(async (capture) => {
      const analysis = await getAnalysis(capture.id)
      const image = nativeImage.createFromPath(capture.path)
      return {
        ...describeCapture(capture, analysis?.analysis.tela ?? null, now),
        thumbnailDataUrl: image.isEmpty()
          ? ''
          : image.resize({ width: THUMBNAIL_WIDTH }).toDataURL()
      }
    })
  )
}

async function state(options: HomeOptions): Promise<HomeState> {
  return {
    isWayland: options.isWayland,
    shortcut: options.shortcut,
    modes: captureButtons(options.isWayland),
    recent: await recentCaptures(),
    captureInProgress: options.capture.isOpen(),
    helpConfigured:
      options.settings.apiAddress() !== null ||
      options.settings.modelKey.has() ||
      (await loadServiceConfig(app.getPath('userData'), process.env)) !== null,
    api: options.settings.api(),
    apiAddress: options.settings.apiAddress(),
    hasModelKey: options.settings.modelKey.has(),
    capturesFolder: capturesDir(),
    supportEnabled: options.settings.supportEnabled()
  }
}

/** Opens the main window, or brings it to the front. Closing it keeps the app in the tray. */
export function showHome(options: HomeOptions): void {
  if (current) {
    current.show()
    current.focus()
    return
  }

  const { workAreaSize } = screen.getPrimaryDisplay()
  const window = new BrowserWindow({
    width: Math.min(1040, workAreaSize.width),
    height: Math.min(680, workAreaSize.height),
    minWidth: 760,
    minHeight: 520,
    title: 'PrintHelp',
    show: false,
    // Own title bar, drawn by the page
    frame: false,
    autoHideMenuBar: true,
    webPreferences: secureWebPreferences(join(__dirname, '../preload/index.js'))
  })
  current = window

  registerWindowControls(window.webContents, {
    minimize: () => window.minimize(),
    close: () => window.close()
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  allowVideoPlayer(window.webContents.session)
  registerChatHandlers(
    window.webContents,
    {
      ...options.chat,
      send: async (text) => {
        try {
          return await options.chat.send(text)
        } finally {
          // A window reopened while waiting learns about the answer
          notifyHomeChanged()
        }
      }
    },
    (text) => clipboard.writeText(text),
    (url) => shell.openExternal(url)
  )
  registerChatReset(window.webContents, () => options.chat.reset())
  window.once('ready-to-show', () => window.show())
  window.once('closed', () => {
    current = null
  })

  registerHomeHandlers(window.webContents, {
    state: () => state(options),
    capture: options.onCapture,
    resume: () => options.capture.focus(),
    setApi: (url, port) => {
      const result = options.settings.setApi(url, port)
      if (result.status === 'ok') notifyHomeChanged()
      return result
    },
    setModelKey: (key) => {
      const result = options.settings.modelKey.save(key)
      if (result.status === 'ok') notifyHomeChanged()
      return result
    },
    removeModelKey: () => {
      const removed = options.settings.modelKey.remove()
      if (removed) notifyHomeChanged()
      return removed
    },
    setSupportEnabled: (enabled) => {
      const saved = options.settings.setSupportEnabled(enabled)
      if (saved) notifyHomeChanged()
      return saved
    },
    openCapture: async (id) => {
      // Only ids of saved captures reach the file system
      const capture = await getCapture(id)
      if (capture) await shell.openPath(capture.path)
    },
    openFolder: async () => {
      await mkdir(capturesDir(), { recursive: true })
      await shell.openPath(capturesDir())
    }
  })

  const load =
    is.dev && process.env['ELECTRON_RENDERER_URL']
      ? window.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/main/index.html`)
      : window.loadFile(join(__dirname, '../renderer/main/index.html'))
  load.catch((error) => console.error('[home] Could not load the main window', error))
}

export const homeProgress = {
  stage: (stage: string): void => current?.webContents.send(CHAT_STAGE_CHANNEL, stage),
  text: (text: string): void => current?.webContents.send(CHAT_PARTIAL_CHANNEL, text)
}

export function notifyHomeChanged(): void {
  current?.webContents.send(HOME_CHANGED_CHANNEL)
}

/** Takes the main window off the screen so it is not captured. Returns how to restore it. */
export function hideHome(): (() => void) | null {
  const window = current
  if (!window?.isVisible()) return null
  window.hide()
  return () => {
    if (!window.isDestroyed()) window.showInactive()
  }
}
