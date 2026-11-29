import type { ChatSendResult, ChatSnapshot } from '../../shared/chat'
import { createConversation, type AskService } from './conversation'
import type { ChatHost } from './host'
import { apiSummary } from './summary'

/** A conversation without a print, answered by the company service. */
export function createTextHost(ask: AskService, supportEnabled: () => boolean): ChatHost {
  const conversation = createConversation(null, ask, supportEnabled)
  return {
    snapshot: conversation.snapshot,
    send: conversation.send,
    summary(now) {
      const { messages } = conversation.snapshot()
      return supportEnabled() && messages.length ? apiSummary(messages, now, false) : ''
    },
    cancel: conversation.cancel
  }
}

export interface HelpChat {
  snapshot: () => ChatSnapshot
  send: (text: unknown) => Promise<ChatSendResult>
  summary: (now: Date) => string
  cancel: () => void
  /** Forgets the conversation. */
  reset: () => void
}

/**
 * The conversation of the main window, kept while the app runs. The destination follows the
 * settings until the first message; `send` always uses the one of the last snapshot, which is the
 * one the notice on screen named.
 */
export function createHelpChat(
  destination: () => string | null,
  build: (apiAddress: string | null) => ChatHost
): HelpChat {
  interface Current {
    apiAddress: string | null
    host: ChatHost
    sending: boolean
  }
  let current: Current | null = null

  const create = (): Current => {
    const apiAddress = destination()
    return (current = { apiAddress, host: build(apiAddress), sending: false })
  }
  const started = ({ host, sending }: Current): boolean =>
    sending || (host.snapshot()?.messages.length ?? 0) > 0

  return {
    snapshot() {
      const changed = current && !started(current) && current.apiAddress !== destination()
      const active = current && !changed ? current : create()
      return { ...active.host.snapshot()!, apiAddress: active.apiAddress }
    },

    async send(text) {
      const active = current ?? create()
      if (active.sending) return { status: 'error', message: 'Aguarde a resposta anterior.' }
      active.sending = true
      try {
        const result = await active.host.send(text)
        // Answer of a conversation that was discarded meanwhile
        if (current !== active) return { status: 'error', message: 'Envio cancelado.' }
        return result.status === 'ok'
          ? { status: 'ok', snapshot: { ...result.snapshot, apiAddress: active.apiAddress } }
          : result
      } finally {
        active.sending = false
      }
    },

    summary: (now) => current?.host.summary(now) ?? '',
    cancel: () => current?.host.cancel(),
    reset() {
      current?.host.cancel()
      current = null
    }
  }
}
