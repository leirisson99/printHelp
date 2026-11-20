// Types shared by main, preload and renderer

export type PreviewAction = 'confirm' | 'retake' | 'cancel'

export interface PreviewData {
  imageDataUrl: string
  width: number
  height: number
}

export interface PreviewApi {
  getData: () => Promise<PreviewData>
  /** `annotatedPng` is only sent on confirm, when there are annotations. */
  respond: (action: PreviewAction, copyToClipboard: boolean, annotatedPng?: Uint8Array) => void
}

export const PREVIEW_DATA_CHANNEL = 'preview:data'
export const PREVIEW_RESPOND_CHANNEL = 'preview:respond'
