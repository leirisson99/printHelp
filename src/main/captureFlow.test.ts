import { describe, expect, it, vi } from 'vitest'
import { CaptureError } from './capture/errors'
import type { CaptureResult } from './capture/types'
import { createCaptureFlow, type CaptureFlowDeps } from './captureFlow'

const capture = { id: 'a' } as CaptureResult

function setup(overrides: Partial<CaptureFlowDeps> = {}): CaptureFlowDeps {
  return {
    capture: vi.fn(async () => capture),
    preview: vi.fn(async () => 'confirm' as const),
    focusPreview: vi.fn(),
    save: vi.fn(async () => {}),
    discard: vi.fn(async () => {}),
    reportError: vi.fn(),
    ...overrides
  }
}

describe('createCaptureFlow', () => {
  it('saves on confirm', async () => {
    const deps = setup()
    await createCaptureFlow(deps)('area')

    expect(deps.save).toHaveBeenCalledWith(capture)
    expect(deps.discard).not.toHaveBeenCalled()
  })

  it('discards on cancel', async () => {
    const deps = setup({ preview: vi.fn(async () => 'cancel' as const) })
    await createCaptureFlow(deps)('area')

    expect(deps.discard).toHaveBeenCalledOnce()
    expect(deps.save).not.toHaveBeenCalled()
  })

  it('discards and captures again in the same mode on retake', async () => {
    const preview = vi.fn().mockResolvedValueOnce('retake').mockResolvedValueOnce('confirm')
    const deps = setup({ preview })
    await createCaptureFlow(deps)('screen')

    expect(vi.mocked(deps.capture).mock.calls).toEqual([['screen'], ['screen']])
    expect(deps.discard).toHaveBeenCalledOnce()
    expect(deps.save).toHaveBeenCalledOnce()
  })

  it('does nothing when the selection is cancelled', async () => {
    const deps = setup({ capture: vi.fn(async () => null) })
    await createCaptureFlow(deps)('area')

    expect(deps.preview).not.toHaveBeenCalled()
    expect(deps.reportError).not.toHaveBeenCalled()
  })

  it('reports a capture failure and accepts a new request', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const failing = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValue(null)
    const deps = setup({ capture: failing })
    const run = createCaptureFlow(deps)
    await run('area')
    await run('area')

    expect(deps.reportError).toHaveBeenCalledExactlyOnceWith('Não foi possível capturar a tela.')
    expect(failing).toHaveBeenCalledTimes(2)
  })

  it('shows the message of a capture error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const deps = setup({ capture: vi.fn().mockRejectedValue(new CaptureError('Sem janela.')) })
    await createCaptureFlow(deps)('window')

    expect(deps.reportError).toHaveBeenCalledWith('Sem janela.')
  })

  it('discards the temporary file when saving fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const deps = setup({ save: vi.fn().mockRejectedValue(new Error('disk full')) })
    await createCaptureFlow(deps)('area')

    expect(deps.reportError).toHaveBeenCalledWith('Não foi possível salvar a captura.')
    expect(deps.discard).toHaveBeenCalledWith(capture)
  })

  it('only focuses the preview when a flow is already running', async () => {
    const deps = setup({ capture: vi.fn(() => new Promise<null>(() => {})) })
    const run = createCaptureFlow(deps)
    void run('area')
    await run('area')

    expect(deps.capture).toHaveBeenCalledOnce()
    expect(deps.focusPreview).toHaveBeenCalledOnce()
  })
})
