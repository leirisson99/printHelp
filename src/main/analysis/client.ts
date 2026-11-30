import type { Analysis, AnalyzeReply } from '../../shared/preview'
import type { ServiceConfig } from './config'

export const ANALYSIS_TIMEOUT_MS = 60_000

/** The reply for the window, plus the model used, which only the main process keeps. */
export type ServiceReply = AnalyzeReply & { model?: string }

export type Fetch = (url: string, init: RequestInit) => Promise<Response>

const MESSAGES: Record<number, string> = {
  401: 'A credencial foi recusada. Confira a chave ou o serviço.',
  413: 'A imagem é grande demais para ser analisada.',
  422: 'Não foi possível analisar esta imagem.',
  429: 'Muitos pedidos. Aguarde um momento e tente de novo.',
  503: 'O serviço de análise está ocupado. Tente de novo.',
  504: 'A análise demorou demais. Tente de novo.'
}

const failure = (message: string): AnalyzeReply => ({ status: 'error', message })

function isAnalysis(value: unknown): value is Analysis {
  const analysis = value as Analysis | null
  if (typeof analysis?.tela !== 'string' || typeof analysis.contexto !== 'string') return false
  const { erro } = analysis
  if (erro === null) return true
  return (
    typeof erro?.mensagem === 'string' && (erro.codigo === null || typeof erro.codigo === 'string')
  )
}

/** Sends the image to the company service. `signal` is how the user cancels. */
export async function requestAnalysis(
  config: ServiceConfig,
  png: Buffer,
  signal: AbortSignal,
  fetch: Fetch,
  timeoutMs = ANALYSIS_TIMEOUT_MS
): Promise<ServiceReply> {
  const timeout = AbortSignal.timeout(timeoutMs)
  try {
    const response = await fetch(new URL('v1/analyses', `${config.url}/`).href, {
      method: 'POST',
      headers: { authorization: `Bearer ${config.token}`, 'content-type': 'image/png' },
      body: new Uint8Array(png),
      // A redirect could take the image and the credential somewhere else
      redirect: 'error',
      signal: AbortSignal.any([signal, timeout])
    })
    if (!response.ok) {
      console.error(`[analysis] Service answered with status ${response.status}`)
      return failure(MESSAGES[response.status] ?? 'O serviço de análise falhou. Tente de novo.')
    }

    const body = (await response.json()) as { analysis?: unknown; model?: unknown }
    if (!isAnalysis(body.analysis)) return failure('O serviço respondeu em um formato inválido.')
    const model = typeof body.model === 'string' ? body.model : 'unknown'
    return { status: 'ok', analysis: body.analysis, model }
  } catch (error) {
    if (signal.aborted) return { status: 'cancelled' }
    if (timeout.aborted) return failure('A análise demorou demais. Tente de novo.')
    console.error('[analysis] Request failed', (error as Error).name)
    return failure('Não foi possível falar com o serviço de análise. Verifique a conexão.')
  }
}
