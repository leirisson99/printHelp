// Adding another capture to a conversation
import type { ChatSnapshot } from './chat'

export type AttachStartResult =
  | { status: 'ok'; imageDataUrl: string; width: number; height: number }
  | { status: 'cancelled' }
  | { status: 'error'; message: string }

export type AttachSendResult =
  { status: 'ok'; snapshot: ChatSnapshot } | { status: 'error'; message: string }

export interface AttachApi {
  /** Takes another capture. The window hides while it happens. */
  start: () => Promise<AttachStartResult>
  /** Sends the image out of the computer: the user must have seen the notice. */
  send: (annotatedPng?: Uint8Array) => Promise<AttachSendResult>
  cancel: () => void
}

/** First line of the chat message that carries the reading of a new capture. */
export const ATTACHMENT_HEADER = 'Nova captura anexada.'

export const ATTACH_START_CHANNEL = 'attach:start'
export const ATTACH_SEND_CHANNEL = 'attach:send'
export const ATTACH_CANCEL_CHANNEL = 'attach:cancel'
