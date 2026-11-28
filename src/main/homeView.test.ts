import { describe, expect, it } from 'vitest'
import type { CaptureResult } from './capture/types'
import { captureButtons, describeCapture } from './homeView'

const now = new Date(2026, 10, 28, 23, 0)
const capture = {
  id: 'a',
  metadata: {
    mode: 'area',
    capturedAt: new Date(2026, 10, 28, 21, 42).toISOString(),
    width: 1184,
    height: 642
  }
} as CaptureResult

describe('describeCapture', () => {
  it('shows what was identified, when, the mode and the size', () => {
    expect(describeCapture(capture, 'Cadastro de cliente', now)).toEqual({
      id: 'a',
      title: 'Cadastro de cliente',
      meta: 'Hoje, 21:42 · Área · 1184×642'
    })
    expect(describeCapture(capture, null, now).title).toBe('Captura sem análise')
  })
})

describe('captureButtons', () => {
  it('merges area and window on Wayland', () => {
    expect(captureButtons(true).map((item) => item.label)).toEqual([
      'Área ou janela',
      'Tela inteira'
    ])
    expect(captureButtons(false).map((item) => item.label)).toEqual([
      'Área selecionada',
      'Janela ativa',
      'Tela inteira'
    ])
  })
})
