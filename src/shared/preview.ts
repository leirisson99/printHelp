// Types shared by main, preload and renderer

export type PreviewAction = 'confirm' | 'retake' | 'cancel'

export interface PreviewData {
  imageDataUrl: string
  width: number
  height: number
}

export interface PreviewApi {
  getData: () => Promise<PreviewData>
  respond: (action: PreviewAction, copyToClipboard: boolean) => void
}

export const PREVIEW_DATA_CHANNEL = 'preview:data'
export const PREVIEW_RESPOND_CHANNEL = 'preview:respond'
