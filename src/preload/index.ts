import { contextBridge, ipcRenderer } from 'electron'
import { PREVIEW_DATA_CHANNEL, PREVIEW_RESPOND_CHANNEL, type PreviewApi } from '../shared/preview'

// Only what the renderer needs is exposed here
const preview: PreviewApi = {
  getData: () => ipcRenderer.invoke(PREVIEW_DATA_CHANNEL),
  respond: (action, copyToClipboard, annotatedPng) =>
    ipcRenderer.send(PREVIEW_RESPOND_CHANNEL, action, copyToClipboard, annotatedPng)
}

contextBridge.exposeInMainWorld('api', { preview })
