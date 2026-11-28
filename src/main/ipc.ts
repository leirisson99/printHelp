import type { WebContents } from 'electron'
import type { AnalysisSession } from './analysis/session'
import {
  PREVIEW_ANALYZE_CHANNEL,
  PREVIEW_CANCEL_ANALYSIS_CHANNEL,
  PREVIEW_DATA_CHANNEL,
  PREVIEW_RESPOND_CHANNEL,
  type PreviewAction,
  type PreviewData
} from '../shared/preview'

const ACTIONS: readonly unknown[] = ['confirm', 'retake', 'cancel']

/** Handlers are scoped to one window, so no other renderer can reach them. */
export function registerPreviewHandlers(
  contents: WebContents,
  data: PreviewData,
  analysis: AnalysisSession,
  onRespond: (action: PreviewAction, copyToClipboard: boolean, annotatedImage: unknown) => void
): void {
  contents.ipc.handle(PREVIEW_DATA_CHANNEL, () => data)
  contents.ipc.handle(PREVIEW_ANALYZE_CHANNEL, (_, image: unknown) => analysis.analyze(image))
  contents.ipc.on(PREVIEW_CANCEL_ANALYSIS_CHANNEL, () => analysis.cancel())
  contents.ipc.on(PREVIEW_RESPOND_CHANNEL, (_, action: unknown, copy: unknown, image: unknown) => {
    if (ACTIONS.includes(action)) onRespond(action as PreviewAction, copy === true, image)
  })
}
