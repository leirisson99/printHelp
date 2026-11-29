// Types shared by main, preload and renderer

export type PreviewAction = 'confirm' | 'retake' | 'cancel'

/** Metadata shown before annotating. */
export interface CaptureInfo {
  mode: 'area' | 'screen' | 'window'
  capturedAt: string
  sessionType: 'windows' | 'x11' | 'wayland'
  windowTitle: string | null
}

export interface PreviewData {
  info: CaptureInfo
  imageDataUrl: string
  width: number
  height: number
  /** False when there is neither an own API nor an analysis service. */
  analysisAvailable: boolean
  /** Where questions and images go when there is an own API; null to use the service. */
  apiAddress: string | null
  /** The model is called from this computer, with the user's OpenRouter key. */
  ownKey: boolean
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

/** What the window receives. The own API gives no reading of the screen. */
export type PreviewReply =
  | { status: 'ok'; analysis: Analysis | null }
  | { status: 'error'; message: string }
  | { status: 'cancelled' }

export type SaveImageResult =
  { status: 'saved'; path: string } | { status: 'cancelled' } | { status: 'error'; message: string }

export interface PreviewApi {
  getData: () => Promise<PreviewData>
  /** Sends the image out of the computer: only call it after the user agrees. */
  analyze: (annotatedPng?: Uint8Array, question?: string) => Promise<PreviewReply>
  cancelAnalysis: () => void
  /** Saves a copy where the user chooses; the preview stays open. */
  saveImage: (annotatedPng?: Uint8Array) => Promise<SaveImageResult>
  /** `annotatedPng` is only sent on confirm, when there are annotations. */
  respond: (action: PreviewAction, copyToClipboard: boolean, annotatedPng?: Uint8Array) => void
}

export const PREVIEW_DATA_CHANNEL = 'preview:data'
export const PREVIEW_RESPOND_CHANNEL = 'preview:respond'
export const PREVIEW_ANALYZE_CHANNEL = 'preview:analyze'
export const PREVIEW_CANCEL_ANALYSIS_CHANNEL = 'preview:cancel-analysis'
export const PREVIEW_SAVE_IMAGE_CHANNEL = 'preview:save-image'
