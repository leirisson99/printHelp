// Types shared by main, preload and renderer

export type HomeCaptureMode = 'area' | 'screen' | 'window'

export interface RecentCapture {
  id: string
  title: string
  meta: string
  thumbnailDataUrl: string
}

export interface HomeState {
  isWayland: boolean
  shortcut: string
  /** Capture buttons available in this environment. */
  modes: { mode: HomeCaptureMode; label: string; hasShortcut: boolean }[]
  /** Newest first. */
  recent: RecentCapture[]
  helpConfigured: boolean
  /** True while a capture window is open. */
  captureInProgress: boolean
  capturesFolder: string
  /** Support handoff in the chat. */
  supportEnabled: boolean
  /** Own API, as saved. Empty strings when there is none. */
  api: { url: string; port: string }
  /** The address in use, or null when the company service answers. */
  apiAddress: string | null
  /** An OpenRouter key is saved. The key itself never leaves the main process. */
  hasModelKey: boolean
}

export type SetKeyResult = { status: 'ok' } | { status: 'error'; message: string }

export type SetApiResult =
  { status: 'ok' } | { status: 'invalid'; message: string } | { status: 'failed' }

export interface HomeApi {
  getState: () => Promise<HomeState>
  capture: (mode: HomeCaptureMode) => void
  openCapture: (id: string) => void
  openCapturesFolder: () => void
  /** Returns to the capture window that is open. */
  resumeCapture: () => void
  /** An empty URL goes back to the company service. */
  setApi: (url: string, port: string) => Promise<SetApiResult>
  /** Saves the OpenRouter key, encrypted. */
  setModelKey: (key: string) => Promise<SetKeyResult>
  /** False when it could not be deleted. */
  removeModelKey: () => Promise<boolean>
  /** False when it could not be saved. */
  setSupportEnabled: (enabled: boolean) => Promise<boolean>
  /** Called when the list of captures or a setting changes. */
  onChanged: (listener: () => void) => () => void
}

export const HOME_STATE_CHANNEL = 'home:state'
export const HOME_CAPTURE_CHANNEL = 'home:capture'
export const HOME_OPEN_CAPTURE_CHANNEL = 'home:open-capture'
export const HOME_OPEN_FOLDER_CHANNEL = 'home:open-folder'
export const HOME_CHANGED_CHANNEL = 'home:changed'
export const HOME_RESUME_CHANNEL = 'home:resume'
export const HOME_SET_SUPPORT_CHANNEL = 'home:set-support'
export const HOME_SET_API_CHANNEL = 'home:set-api'
export const HOME_SET_KEY_CHANNEL = 'home:set-key'
export const HOME_REMOVE_KEY_CHANNEL = 'home:remove-key'
