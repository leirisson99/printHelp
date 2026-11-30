import {
  MAX_MESSAGE_CHARS,
  MAX_MESSAGES,
  type ChatMessage,
  type ChatSendResult,
  type ChatSnapshot
} from '../../shared/chat'
import type { Analysis } from '../../shared/preview'
import type { ChatAnswer } from './client'

// Longest answer the service accepts back as history
const MAX_ANSWER_CHARS = 8000

export type AskService = (
  analysis: Analysis | null,
  messages: ChatMessage[],
  signal: AbortSignal,
  supportEnabled: boolean
) => Promise<ChatAnswer>

export interface Conversation {
  snapshot: () => ChatSnapshot
  send: (text: unknown) => Promise<ChatSendResult>
  started: () => boolean
  cancel: () => void
}

/** One conversation, kept only in memory. `analysis` is null without a print. */
export function createConversation(
  analysis: Analysis | null,
  ask: AskService,
  supportEnabled: () => boolean
): Conversation {
  const messages: ChatMessage[] = []
  let running: AbortController | null = null
  let needsSupport = false

  const snapshot = (): ChatSnapshot => ({
    tela: analysis?.tela ?? '',
    erro: analysis?.erro ?? null,
    contexto: analysis?.contexto ?? '',
    messages: [...messages],
    full: messages.length + 1 > MAX_MESSAGES,
    needsSupport,
    supportEnabled: supportEnabled()
  })

  const error = (message: string): ChatSendResult => ({ status: 'error', message })

  return {
    snapshot,
    started: () => messages.length > 0 || running !== null,

    async send(text) {
      const content = typeof text === 'string' ? text.trim() : ''
      if (!content) return error('Escreva uma mensagem.')
      if (content.length > MAX_MESSAGE_CHARS) return error('A mensagem é longa demais.')
      if (snapshot().full) return error('A conversa atingiu o limite de mensagens.')
      if (running) return error('Aguarde a resposta anterior.')

      const controller = new AbortController()
      running = controller
      try {
        const question: ChatMessage = { role: 'user', content }
        const answer = await ask(
          analysis,
          [...messages, question],
          controller.signal,
          supportEnabled()
        )
        // A failed message is not kept: the window still has the text to try again
        if (answer.status === 'error') return answer

        needsSupport = answer.precisaSuporte
        messages.push(question, {
          role: 'assistant',
          content: answer.resposta.slice(0, MAX_ANSWER_CHARS)
        })
        return { status: 'ok', snapshot: snapshot() }
      } finally {
        running = null
      }
    },

    cancel: () => running?.abort()
  }
}
