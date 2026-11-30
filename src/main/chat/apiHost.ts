import {
  API_MAX_QUERY_CHARS,
  MAX_MESSAGES,
  type ChatMessage,
  type ChatSendResult,
  type ChatSnapshot
} from '../../shared/chat'
import type { ApiAnswer, ApiReply } from './apiClient'
import type { ChatHost } from './host'
import { apiSummary } from './summary'

export type AskApi = (query: string, png: Buffer | null, signal: AbortSignal) => Promise<ApiAnswer>

export type ImageSendResult = ChatSendResult | { status: 'cancelled' }

export interface ApiHost extends ChatHost {
  /** `attachment` marks a capture added to a conversation already open. */
  sendImage: (
    png: Buffer,
    text: unknown,
    attachment: boolean,
    signal?: AbortSignal
  ) => Promise<ImageSendResult>
}

const NOT_FOUND =
  'Não encontrei nada sobre isso. Para falar com um atendente, ligue “Encaminhar para o suporte” nas Configurações.'

type Entry = { message: ChatMessage; outOfScope: boolean }

/** The conversation with the own API, kept only in memory. */
export function createApiHost(
  ask: AskApi,
  supportEnabled: () => boolean,
  /** False in the conversation of the main window, which has no capture. */
  withPrint = true
): ApiHost {
  const entries: Entry[] = []
  let running: AbortController | null = null

  // The API's fixed phrase offers a ticket, so it is replaced while the handoff is off
  const shown = ({ message, outOfScope }: Entry): ChatMessage =>
    outOfScope && !supportEnabled() ? { role: 'assistant', content: NOT_FOUND } : message

  const snapshot = (): ChatSnapshot => ({
    tela: '',
    erro: null,
    contexto: '',
    messages: entries.map(shown),
    full: entries.length + 1 > MAX_MESSAGES,
    needsSupport: entries.at(-1)?.outOfScope ?? false,
    supportEnabled: supportEnabled()
  })

  const answerEntry = ({ foraDoEscopo, resposta, ...extra }: ApiReply): Entry => ({
    outOfScope: foraDoEscopo,
    message: { role: 'assistant', content: resposta, ...extra }
  })

  const run = async (
    query: string,
    png: Buffer | null,
    question: ChatMessage,
    signal?: AbortSignal
  ): Promise<ImageSendResult> => {
    if (query.length > API_MAX_QUERY_CHARS) {
      return { status: 'error', message: 'A pergunta é longa demais.' }
    }
    if (snapshot().full) {
      return { status: 'error', message: 'A conversa atingiu o limite de mensagens.' }
    }
    if (running) return { status: 'error', message: 'Aguarde a resposta anterior.' }

    const controller = new AbortController()
    running = controller
    const combined = signal ? AbortSignal.any([controller.signal, signal]) : controller.signal
    try {
      const answer = await ask(query, png, combined)
      if (combined.aborted) return { status: 'cancelled' }
      // A failed message is not kept: the window still has the text to try again
      if (answer.status === 'error') return answer
      entries.push({ message: question, outOfScope: false }, answerEntry(answer.reply))
      return { status: 'ok', snapshot: snapshot() }
    } finally {
      if (running === controller) running = null
    }
  }

  const trimmed = (text: unknown): string => (typeof text === 'string' ? text.trim() : '')

  return {
    snapshot,

    async send(text) {
      const query = trimmed(text)
      if (!query) return { status: 'error', message: 'Escreva uma mensagem.' }
      const result = await run(query, null, { role: 'user', content: query })
      return result.status === 'cancelled'
        ? { status: 'error', message: 'Envio cancelado.' }
        : result
    },

    sendImage(png, text, attachment, signal) {
      const query = trimmed(text)
      const question: ChatMessage = attachment
        ? { role: 'user', content: query, attachment: true }
        : { role: 'user', content: query || 'Captura enviada.' }
      return run(query, png, question, signal)
    },

    summary(now) {
      if (!supportEnabled() || entries.length === 0) return ''
      return apiSummary(snapshot().messages, now, withPrint)
    },

    cancel() {
      running?.abort()
      running = null
    }
  }
}
