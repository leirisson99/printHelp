import type { ChatMessage } from '../../shared/chat'
import type { Analysis } from '../../shared/preview'
import type { Fetch } from '../analysis/client'
import type { ServiceConfig } from '../analysis/config'

const TIMEOUT_MS = 60_000

const MESSAGES: Record<number, string> = {
  401: 'A credencial foi recusada. Confira a chave ou o serviço.',
  413: 'A conversa ficou grande demais.',
  422: 'Não foi possível responder a essa mensagem.',
  429: 'Muitas mensagens seguidas. Aguarde um momento.',
  503: 'O serviço está ocupado. Tente de novo.',
  504: 'A resposta demorou demais. Tente de novo.'
}

export type ChatAnswer =
  { status: 'ok'; resposta: string; precisaSuporte: boolean } | { status: 'error'; message: string }

const failure = (message: string): ChatAnswer => ({ status: 'error', message })

export async function requestChat(
  config: ServiceConfig,
  /** Null in a conversation without a print. */
  analysis: Analysis | null,
  messages: ChatMessage[],
  supportEnabled: boolean,
  signal: AbortSignal,
  fetch: Fetch,
  timeoutMs = TIMEOUT_MS
): Promise<ChatAnswer> {
  const timeout = AbortSignal.timeout(timeoutMs)
  try {
    const response = await fetch(new URL('v1/chat', `${config.url}/`).href, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${config.token}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        ...(analysis && { analysis }),
        messages,
        suporte: supportEnabled
      }),
      // A redirect could take the conversation and the credential somewhere else
      redirect: 'error',
      signal: AbortSignal.any([signal, timeout])
    })
    if (!response.ok) {
      console.error(`[chat] Service answered with status ${response.status}`)
      return failure(MESSAGES[response.status] ?? 'O serviço falhou. Tente de novo.')
    }

    const { reply } = (await response.json()) as {
      reply?: { resposta?: unknown; precisaSuporte?: unknown }
    }
    if (typeof reply?.resposta !== 'string' || typeof reply.precisaSuporte !== 'boolean') {
      return failure('O serviço respondeu em um formato inválido.')
    }
    return { status: 'ok', resposta: reply.resposta, precisaSuporte: reply.precisaSuporte }
  } catch (error) {
    if (timeout.aborted) return failure('A resposta demorou demais. Tente de novo.')
    // The error name only: nothing of the conversation goes to the log
    console.error('[chat] Request failed', (error as Error).name)
    return failure('Não foi possível falar com o serviço. Verifique a conexão.')
  }
}
