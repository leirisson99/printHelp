import { describe, expect, it, vi } from 'vitest'
import { createCaptureProvider } from '.'

vi.mock('electron', () => ({}))

describe('createCaptureProvider', () => {
  it.each([
    ['win32', undefined, 'desktop-capturer'],
    ['linux', 'x11', 'desktop-capturer'],
    ['linux', 'wayland', 'portal']
  ] as const)('on %s (%s) uses %s', (platform, session, name) => {
    expect(createCaptureProvider(platform, { XDG_SESSION_TYPE: session }, '/tmp')?.name).toBe(name)
  })

  it('has no provider for unsupported environments', () => {
    expect(createCaptureProvider('linux', { XDG_SESSION_TYPE: 'tty' }, '/tmp')).toBeNull()
    expect(createCaptureProvider('darwin', {}, '/tmp')).toBeNull()
  })
})
