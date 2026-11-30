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

/** A part of a video that shows the answer. */
export interface ChatMoment {
  titulo: string
  /** What this part shows. */
  rotulo: string
  /** A sentence said in the video. */
  quote: string
  /** Seconds from the beginning. */
  start: number
  /** Null when the address is not one the app opens. */
  url: string | null
  /** The player shown in the chat, or null when the video can only be opened outside. */
  embed: string | null
}

export interface ChatFaq {
  titulo: string
  pergunta: string
  passos: string[]
}

/** 252 becomes "4:12". */
export const formatTime = (seconds: number): string => {
  const total = Math.floor(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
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
  momentos?: ChatMoment[]
  faq?: ChatFaq | null
  faqsRelacionados?: ChatFaq[]
  perguntas?: string[]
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
  /** Main window only: where this conversation goes; null is the company service. */
  apiAddress?: string | null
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
  /** Opens a video in the system browser. False when it was not opened. */
  openVideo: (url: string) => Promise<boolean>
  /** Own API only: the step it is in while an answer is prepared. */
  onStage: (listener: (stage: string) => void) => () => void
  /** Own API only: the summary written so far. It is replaced by the answer when ready. */
  onPartial: (listener: (text: string) => void) => () => void
  /** Main window only: forgets the conversation. */
  reset: () => Promise<void>
}

export const CHAT_SNAPSHOT_CHANNEL = 'chat:snapshot'
export const CHAT_SEND_CHANNEL = 'chat:send'
export const CHAT_SUMMARY_CHANNEL = 'chat:summary'
export const CHAT_COPY_SUMMARY_CHANNEL = 'chat:copy-summary'
export const CHAT_OPEN_VIDEO_CHANNEL = 'chat:open-video'
export const CHAT_STAGE_CHANNEL = 'chat:stage'
export const CHAT_PARTIAL_CHANNEL = 'chat:partial'
export const CHAT_RESET_CHANNEL = 'chat:reset'
export const CHAT_SUPPORT_CHANGED_CHANNEL = 'chat:support-changed'
