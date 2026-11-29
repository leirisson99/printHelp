import { app, dialog, nativeTheme, safeStorage } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import icon from '../../resources/tray.png?asset'
import { createCaptureProvider } from './capture'
import { createCaptureFlow } from './captureFlow'
import { setTimeout as delay } from 'timers/promises'
import { setupLifecycle } from './lifecycle'
import {
  CAPTURE_AREA_SHORTCUT,
  parseCaptureArg,
  registerCaptureShortcut,
  runCaptureArg
} from './shortcuts'
import { createSettings } from './settings'
import type { CaptureMode } from './capture/types'
import {
  clearTemporaryCaptures,
  discardCapture,
  getAnalysis,
  listCaptures,
  saveAnalysis,
  saveCapture,
  temporaryDir
} from './storage'
import { createTray, setTrayMenu } from './tray'
import { createAppHelpChat } from './windows/helpChat'
import {
  hideHome,
  notifyHomeChanged,
  homeProgress,
  showHome,
  type HomeOptions
} from './windows/home'
import { focusPreview, hasPreview, showPreview } from './windows/preview'

async function refreshTray(): Promise<void> {
  notifyHomeChanged()
  try {
    const capture = (await listCaptures()).at(-1)
    if (!capture) return setTrayMenu(null)
    const analysis = await getAnalysis(capture.id)
    setTrayMenu({ capture, screenName: analysis?.analysis.tela ?? null })
  } catch (error) {
    console.error('[tray] Could not show the last capture', error)
  }
}

function reportError(message: string): void {
  void dialog.showMessageBox({ type: 'error', title: 'PrintHelp', message })
}

// Set by onReady; later launches are only delivered after it
let capture: (mode: CaptureMode) => void
let openHome: () => void

function onReady(): void {
  electronApp.setAppUserModelId('com.printhelp.app')
  // The app is dark only, including native dialogs
  nativeTheme.themeSource = 'dark'

  // F12 toggles DevTools in development; reload shortcuts are ignored in production
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Unconfirmed captures never survive the app, even after a crash
  clearTemporaryCaptures()
  app.on('will-quit', clearTemporaryCaptures)

  const settings = createSettings(app.getPath('userData'), safeStorage)
  const provider = createCaptureProvider(process.platform, process.env, temporaryDir())
  // The main window stays hidden while a capture is being taken and reviewed
  let restoreHome: (() => void) | null = null
  const startCapture = createCaptureFlow({
    capture: async (mode) => {
      if (!provider || !(await provider.isAvailable())) {
        throw new Error('No capture provider available for this environment')
      }
      const restore = hideHome()
      if (restore) {
        restoreHome = restore
        await delay(300)
      }
      switch (mode) {
        case 'area':
          return provider.captureArea()
        case 'window':
          return provider.captureWindow()
        case 'screen':
          return provider.captureScreen()
      }
    },
    preview: (result) =>
      showPreview(
        result,
        async () => {
          if (!provider) return null
          // The main window may have been opened from the capture window
          const restore = hideHome()
          try {
            return await provider.captureArea()
          } finally {
            restore?.()
          }
        },
        { open: () => openHome(), changed: () => void refreshTray() },
        settings
      ),
    focusPreview,
    save: async (result) => {
      await saveCapture(result)
      await refreshTray()
    },
    discard: discardCapture,
    saveAnalysis: async (id, analysis) => {
      await saveAnalysis(id, analysis)
      await refreshTray()
    },
    reportError,
    finished: () => {
      restoreHome?.()
      restoreHome = null
    }
  })

  capture = (mode) => void startCapture(mode)
  const shortcut = CAPTURE_AREA_SHORTCUT.replace('Control', 'Ctrl')
  const isWayland = provider?.name === 'portal'
  const home: HomeOptions = {
    isWayland,
    shortcut,
    onCapture: capture,
    settings,
    chat: createAppHelpChat(settings, homeProgress),
    capture: { isOpen: hasPreview, focus: focusPreview }
  }
  openHome = () => showHome(home)

  createTray({ icon, isWayland, shortcut, onCapture: capture, onOpen: openHome })
  void refreshTray()
  registerCaptureShortcut(capture)
  // Started to capture (system shortcut or command line): no main window
  if (parseCaptureArg(process.argv)) runCaptureArg(process.argv, capture)
  else openHome()
}

setupLifecycle(onReady, (argv) => {
  if (parseCaptureArg(argv)) runCaptureArg(argv, capture)
  else openHome()
})
