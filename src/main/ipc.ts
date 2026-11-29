import type { WebContents } from 'electron'
import {
  HOME_CAPTURE_CHANNEL,
  HOME_OPEN_CAPTURE_CHANNEL,
  HOME_OPEN_FOLDER_CHANNEL,
  HOME_REMOVE_KEY_CHANNEL,
  HOME_SET_KEY_CHANNEL,
  HOME_RESUME_CHANNEL,
  HOME_SET_API_CHANNEL,
  HOME_SET_SUPPORT_CHANNEL,
  HOME_STATE_CHANNEL,
  type HomeCaptureMode,
  type HomeState,
  type SetApiResult,
  type SetKeyResult
} from '../shared/home'
import { ATTACH_CANCEL_CHANNEL, ATTACH_SEND_CHANNEL, ATTACH_START_CHANNEL } from '../shared/attach'
import {
  WINDOW_CLOSE_CHANNEL,
  WINDOW_HOME_CHANNEL,
  WINDOW_MINIMIZE_CHANNEL
} from '../shared/window'
import {
  CHAT_COPY_SUMMARY_CHANNEL,
  CHAT_OPEN_VIDEO_CHANNEL,
  CHAT_RESET_CHANNEL,
  CHAT_SEND_CHANNEL,
  CHAT_SNAPSHOT_CHANNEL,
  CHAT_SUMMARY_CHANNEL
} from '../shared/chat'
import type { Attachments } from './chat/attachment'
import type { ChatHost } from './chat/host'
import { videoUrl } from './videoLink'
import {
  PREVIEW_ANALYZE_CHANNEL,
  PREVIEW_CANCEL_ANALYSIS_CHANNEL,
  PREVIEW_DATA_CHANNEL,
  PREVIEW_RESPOND_CHANNEL,
  PREVIEW_SAVE_IMAGE_CHANNEL,
  type PreviewAction,
  type PreviewData,
  type PreviewReply,
  type SaveImageResult
} from '../shared/preview'

const ACTIONS: readonly unknown[] = ['confirm', 'retake', 'cancel']

/** Handlers are scoped to one window, so no other renderer can reach them. */
export function registerPreviewHandlers(
  contents: WebContents,
  data: PreviewData,
  help: {
    analyze: (annotated: unknown, question: unknown) => Promise<PreviewReply>
    cancel: () => void
  },
  saveImage: (annotated: unknown) => Promise<SaveImageResult>,
  onRespond: (action: PreviewAction, copyToClipboard: boolean, annotatedImage: unknown) => void
): void {
  contents.ipc.handle(PREVIEW_DATA_CHANNEL, () => data)
  contents.ipc.handle(PREVIEW_ANALYZE_CHANNEL, (_, image: unknown, question: unknown) =>
    help.analyze(image, question)
  )
  contents.ipc.on(PREVIEW_CANCEL_ANALYSIS_CHANNEL, () => help.cancel())
  contents.ipc.handle(PREVIEW_SAVE_IMAGE_CHANNEL, (_, image: unknown) => saveImage(image))
  contents.ipc.on(PREVIEW_RESPOND_CHANNEL, (_, action: unknown, copy: unknown, image: unknown) => {
    if (ACTIONS.includes(action)) onRespond(action as PreviewAction, copy === true, image)
  })
}

export function registerChatHandlers(
  contents: WebContents,
  chat: ChatHost,
  copyText: (text: string) => Promise<void>,
  openExternal: (url: string) => Promise<void>
): void {
  contents.ipc.handle(CHAT_OPEN_VIDEO_CHANNEL, async (_, value: unknown) => {
    // Checked here: the renderer cannot open any other address
    const url = videoUrl(value)
    if (!url) return false
    try {
      await openExternal(url)
      return true
    } catch (error) {
      console.error('[chat] Could not open the video', (error as Error).name)
      return false
    }
  })
  contents.ipc.handle(CHAT_SUMMARY_CHANNEL, () => chat.summary(new Date()))
  contents.ipc.handle(CHAT_COPY_SUMMARY_CHANNEL, async () => {
    // Built here, so only the summary can be written to the clipboard
    const summary = chat.summary(new Date())
    if (!summary) return false
    try {
      await copyText(summary)
      return true
    } catch (error) {
      console.error('[chat] Could not copy the summary', error)
      return false
    }
  })
  contents.ipc.handle(CHAT_SNAPSHOT_CHANNEL, () => chat.snapshot())
  contents.ipc.handle(CHAT_SEND_CHANNEL, (_, text: unknown) => chat.send(text))
}

export function registerChatReset(contents: WebContents, reset: () => void): void {
  contents.ipc.handle(CHAT_RESET_CHANNEL, () => reset())
}

const CAPTURE_MODES: readonly unknown[] = ['area', 'screen', 'window']

export function registerHomeHandlers(
  contents: WebContents,
  actions: {
    state: () => Promise<HomeState>
    capture: (mode: HomeCaptureMode) => void
    openCapture: (id: string) => Promise<void>
    openFolder: () => Promise<void>
    resume: () => void
    setSupportEnabled: (enabled: boolean) => boolean
    setApi: (url: string, port: string) => SetApiResult
    setModelKey: (key: string) => SetKeyResult
    removeModelKey: () => boolean
  }
): void {
  const report = (error: unknown): void => console.error('[home] Action failed', error)

  contents.ipc.handle(HOME_STATE_CHANNEL, () => actions.state())
  contents.ipc.on(HOME_CAPTURE_CHANNEL, (_, mode: unknown) => {
    if (CAPTURE_MODES.includes(mode)) actions.capture(mode as HomeCaptureMode)
  })
  contents.ipc.on(HOME_OPEN_CAPTURE_CHANNEL, (_, id: unknown) => {
    if (typeof id === 'string') actions.openCapture(id).catch(report)
  })
  contents.ipc.on(HOME_RESUME_CHANNEL, () => actions.resume())
  contents.ipc.handle(HOME_SET_API_CHANNEL, (_, url: unknown, port: unknown) =>
    typeof url === 'string' && typeof port === 'string'
      ? actions.setApi(url, port)
      : { status: 'failed' }
  )
  contents.ipc.handle(HOME_SET_KEY_CHANNEL, (_, key: unknown) =>
    typeof key === 'string' ? actions.setModelKey(key) : { status: 'error', message: '' }
  )
  contents.ipc.handle(HOME_REMOVE_KEY_CHANNEL, () => actions.removeModelKey())
  contents.ipc.handle(HOME_SET_SUPPORT_CHANNEL, (_, enabled: unknown) =>
    typeof enabled === 'boolean' ? actions.setSupportEnabled(enabled) : false
  )
  contents.ipc.on(HOME_OPEN_FOLDER_CHANNEL, () => {
    actions.openFolder().catch(report)
  })
}

export function registerWindowControls(
  contents: WebContents,
  controls: { minimize: () => void; close: () => void; openHome?: () => void }
): void {
  contents.ipc.on(WINDOW_MINIMIZE_CHANNEL, () => controls.minimize())
  contents.ipc.on(WINDOW_CLOSE_CHANNEL, () => controls.close())
  contents.ipc.on(WINDOW_HOME_CHANNEL, () => controls.openHome?.())
}

export function registerAttachHandlers(contents: WebContents, attachments: Attachments): void {
  contents.ipc.handle(ATTACH_START_CHANNEL, () => attachments.start())
  contents.ipc.handle(ATTACH_SEND_CHANNEL, (_, image: unknown) => attachments.send(image))
  contents.ipc.on(ATTACH_CANCEL_CHANNEL, () => attachments.cancel())
}
