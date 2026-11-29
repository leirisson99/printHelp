import type { CaptureMode } from './capture/types'

export interface CaptureMenuItem {
  label: string
  mode: CaptureMode
  /** The item the global shortcut triggers. */
  hasShortcut: boolean
}

/**
 * On Wayland the window is picked in the same GNOME UI used for areas,
 * so a separate window item would only duplicate the area one.
 */
export function captureMenuItems(isWayland: boolean): CaptureMenuItem[] {
  const item = (label: string, mode: CaptureMode): CaptureMenuItem => ({
    label,
    mode,
    hasShortcut: mode === 'area'
  })
  // Full screen has no button: it is only reachable with --capture=screen
  if (isWayland) return [item('Capturar área ou janela', 'area')]

  return [item('Capturar área', 'area'), item('Capturar janela', 'window')]
}

const MODE_NAMES: Record<CaptureMode, string> = {
  area: 'Captura de área',
  window: 'Captura de janela',
  screen: 'Tela inteira'
}

const MAX_TITLE = 36

/** "Hoje, 21:42", "Ontem, 17:03" or the date. */
export function formatWhen(capturedAt: string, now: Date): string {
  const date = new Date(capturedAt)
  const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const day = (value: Date): string => value.toDateString()
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)

  if (day(date) === day(now)) return `Hoje, ${time}`
  if (day(date) === day(yesterday)) return `Ontem, ${time}`
  return `${date.toLocaleDateString('pt-BR')}, ${time}`
}

/** What the analysis identified, or the kind of capture when there is none. */
export function lastCaptureLabel(
  capture: { mode: CaptureMode; capturedAt: string },
  screenName: string | null,
  now: Date
): string {
  const name = screenName?.trim() || MODE_NAMES[capture.mode]
  const title = name.length > MAX_TITLE ? `${name.slice(0, MAX_TITLE - 1)}…` : name
  // A single "&" would be read as a keyboard mnemonic
  return `${title.replaceAll('&', '&&')} · ${formatWhen(capture.capturedAt, now)}`
}
