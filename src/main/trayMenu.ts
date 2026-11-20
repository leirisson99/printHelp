import type { CaptureMode } from './capture/types'

export interface CaptureMenuItem {
  label: string
  mode: CaptureMode
}

/**
 * On Wayland the window is picked in the same GNOME UI used for areas,
 * so a separate window item would only duplicate the area one.
 */
export function captureMenuItems(isWayland: boolean): CaptureMenuItem[] {
  const screen: CaptureMenuItem = { label: 'Capturar tela inteira', mode: 'screen' }
  if (isWayland) return [{ label: 'Capturar área ou janela', mode: 'area' }, screen]

  return [
    { label: 'Capturar área', mode: 'area' },
    { label: 'Capturar janela', mode: 'window' },
    screen
  ]
}
