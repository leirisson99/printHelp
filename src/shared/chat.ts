// Types shared by main, preload and renderer

// Limits of the chat service
export const MAX_MESSAGES = 20
export const MAX_MESSAGE_CHARS = 2000
// Limit of a question to the own API
export const API_MAX_QUERY_CHARS = 500

export interface ChatStep {
  titulo: string
  descricao: string
  /** Menu items, in order. */
  caminho: string[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  // Only used with the own API
  /** A capture added to the conversation. */
  attachment?: boolean
  avisos?: string[]
  passos?: ChatStep[]
  bomSaber?: string[]
}

export interface ChatSnapshot {
  tela: string
  erro: { mensagem: string; codigo: string | null } | null
  contexto: string
  messages: ChatMessage[]
  /** True when no further message fits in the conversation. */
  full: boolean
  /** The last answer said the case should go to the human support. */
  needsSupport: boolean
  /** The client turned the support handoff on in the settings. */
  supportEnabled: boolean
}

export type ChatSendResult =
  { status: 'ok'; snapshot: ChatSnapshot } | { status: 'error'; message: string }

export interface ChatApi {
  getSnapshot: () => Promise<ChatSnapshot | null>
  /** Sends the text out of the computer. */
  send: (text: string) => Promise<ChatSendResult>
  /** Called when the support handoff is turned on or off. */
  onSupportChanged: (listener: (supportEnabled: boolean) => void) => () => void
  /** Summary for the human support, to be reviewed. Empty when there is none to give. */
  getSummary: () => Promise<string>
  copySummary: () => Promise<boolean>
}

export const CHAT_SNAPSHOT_CHANNEL = 'chat:snapshot'
export const CHAT_SEND_CHANNEL = 'chat:send'
export const CHAT_SUMMARY_CHANNEL = 'chat:summary'
export const CHAT_COPY_SUMMARY_CHANNEL = 'chat:copy-summary'
export const CHAT_SUPPORT_CHANGED_CHANNEL = 'chat:support-changed'
