import { app, Menu, nativeImage, Tray } from 'electron'
import type { CaptureMode } from './capture/types'
import { captureMenuItems } from './trayMenu'

const TRAY_ICON_SIZE = 24

// Module-level reference: a garbage-collected Tray disappears from the system tray
let tray: Tray | null = null

export function createTray(
  iconPath: string,
  isWayland: boolean,
  onCapture: (mode: CaptureMode) => void
): Tray {
  const icon = nativeImage
    .createFromPath(iconPath)
    .resize({ width: TRAY_ICON_SIZE, height: TRAY_ICON_SIZE })

  tray = new Tray(icon)
  tray.setToolTip('PrintHelp')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      ...captureMenuItems(isWayland).map(({ label, mode }) => ({
        label,
        click: () => onCapture(mode)
      })),
      { type: 'separator' },
      { label: 'Sair', click: () => app.quit() }
    ])
  )

  return tray
}
