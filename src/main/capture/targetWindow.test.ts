import { describe, expect, it } from 'vitest'
import { findTargetWindow, type SystemWindow } from './targetWindow'

const OWN_PID = 1

function window(title: string, processId = 2): SystemWindow {
  return {
    id: processId,
    title,
    owner: { name: title, processId },
    bounds: { x: 0, y: 0, width: 800, height: 600 }
  }
}

function list(
  active: SystemWindow | undefined,
  open: SystemWindow[] = []
): Parameters<typeof findTargetWindow>[0] {
  return { activeWindow: async () => active, openWindows: async () => open }
}

describe('findTargetWindow', () => {
  it('returns the active window', async () => {
    expect((await findTargetWindow(list(window('Editor')), OWN_PID))?.title).toBe('Editor')
  })

  it.each([
    ['the taskbar', window('')],
    ['the desktop', window('Program Manager')],
    ['the app itself', window('PrintHelp', OWN_PID)]
  ])('skips %s and takes the frontmost other window', async (_, active) => {
    const target = await findTargetWindow(
      list(active, [active, window('Front'), window('Back')]),
      OWN_PID
    )

    expect(target?.title).toBe('Front')
  })

  it('returns null when there is no window to capture', async () => {
    expect(await findTargetWindow(list(undefined, [window('')]), OWN_PID)).toBeNull()
  })
})
