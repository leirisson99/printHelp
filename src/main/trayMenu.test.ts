import { describe, expect, it } from 'vitest'
import { captureMenuItems, formatWhen, lastCaptureLabel } from './trayMenu'

describe('captureMenuItems', () => {
  it('has no separate window item on Wayland', () => {
    expect(captureMenuItems(true).map((item) => item.mode)).toEqual(['area', 'screen'])
  })

  it('offers the three modes elsewhere, with the shortcut on the area one', () => {
    const items = captureMenuItems(false)

    expect(items.map((item) => item.mode)).toEqual(['area', 'window', 'screen'])
    expect(items.filter((item) => item.hasShortcut).map((item) => item.mode)).toEqual(['area'])
  })
})

// Local times, so the result does not depend on the time zone
const now = new Date(2026, 10, 28, 23, 0)
const at = (day: number): string => new Date(2026, 10, day, 21, 42).toISOString()

describe('formatWhen', () => {
  it('names today and yesterday', () => {
    expect(formatWhen(at(28), now)).toBe('Hoje, 21:42')
    expect(formatWhen(at(27), now)).toBe('Ontem, 21:42')
    expect(formatWhen(at(20), now)).toBe('20/11/2026, 21:42')
  })
})

describe('lastCaptureLabel', () => {
  const capture = { mode: 'screen' as const, capturedAt: at(28) }

  it('uses the analyzed screen name, shortened and without mnemonics', () => {
    expect(lastCaptureLabel(capture, 'Cadastro & clientes', now)).toBe(
      'Cadastro && clientes · Hoje, 21:42'
    )
    expect(lastCaptureLabel(capture, 'a'.repeat(80), now)).toBe(`${'a'.repeat(35)}… · Hoje, 21:42`)
  })

  it('falls back to the kind of capture', () => {
    expect(lastCaptureLabel(capture, null, now)).toBe('Tela inteira · Hoje, 21:42')
  })
})
