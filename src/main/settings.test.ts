import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSettings } from './settings'

let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'settings-'))
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('createSettings', () => {
  it('is off without a saved preference', () => {
    expect(createSettings(dir).supportEnabled()).toBe(false)
    expect(console.error).not.toHaveBeenCalled()
  })

  it('keeps the choice for the next start and tells the listeners', () => {
    const settings = createSettings(dir)
    const listener = vi.fn()
    const stop = settings.onChange(listener)

    expect(settings.setSupportEnabled(true)).toBe(true)
    expect(createSettings(dir).supportEnabled()).toBe(true)

    stop()
    settings.setSupportEnabled(false)
    expect(listener.mock.calls).toEqual([[true]])
    expect(createSettings(dir).supportEnabled()).toBe(false)
  })

  it.each(['{', 'null', '{"supportEnabled":"sim"}'])('is off and logs for %s', (content) => {
    writeFileSync(join(dir, 'settings.json'), content)

    expect(createSettings(dir).supportEnabled()).toBe(false)
    expect(console.error).toHaveBeenCalled()
  })

  it('keeps the previous value when it cannot save', () => {
    const settings = createSettings(join(dir, 'missing'))
    const listener = vi.fn()
    settings.onChange(listener)

    expect(settings.setSupportEnabled(true)).toBe(false)
    expect(settings.supportEnabled()).toBe(false)
    expect(listener).not.toHaveBeenCalled()
  })
})
