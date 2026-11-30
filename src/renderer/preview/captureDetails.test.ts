import { describe, expect, it } from 'vitest'
import { captureDetails } from './captureDetails'

const info = {
  mode: 'area' as const,
  capturedAt: new Date(2026, 10, 27, 21, 42).toISOString(),
  sessionType: 'wayland' as const,
  windowTitle: null
}

describe('captureDetails', () => {
  it('describes a Wayland capture', () => {
    expect(captureDetails(info, { width: 1184, height: 642 }).map((row) => row.value)).toEqual([
      'Área selecionada',
      '1184 × 642',
      '27/11/2026 21:42',
      'Portal GNOME (Wayland)',
      'Não disponível no Wayland'
    ])
  })

  it('shows the window title when the system gives it', () => {
    const rows = captureDetails(
      { ...info, mode: 'window', sessionType: 'windows', windowTitle: 'Editor' },
      { width: 10, height: 10 }
    )

    expect(rows.at(-1)).toEqual({ label: 'Janela', value: 'Editor', missing: false })
  })
})
