import type { StoredAnalysis } from './analysis/types'
import { CaptureError } from './capture/errors'
import type { CaptureMode, CaptureResult } from './capture/types'
import type { PreviewResult } from './windows/preview'

export interface CaptureFlowDeps {
  capture: (mode: CaptureMode) => Promise<CaptureResult | null>
  preview: (capture: CaptureResult) => Promise<PreviewResult>
  focusPreview: () => void
  save: (capture: CaptureResult) => Promise<unknown>
  discard: (capture: CaptureResult) => Promise<void>
  saveAnalysis: (id: string, analysis: StoredAnalysis) => Promise<void>
  reportError: (message: string) => void
  /** Called once when a flow ends, whatever its outcome. */
  finished?: () => void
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

        const { action, analysis } = await deps.preview(pending)
        if (action === 'confirm') {
          failure = 'Não foi possível salvar a captura.'
          await deps.save(pending)
          const { id } = pending
          pending = null
          // The capture is already saved: a failure here only loses the analysis
          if (analysis) {
            await deps.saveAnalysis(id, analysis).catch((error) => {
              console.error('[capture] Could not save the analysis', error)
              deps.reportError('A captura foi salva, mas a análise não.')
            })
          }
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
      deps.finished?.()
    }
  }
}
