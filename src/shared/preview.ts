// Types shared by main, preload and renderer

export type PreviewAction = 'confirm' | 'retake' | 'cancel'

export interface PreviewData {
  imageDataUrl: string
  width: number
  height: number
  /** False when there is no analysis service configured. */
  analysisAvailable: boolean
}

export interface Analysis {
  tela: string
  erro: { mensagem: string; codigo: string | null } | null
  contexto: string
}

export type AnalyzeReply =
  | { status: 'ok'; analysis: Analysis }
  | { status: 'error'; message: string }
  | { status: 'cancelled' }

export interface PreviewApi {
  getData: () => Promise<PreviewData>
  /** Sends the image out of the computer: only call it after the user agrees. */
  analyze: (annotatedPng?: Uint8Array) => Promise<AnalyzeReply>
  cancelAnalysis: () => void
  /** `annotatedPng` is only sent on confirm, when there are annotations. */
  respond: (action: PreviewAction, copyToClipboard: boolean, annotatedPng?: Uint8Array) => void
}

export const PREVIEW_DATA_CHANNEL = 'preview:data'
export const PREVIEW_RESPOND_CHANNEL = 'preview:respond'
export const PREVIEW_ANALYZE_CHANNEL = 'preview:analyze'
export const PREVIEW_CANCEL_ANALYSIS_CHANNEL = 'preview:cancel-analysis'
