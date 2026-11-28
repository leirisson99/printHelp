import { useState } from 'react'
import type { Analysis } from '../../shared/preview'
import type { Shape, Size } from './annotations'
import { exportAnnotatedPng } from './exportImage'

export type AnalysisState =
  | { step: 'idle' }
  | { step: 'asking' }
  | { step: 'running' }
  | { step: 'done'; analysis: Analysis; sent: string }
  | { step: 'failed'; message: string }

export interface UseAnalysis {
  state: AnalysisState
  ask: () => void
  back: () => void
  send: (image: CanvasImageSource, size: Size, shapes: readonly Shape[]) => Promise<void>
  cancel: () => void
  /** True when the annotations changed after the image was sent. */
  isOutdated: (shapes: readonly Shape[]) => boolean
}

export function useAnalysis(): UseAnalysis {
  const [state, setState] = useState<AnalysisState>({ step: 'idle' })

  return {
    state,
    ask: () => setState({ step: 'asking' }),
    back: () => setState({ step: 'idle' }),

    async send(image, size, shapes) {
      setState({ step: 'running' })
      try {
        // Exactly what is on screen: pixelated areas never leave unpixelated
        const png = shapes.length > 0 ? await exportAnnotatedPng(image, size, shapes) : undefined
        const reply = await window.api.preview.analyze(png)
        if (reply.status === 'ok') {
          setState({ step: 'done', analysis: reply.analysis, sent: JSON.stringify(shapes) })
        } else if (reply.status === 'error') {
          setState({ step: 'failed', message: reply.message })
        } else setState({ step: 'idle' })
      } catch (error) {
        console.error(error)
        setState({ step: 'failed', message: 'Não foi possível analisar. Tente de novo.' })
      }
    },

    cancel() {
      window.api.preview.cancelAnalysis()
      setState({ step: 'idle' })
    },

    isOutdated: (shapes) => state.step === 'done' && state.sent !== JSON.stringify(shapes)
  }
}
