import type { PreviewAction } from '../shared/preview'
import { CaptureError } from './capture/errors'
import type { CaptureMode, CaptureResult } from './capture/types'

export interface CaptureFlowDeps {
  capture: (mode: CaptureMode) => Promise<CaptureResult | null>
  preview: (capture: CaptureResult) => Promise<PreviewAction>
  focusPreview: () => void
  save: (capture: CaptureResult) => Promise<unknown>
  discard: (capture: CaptureResult) => Promise<void>
  reportError: (message: string) => void
}

/**
 * Capture → preview → save or discard. Only one flow runs at a time:
 * a new request while one is open just brings the preview to the front.
 */
export function createCaptureFlow(deps: CaptureFlowDeps): (mode: CaptureMode) => Promise<void> {
  let running = false

  return async (mode) => {
    if (running) {
      deps.focusPreview()
      return
    }
    running = true

    let pending: CaptureResult | null = null
    let failure = 'Não foi possível capturar a tela.'
    try {
      for (;;) {
        failure = 'Não foi possível capturar a tela.'
        pending = await deps.capture(mode)
        if (!pending) return

        const action = await deps.preview(pending)
        if (action === 'confirm') {
          failure = 'Não foi possível salvar a captura.'
          await deps.save(pending)
          pending = null
          return
        }

        await deps.discard(pending)
        pending = null
        if (action === 'cancel') return
      }
    } catch (error) {
      console.error('[capture] Capture flow failed', error)
      deps.reportError(error instanceof CaptureError ? error.message : failure)
      if (pending) await deps.discard(pending)
    } finally {
      running = false
    }
  }
}
