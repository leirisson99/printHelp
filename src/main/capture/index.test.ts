import { describe, expect, it } from 'vitest'
import { createCaptureProvider } from '.'

describe('createCaptureProvider', () => {
  it('uses the portal on Wayland', () => {
    expect(createCaptureProvider('linux', { XDG_SESSION_TYPE: 'wayland' }, '/tmp')?.name).toBe(
      'portal'
    )
  })

  it('has no provider for other environments yet', () => {
    expect(createCaptureProvider('linux', { XDG_SESSION_TYPE: 'x11' }, '/tmp')).toBeNull()
    expect(createCaptureProvider('win32', {}, '/tmp')).toBeNull()
  })
})
