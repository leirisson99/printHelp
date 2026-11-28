import { app, dialog } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { createCaptureProvider } from './capture'
import { createCaptureFlow } from './captureFlow'
import { setupLifecycle } from './lifecycle'
import { registerCaptureShortcut, runCaptureArg } from './shortcuts'
import type { CaptureMode } from './capture/types'
import {
  clearTemporaryCaptures,
  discardCapture,
  saveAnalysis,
  saveCapture,
  temporaryDir
} from './storage'
import { createTray } from './tray'
import { focusPreview, showPreview } from './windows/preview'

function reportError(message: string): void {
  void dialog.showMessageBox({ type: 'error', title: 'PrintHelp', message })
}

// Set by onReady; later launches are only delivered after it
let capture: (mode: CaptureMode) => void

function onReady(): void {
  electronApp.setAppUserModelId('com.printhelp.app')

  // F12 toggles DevTools in development; reload shortcuts are ignored in production
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Unconfirmed captures never survive the app, even after a crash
  clearTemporaryCaptures()
  app.on('will-quit', clearTemporaryCaptures)

  const provider = createCaptureProvider(process.platform, process.env, temporaryDir())
  const startCapture = createCaptureFlow({
    capture: async (mode) => {
      if (!provider || !(await provider.isAvailable())) {
        throw new Error('No capture provider available for this environment')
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
    preview: showPreview,
    focusPreview,
    save: saveCapture,
    discard: discardCapture,
    saveAnalysis,
    reportError
  })

  capture = (mode) => void startCapture(mode)
  createTray(icon, provider?.name === 'portal', capture)
  registerCaptureShortcut(capture)
  runCaptureArg(process.argv, capture)
}

setupLifecycle(onReady, (argv) => runCaptureArg(argv, capture))
