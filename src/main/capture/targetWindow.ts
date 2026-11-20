export interface SystemWindow {
  id: number
  title: string
  owner: { name: string; processId: number }
  bounds: { x: number; y: number; width: number; height: number }
}

export interface WindowList {
  activeWindow: () => Promise<SystemWindow | undefined>
  openWindows: () => Promise<SystemWindow[]>
}

// The Windows desktop itself shows up as a window with this title
const SHELL_TITLES = new Set(['', 'Program Manager'])

function isCapturable(window: SystemWindow, ownPid: number): boolean {
  return (
    window.owner.processId !== ownPid &&
    !SHELL_TITLES.has(window.title) &&
    window.bounds.width > 0 &&
    window.bounds.height > 0
  )
}

/**
 * The active window, or the frontmost other one when focus is on the app itself,
 * the taskbar or the tray (which happens after clicking the tray menu).
 */
export async function findTargetWindow(
  list: WindowList,
  ownPid: number
): Promise<SystemWindow | null> {
  const active = await list.activeWindow()
  if (active && isCapturable(active, ownPid)) return active

  // openWindows() is ordered front to back
  const windows = await list.openWindows()
  return windows.find((window) => isCapturable(window, ownPid)) ?? null
}
