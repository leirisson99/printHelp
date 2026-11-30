import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app, globalShortcut } from 'electron'
import {
  CAPTURE_AREA_SHORTCUT,
  parseCaptureArg,
  registerCaptureShortcut,
  runCaptureArg
} from './shortcuts'

vi.mock('electron', () => ({
  app: { on: vi.fn() },
  globalShortcut: { register: vi.fn(), unregisterAll: vi.fn() }
}))

describe('parseCaptureArg', () => {
  it.each([
    ['--capture', 'area'],
    ['--capture=area', 'area'],
    ['--capture=screen', 'screen'],
    ['--capture=window', 'window'],
    ['--capture=abc', null],
    ['--capture=', null]
  ])('reads %s as %s', (arg, mode) => {
    expect(parseCaptureArg(['electron', '.', arg])).toEqual({ mode, arg })
  })

  it('ignores command lines without the argument', () => {
    expect(parseCaptureArg(['electron', '.', '--captured'])).toBeNull()
  })
})

describe('runCaptureArg', () => {
  it('logs an unknown mode and does not capture', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const onCapture = vi.fn()

    runCaptureArg(['--capture=abc'], onCapture)

    expect(onCapture).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledOnce()
  })
})

describe('registerCaptureShortcut', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('captures an area when the shortcut is pressed', () => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.mocked(globalShortcut.register).mockReturnValue(true)
    const onCapture = vi.fn()

    registerCaptureShortcut(onCapture)
    vi.mocked(globalShortcut.register).mock.calls[0][1]()

    expect(globalShortcut.register).toHaveBeenCalledWith(
      CAPTURE_AREA_SHORTCUT,
      expect.any(Function)
    )
    expect(onCapture).toHaveBeenCalledWith('area')
  })

  it('warns when the registration fails', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.mocked(globalShortcut.register).mockReturnValue(false)

    registerCaptureShortcut(vi.fn())

    expect(warn).toHaveBeenCalledOnce()
  })

  it('releases the shortcut on quit', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    registerCaptureShortcut(vi.fn())
    const [event, listener] = vi.mocked(app.on).mock.calls[0] as unknown as [string, () => void]
    listener()

    expect(event).toBe('will-quit')
    expect(globalShortcut.unregisterAll).toHaveBeenCalled()
  })
})
