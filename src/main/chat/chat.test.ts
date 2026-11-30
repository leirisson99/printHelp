import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Fetch } from '../analysis/client'
import { requestChat, type ChatAnswer } from './client'
import { createConversation, type AskService } from './conversation'
import { createChatHost } from './host'
import { supportSummary } from './summary'

const config = { url: 'https://exemplo.com/api', token: 'segredo' }
const analysis = { tela: 't', erro: null, contexto: 'c' }
const messages = [{ role: 'user' as const, content: 'oi' }]
const off = (): boolean => false

const answer = (body: unknown, status = 200): Fetch =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }))

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('requestChat', () => {
  const request = (fetch: Fetch): Promise<ChatAnswer> =>
    requestChat(config, analysis, messages, false, new AbortController().signal, fetch)

  it('posts the analysis and the history, never an image', async () => {
    const fetch = answer({ reply: { resposta: 'olá', precisaSuporte: true } })

    expect(await request(fetch)).toEqual({ status: 'ok', resposta: 'olá', precisaSuporte: true })
    const [url, init] = vi.mocked(fetch).mock.calls[0]
    expect(url).toBe('https://exemplo.com/api/v1/chat')
    expect(init.redirect).toBe('error')
    expect(JSON.parse(init.body as string)).toEqual({ analysis, messages, suporte: false })
  })

  it.each([401, 413, 422, 429, 500, 503, 504])('explains status %i', async (status) => {
    expect((await request(answer({}, status))).status).toBe('error')
  })

  it('reports another format and no connection', async () => {
    expect((await request(answer({ reply: { resposta: 1 } }))).status).toBe('error')
    expect((await request(() => Promise.reject(new TypeError('x')))).status).toBe('error')
  })
})

describe('createConversation', () => {
  const ok: AskService = async () => ({ status: 'ok', resposta: 'sim', precisaSuporte: false })

  it('keeps the history and sends it with the next message', async () => {
    const ask = vi.fn(ok)
    const conversation = createConversation(analysis, ask, off)

    await conversation.send(' primeira ')
    await conversation.send('segunda')

    expect(ask.mock.calls[1][1]).toEqual([
      { role: 'user', content: 'primeira' },
      { role: 'assistant', content: 'sim' },
      { role: 'user', content: 'segunda' }
    ])
    expect(conversation.snapshot().messages).toHaveLength(4)
  })

  it('does not keep a failed message', async () => {
    const conversation = createConversation(
      analysis,
      async () => ({ status: 'error', message: 'sem conexão' }),
      off
    )

    expect(await conversation.send('oi')).toEqual({ status: 'error', message: 'sem conexão' })
    expect(conversation.snapshot().messages).toEqual([])
    expect(conversation.started()).toBe(false)
  })

  it.each(['', '   ', 'a'.repeat(2001), 42])('refuses to send %o', async (text) => {
    const ask = vi.fn(ok)

    expect((await createConversation(analysis, ask, off).send(text)).status).toBe('error')
    expect(ask).not.toHaveBeenCalled()
  })

  it('stops at the message limit of the service', async () => {
    const ask = vi.fn(ok)
    const conversation = createConversation(analysis, ask, off)
    for (let i = 0; i < 10; i++) await conversation.send('pergunta')

    expect(conversation.snapshot().full).toBe(true)
    expect((await conversation.send('mais uma')).status).toBe('error')
    expect(ask).toHaveBeenCalledTimes(10)
  })

  it('answers one message at a time and cancels it', async () => {
    let signal: AbortSignal | undefined
    const conversation = createConversation(
      analysis,
      (_, __, given) => {
        signal = given
        return new Promise(() => {})
      },
      off
    )
    void conversation.send('oi')

    expect((await conversation.send('de novo')).status).toBe('error')
    expect(conversation.started()).toBe(true)
    conversation.cancel()
    expect(signal?.aborted).toBe(true)
  })
})

describe('createChatHost', () => {
  const ok: AskService = async () => ({ status: 'ok', resposta: 'sim', precisaSuporte: false })

  it('needs an analysis', async () => {
    const host = createChatHost(() => null, ok, off)

    expect(host.snapshot()).toBeNull()
    expect((await host.send('oi')).status).toBe('error')
  })

  it('follows the latest analysis only until the first message', async () => {
    let latest = { ...analysis, tela: 'primeira' }
    const ask = vi.fn(ok)
    const host = createChatHost(() => latest, ask, off)
    expect(host.snapshot()?.tela).toBe('primeira')

    latest = { ...analysis, tela: 'segunda' }
    expect(host.snapshot()?.tela).toBe('segunda')
    await host.send('oi')

    latest = { ...analysis, tela: 'terceira' }
    expect(host.snapshot()?.tela).toBe('segunda')
    expect(ask.mock.calls[0][0]!.tela).toBe('segunda')
  })
})

describe('support summary', () => {
  const withError = { tela: 'Notas', erro: { mensagem: 'Falhou', codigo: 'E1' }, contexto: 'c' }

  it('has the analysis, the conversation and the request to attach the print', () => {
    const text = supportSummary(
      withError,
      [
        { role: 'user', content: 'pergunta' },
        { role: 'assistant', content: 'resposta' }
      ],
      new Date(2026, 10, 28, 9, 0)
    )

    for (const part of ['Tela: Notas', 'Erro: E1: Falhou', 'Cliente: pergunta', 'Anexe o print']) {
      expect(text).toContain(part)
    }
    expect(text).toContain('Assistente: resposta')
  })

  it('works without error or conversation', () => {
    const text = supportSummary(analysis, [], new Date())

    expect(text).toContain('Nenhum erro identificado')
    expect(text).toContain('Sem conversa')
  })

  it('flags when the last answer asks for the support', async () => {
    const host = createChatHost(
      () => analysis,
      async () => ({ status: 'ok', resposta: 'não sei', precisaSuporte: true }),
      () => true
    )
    expect(host.snapshot()?.needsSupport).toBe(false)

    await host.send('oi')

    expect(host.snapshot()?.needsSupport).toBe(true)
    expect(host.summary(new Date())).toContain('Cliente: oi')
  })
})

describe('support handoff switch', () => {
  it('takes effect on the open conversation, keeping the messages', async () => {
    let enabled = false
    const ask = vi.fn<AskService>(async () => ({
      status: 'ok',
      resposta: 'não sei',
      precisaSuporte: true
    }))
    const host = createChatHost(
      () => analysis,
      ask,
      () => enabled
    )

    await host.send('primeira')
    expect(ask.mock.calls[0][3]).toBe(false)
    expect(host.snapshot()?.supportEnabled).toBe(false)
    expect(host.summary(new Date())).toBe('')

    enabled = true
    expect(host.snapshot()?.messages).toHaveLength(2)
    expect(host.summary(new Date())).toContain('Cliente: primeira')
    await host.send('segunda')
    expect(ask.mock.calls[1][3]).toBe(true)
  })
})
