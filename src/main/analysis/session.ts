import { createHash } from 'crypto'
import type { AnalyzeReply } from '../../shared/preview'
import { checkAnnotatedImage } from '../annotatedImage'
import type { CaptureResult } from '../capture/types'
import { requestAnalysis, type Fetch } from './client'
import type { ServiceConfig } from './config'
import type { StoredAnalysis } from './types'

const hash = (png: Buffer): string => createHash('sha256').update(png).digest('hex')

export interface AnalysisSession {
  available: boolean
  /** `annotated` is the flattened image on screen, or undefined without annotations. */
  analyze: (annotated: unknown) => Promise<AnalyzeReply>
  cancel: () => void
  /** The last analysis, only if it was made on exactly this image. */
  resultFor: (png: Buffer) => StoredAnalysis | null
  latest: () => StoredAnalysis | null
}

/** Analysis of one preview: at most one request at a time. */
export function createAnalysisSession(
  capture: CaptureResult,
  original: Buffer,
  config: ServiceConfig | null,
  fetch: Fetch
): AnalysisSession {
  let running: AbortController | null = null
  let last: { image: string; stored: StoredAnalysis } | null = null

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
        const { model, ...reply } = await requestAnalysis(config, png, controller.signal, fetch)
        // A cancelled request is not kept, even if the answer had already arrived
        if (reply.status === 'ok' && !controller.signal.aborted) {
          const stored = {
            analysis: reply.analysis,
            model: model ?? 'unknown',
            analyzedAt: new Date().toISOString()
          }
          last = { image: hash(png), stored }
        }
        return reply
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
    },

    latest: () => last?.stored ?? null,

    resultFor(png) {
      return last && last.image === hash(png) ? last.stored : null
    }
  }
}
