import { contextBridge, ipcRenderer } from 'electron'
import {
  PREVIEW_ANALYZE_CHANNEL,
  PREVIEW_CANCEL_ANALYSIS_CHANNEL,
  PREVIEW_DATA_CHANNEL,
  PREVIEW_RESPOND_CHANNEL,
  type PreviewApi
} from '../shared/preview'

// Only what the renderer needs is exposed here
const preview: PreviewApi = {
  getData: () => ipcRenderer.invoke(PREVIEW_DATA_CHANNEL),
  analyze: (annotatedPng) => ipcRenderer.invoke(PREVIEW_ANALYZE_CHANNEL, annotatedPng),
  cancelAnalysis: () => ipcRenderer.send(PREVIEW_CANCEL_ANALYSIS_CHANNEL),
  respond: (action, copyToClipboard, annotatedPng) =>
    ipcRenderer.send(PREVIEW_RESPOND_CHANNEL, action, copyToClipboard, annotatedPng)
}

contextBridge.exposeInMainWorld('api', { preview })
