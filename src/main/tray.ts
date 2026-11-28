import { app, Menu, nativeImage, shell, Tray, type MenuItemConstructorOptions } from 'electron'
import area from '../../resources/menu/area.png?asset'
import open from '../../resources/menu/open.png?asset'
import screenIcon from '../../resources/menu/screen.png?asset'
import quit from '../../resources/menu/quit.png?asset'
import windowIcon from '../../resources/menu/window.png?asset'
import type { CaptureMode, CaptureResult } from './capture/types'
import { captureMenuItems, lastCaptureLabel } from './trayMenu'

const THUMBNAIL_WIDTH = 48
const MODE_ICONS: Record<CaptureMode, string> = { area, window: windowIcon, screen: screenIcon }

export interface LastCapture {
  capture: CaptureResult
  /** Screen name from the analysis, if the capture was analyzed. */
  screenName: string | null
}

export interface TrayOptions {
  icon: string
  isWayland: boolean
  shortcut: string
  onCapture: (mode: CaptureMode) => void
  onOpen: () => void
}

// Module-level reference: a garbage-collected Tray disappears from the system tray
let tray: Tray | null = null
let options: TrayOptions

/**
 * The system draws this menu, so only its contents follow the layout.
 * Rebuilt whenever the last capture changes.
 */
export function setTrayMenu(last: LastCapture | null): void {
  const { isWayland, shortcut, onCapture, onOpen } = options
  const template: MenuItemConstructorOptions[] = [
    { label: `PrintHelp · Pronto${isWayland ? ' · Wayland' : ''}`, enabled: false },
    { type: 'separator' },
    ...captureMenuItems(isWayland).map(({ label, mode, hasShortcut }) => ({
      // GNOME does not show accelerators in tray menus, so it goes in the label
      label: hasShortcut ? `${label}    ${shortcut}` : label,
      icon: MODE_ICONS[mode],
      click: () => onCapture(mode)
    }))
  ]

  if (last) {
    const thumbnail = nativeImage.createFromPath(last.capture.path)
    template.push(
      { type: 'separator' },
      { label: 'Última captura', enabled: false },
      {
        label: lastCaptureLabel(last.capture.metadata, last.screenName, new Date()),
        icon: thumbnail.isEmpty() ? undefined : thumbnail.resize({ width: THUMBNAIL_WIDTH }),
        click: () => {
          void shell.openPath(last.capture.path)
        }
      }
    )
  }

  template.push(
    { type: 'separator' },
    { label: 'Abrir PrintHelp', icon: open, click: onOpen },
    { label: 'Sair', icon: quit, click: () => app.quit() }
  )
  tray?.setContextMenu(Menu.buildFromTemplate(template))
}

export function createTray(trayOptions: TrayOptions): void {
  options = trayOptions
  tray = new Tray(nativeImage.createFromPath(options.icon))
  tray.setToolTip('PrintHelp')
  setTrayMenu(null)
}
