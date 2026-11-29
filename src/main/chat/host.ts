import type { ChatSendResult, ChatSnapshot } from '../../shared/chat'
import type { Analysis } from '../../shared/preview'
import { createConversation, type AskService, type Conversation } from './conversation'
import { supportSummary } from './summary'

export interface ChatHost {
  /** Null while there is no analysis to talk about. */
  snapshot: () => ChatSnapshot | null
  send: (text: unknown) => Promise<ChatSendResult>
  /** Empty while there is nothing to summarize or the support handoff is off. */
  summary: (now: Date) => string
  cancel: () => void
}

/**
 * The conversation of one preview window. It follows the latest analysis until the first
 * message; from then on it keeps the context it started with.
 */
export function createChatHost(
  latest: () => Analysis | null,
  ask: AskService,
  supportEnabled: () => boolean
): ChatHost {
  let current: { analysis: Analysis; conversation: Conversation } | null = null

  const conversation = (): Conversation | null => {
    const analysis = latest()
    if (analysis && analysis !== current?.analysis && !current?.conversation.started()) {
      current = { analysis, conversation: createConversation(analysis, ask, supportEnabled) }
    }
    return current?.conversation ?? null
  }

  return {
    snapshot: () => conversation()?.snapshot() ?? null,

    async send(text) {
      const active = conversation()
      if (!active) return { status: 'error', message: 'Analise o print antes de conversar.' }
      return active.send(text)
    },

    summary(now) {
      const snapshot = conversation()?.snapshot()
      if (!current || !snapshot?.supportEnabled) return ''
      return supportSummary(current.analysis, snapshot.messages, now)
    },

    cancel: () => current?.conversation.cancel()
  }
}
