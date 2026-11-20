import { app, globalShortcut } from 'electron'
import type { CaptureMode } from './capture/types'

export const CAPTURE_AREA_SHORTCUT = 'Control+Alt+P'

const MODES: readonly string[] = ['area', 'screen', 'window']

/**
 * Reads `--capture[=area|screen|window]`. Returns null when the argument is absent
 * and `{ mode: null }` when its value is unknown.
 */
export function parseCaptureArg(
  argv: readonly string[]
): { mode: CaptureMode | null; arg: string } | null {
  const arg = argv.find((item) => item === '--capture' || item.startsWith('--capture='))
  if (arg === undefined) return null

  const value = arg === '--capture' ? 'area' : arg.slice('--capture='.length)
  return { mode: MODES.includes(value) ? (value as CaptureMode) : null, arg }
}

/** Starts the capture requested on the command line, if any. */
export function runCaptureArg(
  argv: readonly string[],
  onCapture: (mode: CaptureMode) => void
): void {
  const request = parseCaptureArg(argv)
  if (!request) return

  if (request.mode) onCapture(request.mode)
  else console.warn(`[shortcuts] Unknown capture mode ignored: ${request.arg}`)
}

/**
 * On Wayland this goes through the GlobalShortcuts portal (Electron 45+): `true` only means
 * the request was sent, since the user still confirms it in a GNOME dialog.
 */
export function registerCaptureShortcut(onCapture: (mode: CaptureMode) => void): void {
  app.on('will-quit', () => globalShortcut.unregisterAll())

  let registered = false
  try {
    registered = globalShortcut.register(CAPTURE_AREA_SHORTCUT, () => {
      console.info('[shortcuts] Global shortcut pressed')
      onCapture('area')
    })
  } catch (error) {
    console.error('[shortcuts] Error while registering the global shortcut', error)
  }

  if (registered) {
    console.info(`[shortcuts] Global shortcut requested: ${CAPTURE_AREA_SHORTCUT}`)
  } else {
    console.warn(
      `[shortcuts] Could not register ${CAPTURE_AREA_SHORTCUT}. ` +
        'Use the tray menu or bind a system shortcut to "printhelp --capture=area".'
    )
  }
}
