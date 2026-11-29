import { contextBridge, ipcRenderer } from 'electron'
import {
  HOME_CAPTURE_CHANNEL,
  HOME_CHANGED_CHANNEL,
  HOME_OPEN_CAPTURE_CHANNEL,
  HOME_OPEN_FOLDER_CHANNEL,
  HOME_REMOVE_KEY_CHANNEL,
  HOME_SET_KEY_CHANNEL,
  HOME_RESUME_CHANNEL,
  HOME_SET_API_CHANNEL,
  HOME_SET_SUPPORT_CHANNEL,
  HOME_STATE_CHANNEL,
  type HomeApi
} from '../shared/home'
import {
  ATTACH_CANCEL_CHANNEL,
  ATTACH_SEND_CHANNEL,
  ATTACH_START_CHANNEL,
  type AttachApi
} from '../shared/attach'
import {
  WINDOW_CLOSE_CHANNEL,
  WINDOW_HOME_CHANNEL,
  WINDOW_MINIMIZE_CHANNEL,
  type WindowApi
} from '../shared/window'
import {
  CHAT_COPY_SUMMARY_CHANNEL,
  CHAT_OPEN_VIDEO_CHANNEL,
  CHAT_PARTIAL_CHANNEL,
  CHAT_RESET_CHANNEL,
  CHAT_STAGE_CHANNEL,
  CHAT_SEND_CHANNEL,
  CHAT_SNAPSHOT_CHANNEL,
  CHAT_SUMMARY_CHANNEL,
  CHAT_SUPPORT_CHANGED_CHANNEL,
  type ChatApi
} from '../shared/chat'
import {
  PREVIEW_ANALYZE_CHANNEL,
  PREVIEW_CANCEL_ANALYSIS_CHANNEL,
  PREVIEW_DATA_CHANNEL,
  PREVIEW_RESPOND_CHANNEL,
  PREVIEW_SAVE_IMAGE_CHANNEL,
  type PreviewApi
} from '../shared/preview'

// Only what the renderer needs is exposed here
const preview: PreviewApi = {
  getData: () => ipcRenderer.invoke(PREVIEW_DATA_CHANNEL),
  analyze: (annotatedPng, question) =>
    ipcRenderer.invoke(PREVIEW_ANALYZE_CHANNEL, annotatedPng, question),
  cancelAnalysis: () => ipcRenderer.send(PREVIEW_CANCEL_ANALYSIS_CHANNEL),
  saveImage: (annotatedPng) => ipcRenderer.invoke(PREVIEW_SAVE_IMAGE_CHANNEL, annotatedPng),
  respond: (action, copyToClipboard, annotatedPng) =>
    ipcRenderer.send(PREVIEW_RESPOND_CHANNEL, action, copyToClipboard, annotatedPng)
}

const chat: ChatApi = {
  getSnapshot: () => ipcRenderer.invoke(CHAT_SNAPSHOT_CHANNEL),
  send: (text) => ipcRenderer.invoke(CHAT_SEND_CHANNEL, text),
  onSupportChanged: (listener) => {
    const handler = (_: unknown, enabled: boolean): void => listener(enabled)
    ipcRenderer.on(CHAT_SUPPORT_CHANGED_CHANNEL, handler)
    return () => ipcRenderer.removeListener(CHAT_SUPPORT_CHANGED_CHANNEL, handler)
  },
  getSummary: () => ipcRenderer.invoke(CHAT_SUMMARY_CHANNEL),
  copySummary: () => ipcRenderer.invoke(CHAT_COPY_SUMMARY_CHANNEL),
  openVideo: (url) => ipcRenderer.invoke(CHAT_OPEN_VIDEO_CHANNEL, url),
  onStage: (listener) => {
    const handler = (_: unknown, stage: string): void => listener(stage)
    ipcRenderer.on(CHAT_STAGE_CHANNEL, handler)
    return () => ipcRenderer.removeListener(CHAT_STAGE_CHANNEL, handler)
  },
  onPartial: (listener) => {
    const handler = (_: unknown, text: string): void => listener(text)
    ipcRenderer.on(CHAT_PARTIAL_CHANNEL, handler)
    return () => ipcRenderer.removeListener(CHAT_PARTIAL_CHANNEL, handler)
  },
  reset: () => ipcRenderer.invoke(CHAT_RESET_CHANNEL)
}

const home: HomeApi = {
  getState: () => ipcRenderer.invoke(HOME_STATE_CHANNEL),
  capture: (mode) => ipcRenderer.send(HOME_CAPTURE_CHANNEL, mode),
  openCapture: (id) => ipcRenderer.send(HOME_OPEN_CAPTURE_CHANNEL, id),
  openCapturesFolder: () => ipcRenderer.send(HOME_OPEN_FOLDER_CHANNEL),
  resumeCapture: () => ipcRenderer.send(HOME_RESUME_CHANNEL),
  setApi: (url, port) => ipcRenderer.invoke(HOME_SET_API_CHANNEL, url, port),
  setModelKey: (key) => ipcRenderer.invoke(HOME_SET_KEY_CHANNEL, key),
  removeModelKey: () => ipcRenderer.invoke(HOME_REMOVE_KEY_CHANNEL),
  setSupportEnabled: (enabled) => ipcRenderer.invoke(HOME_SET_SUPPORT_CHANNEL, enabled),
  onChanged: (listener) => {
    const handler = (): void => listener()
    ipcRenderer.on(HOME_CHANGED_CHANNEL, handler)
    return () => ipcRenderer.removeListener(HOME_CHANGED_CHANNEL, handler)
  }
}

const windowControls: WindowApi = {
  minimize: () => ipcRenderer.send(WINDOW_MINIMIZE_CHANNEL),
  close: () => ipcRenderer.send(WINDOW_CLOSE_CHANNEL),
  openHome: () => ipcRenderer.send(WINDOW_HOME_CHANNEL)
}

const attach: AttachApi = {
  start: () => ipcRenderer.invoke(ATTACH_START_CHANNEL),
  send: (annotatedPng) => ipcRenderer.invoke(ATTACH_SEND_CHANNEL, annotatedPng),
  cancel: () => ipcRenderer.send(ATTACH_CANCEL_CHANNEL)
}

// The main process side only answers the window it was registered for
contextBridge.exposeInMainWorld('api', { preview, chat, attach, home, window: windowControls })
