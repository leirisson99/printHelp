import type { AnalyzeReply } from '../../shared/preview'
import { checkAnnotatedImage } from '../annotatedImage'
import type { CaptureResult } from '../capture/types'
import { requestAnalysis, type Fetch } from './client'
import type { ServiceConfig } from './config'

export interface AnalysisSession {
  available: boolean
  /** `annotated` is the flattened image on screen, or undefined without annotations. */
  analyze: (annotated: unknown) => Promise<AnalyzeReply>
  cancel: () => void
}

/** Analysis of one preview: at most one request at a time. */
export function createAnalysisSession(
  capture: CaptureResult,
  original: Buffer,
  config: ServiceConfig | null,
  fetch: Fetch
): AnalysisSession {
  let running: AbortController | null = null

  return {
    available: config !== null,

    async analyze(annotated) {
      if (!config) return { status: 'error', message: 'A análise não está configurada.' }
      if (running) return { status: 'error', message: 'Já há uma análise em andamento.' }

      const controller = new AbortController()
      running = controller
      try {
        // An invalid image is an error: the original is never sent in its place
        const png = annotated === undefined ? original : checkAnnotatedImage(capture, annotated)
        return await requestAnalysis(config, png, controller.signal, fetch)
      } catch (error) {
        console.error('[analysis] Could not prepare the image', error)
        return { status: 'error', message: 'Não foi possível preparar a imagem. Nada foi enviado.' }
      } finally {
        if (running === controller) running = null
      }
    },

    cancel() {
      running?.abort()
      running = null
    }
  }
}
