import { beforeEach, describe, expect, it, vi } from 'vitest'
import { formatTime } from '../../shared/chat'
import type { Fetch } from '../analysis/client'
import {
  fitImage,
  MAX_IMAGE_BYTES,
  parseReply,
  requestAsk,
  type ApiAnswer,
  type Shrink
} from './apiClient'
import { createApiHost, type AskApi } from './apiHost'

const body = {
  resposta: 'Abra **Processos**.',
  avisos: ['Cuidado'],
  passos: [{ titulo: 'Abrir', descricao: '', caminho: ['Processos', 'Vínculo'], momento_start: 1 }],
  bom_saber: ['Dica'],
  fora_do_escopo: false,
  tokens_entrada: 10
}
const answer = (value: unknown, status = 200): Fetch =>
  vi.fn(async () => new Response(JSON.stringify(value), { status }))
const noShrink: Shrink = () => Buffer.alloc(0)
const png = Buffer.from('imagem')

const request = (fetch: Fetch, image: Buffer | null = null, timeout?: number): Promise<ApiAnswer> =>
  requestAsk(
    'http://127.0.0.1:8000',
    'como?',
    image,
    noShrink,
    new AbortController().signal,
    fetch,
    timeout
  )

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('requestAsk', () => {
  it('posts the question, without credentials, and keeps only what is shown', async () => {
    const fetch = answer(body)

    expect(await request(fetch)).toEqual({
      status: 'ok',
      reply: {
        resposta: 'Abra Processos.',
        avisos: ['Cuidado'],
        passos: [{ titulo: 'Abrir', descricao: '', caminho: ['Processos', 'Vínculo'] }],
        bomSaber: ['Dica'],
        momentos: [],
        faq: null,
        faqsRelacionados: [],
        perguntas: [],
        foraDoEscopo: false
      }
    })
    const [url, init] = vi.mocked(fetch).mock.calls[0]
    expect(url).toBe('http://127.0.0.1:8000/ask')
    expect(init.redirect).toBe('error')
    expect(init.headers).toEqual({ 'content-type': 'application/json' })
    expect(JSON.parse(init.body as string)).toEqual({
      query: 'como?',
      imagem_base64: null,
      imagem_tipo: null,
      modo: null
    })
  })

  it('sends the image with its type', async () => {
    const fetch = answer(body)

    await request(fetch, png)

    expect(JSON.parse(vi.mocked(fetch).mock.calls[0][1].body as string)).toMatchObject({
      imagem_base64: png.toString('base64'),
      imagem_tipo: 'image/png'
    })
  })

  it('sends nothing when the image cannot be made small enough', async () => {
    const fetch = answer(body)

    expect((await request(fetch, Buffer.alloc(MAX_IMAGE_BYTES + 1))).status).toBe('error')
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each([413, 422, 500, 502, 503])('explains status %i', async (status) => {
    expect((await request(answer({}, status))).status).toBe('error')
  })

  it('reports another format, no connection and a slow answer', async () => {
    for (const value of [{}, { ...body, passos: [{}] }, { ...body, avisos: 'x' }, null]) {
      expect((await request(answer(value))).status).toBe('error')
    }
    expect((await request(() => Promise.reject(new TypeError('x')))).status).toBe('error')
    const slow: Fetch = (_, init) =>
      new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(new Error())))
    expect(await request(slow, null, 5)).toMatchObject({
      message: 'A resposta demorou demais. Tente de novo.'
    })
  })
})

describe('requestAsk with steps', () => {
  const line = (value: unknown): string => `${JSON.stringify(value)}\n`
  const stage = (etapa: string): string => line({ tipo: 'etapa', etapa })
  const done = line({ tipo: 'resposta', dados: body })

  // Delivered in small pieces, as a network would, cutting lines and characters
  const streamed = (text: string): Fetch =>
    vi.fn(async () => {
      const bytes = new TextEncoder().encode(text)
      return new Response(
        new ReadableStream({
          start(controller) {
            for (let i = 0; i < bytes.length; i += 7) controller.enqueue(bytes.slice(i, i + 7))
            controller.close()
          }
        })
      )
    })

  const ask = async (
    fetch: Fetch
  ): Promise<{ answer: ApiAnswer; stages: string[]; texts: string[] }> => {
    const stages: string[] = []
    const texts: string[] = []
    const answer = await requestAsk(
      'http://127.0.0.1:8000',
      'como?',
      null,
      noShrink,
      new AbortController().signal,
      fetch,
      undefined,
      { stage: (value) => stages.push(value), text: (value) => texts.push(value) }
    )
    return { answer, stages, texts }
  }

  it('reports each step and returns the final answer', async () => {
    const fetch = streamed(stage('CLASSIFY') + stage('INVENTADA') + stage('MERGE') + done)
    const { answer, stages } = await ask(fetch)

    expect(stages).toEqual(['Entendendo a pergunta…', 'Escrevendo a resposta…'])
    expect(answer).toMatchObject({ status: 'ok', reply: { resposta: 'Abra Processos.' } })
    expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).toEqual([
      'http://127.0.0.1:8000/ask/stream'
    ])
  })

  it('reports the text written so far, without half-written bold marks', async () => {
    const partials = ['Abra *', 'Abra **Proc', 'Abra **Processos**.']
    const events = partials.map((texto) => line({ tipo: 'texto', texto })).join('')
    const { answer, texts } = await ask(streamed(events + line({ tipo: 'texto', texto: 3 }) + done))

    expect(texts).toEqual(['Abra ', 'Abra Proc', 'Abra Processos.'])
    expect(answer.status).toBe('ok')
  })

  it('asks the usual way only when the API has no such route', async () => {
    const fetch = vi.fn<Fetch>(async (url) =>
      url.endsWith('stream')
        ? new Response('', { status: 404 })
        : new Response(JSON.stringify(body))
    )

    expect((await ask(fetch)).answer.status).toBe('ok')
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['an error event', stage('CLASSIFY') + line({ tipo: 'erro', status: 502 }), 'falhou ao gerar'],
    ['a cut answer', stage('CLASSIFY') + done.slice(0, 20), 'formato inválido'],
    ['no answer', stage('CLASSIFY'), 'interrompida']
  ])('reports %s without sending again', async (_, text, message) => {
    const fetch = streamed(text)
    const { answer } = await ask(fetch)

    expect(answer).toMatchObject({ status: 'error', message: expect.stringContaining(message) })
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})

describe('parseReply extras', () => {
  const faq = { faq_id: 'faq_a', titulo: 'FAQ', pergunta: 'Como?', passos: ['Abrir'] }
  const moment = {
    titulo: 'Vídeo',
    rotulo: 'o cadastro',
    quote: 'clique aqui',
    start: 252,
    youtube_url: 'https://youtu.be/a?t=252'
  }

  it('keeps videos, FAQs and related questions, without repeating the FAQ used', () => {
    const reply = parseReply({
      ...body,
      momentos: [moment, { ...moment, youtube_url: 'https://exemplo.com' }],
      faq,
      faqs_relacionados: [faq, { ...faq, faq_id: 'faq_b', titulo: 'Outro' }],
      perguntas_relacionadas: [' E depois? ']
    })!

    expect(reply.momentos.map(({ url }) => url)).toEqual([moment.youtube_url, null])
    expect(reply.faq).toEqual({ titulo: 'FAQ', pergunta: 'Como?', passos: ['Abrir'] })
    expect(reply.faqsRelacionados.map(({ titulo }) => titulo)).toEqual(['Outro'])
    expect(reply.perguntas).toEqual(['E depois?'])
  })

  it('leaves out bad items and keeps the rest of the answer', () => {
    const reply = parseReply({
      ...body,
      momentos: [null, {}, { ...moment, start: -1 }, { ...moment, start: '1' }, moment],
      faq: { titulo: 1 },
      faqs_relacionados: 'x',
      perguntas_relacionadas: [1, '  ', 'Como?']
    })!

    expect(reply.resposta).toBe('Abra Processos.')
    expect(reply.momentos).toHaveLength(1)
    expect(reply.faq).toBeNull()
    expect(reply.faqsRelacionados).toEqual([])
    expect(reply.perguntas).toEqual(['Como?'])
  })

  it('shows the time of a moment in minutes and seconds', () => {
    expect([252, 5.9, 3600].map(formatTime)).toEqual(['4:12', '0:05', '60:00'])
  })
})

describe('fitImage', () => {
  it('keeps a small PNG and shrinks a large one until it fits', () => {
    expect(fitImage(png, noShrink)).toEqual({ data: png, type: 'image/png' })

    const shrink = vi.fn<Shrink>((_, scale) => Buffer.alloc(scale < 1 ? 10 : MAX_IMAGE_BYTES + 1))
    expect(fitImage(Buffer.alloc(MAX_IMAGE_BYTES + 1), shrink)).toMatchObject({
      type: 'image/jpeg'
    })
    expect(shrink).toHaveBeenCalledTimes(3)
  })
})

describe('createApiHost', () => {
  const reply = {
    resposta: 'Quer que eu abra um ticket?',
    avisos: [],
    passos: [],
    bomSaber: [],
    momentos: [],
    faq: null,
    faqsRelacionados: [],
    perguntas: [],
    foraDoEscopo: true
  }
  const ok: AskApi = async () => ({ status: 'ok', reply })

  it('sends the image first and then only the text, with no history', async () => {
    const ask = vi.fn(ok)
    const host = createApiHost(ask, () => true)

    await host.sendImage(png, '', false)
    await host.send(' e agora? ')
    await host.sendImage(png, '', true)

    expect(ask.mock.calls.map(([query, image]) => [query, image])).toEqual([
      ['', png],
      ['e agora?', null],
      ['', png]
    ])
    const { messages } = host.snapshot()!
    expect(messages[0].content).toBe('Captura enviada.')
    expect(messages[4].attachment).toBe(true)
  })

  it('replaces the ticket phrase while the support handoff is off', async () => {
    let enabled = false
    const host = createApiHost(ok, () => enabled)
    await host.send('oi')

    expect(host.snapshot()!.messages[1].content).toContain('ligue “Encaminhar para o suporte”')
    expect(host.summary(new Date())).toBe('')

    enabled = true
    expect(host.snapshot()!.messages[1].content).toBe(reply.resposta)
    expect(host.snapshot()!.needsSupport).toBe(true)
  })

  it('summarizes the conversation without screen, error or context', async () => {
    const host = createApiHost(
      async () => ({
        status: 'ok',
        reply: {
          ...reply,
          resposta: 'Faça assim.',
          avisos: ['Cuidado'],
          passos: [{ titulo: 'Abrir', descricao: '', caminho: ['A', 'B'] }]
        }
      }),
      () => true
    )
    await host.send('como?')
    const text = host.summary(new Date())

    for (const part of ['Data:', 'Cliente: como?', 'Faça assim.', 'Aviso: Cuidado', '1. Abrir']) {
      expect(text).toContain(part)
    }
    expect(text).not.toMatch(/Tela:|Erro:|Contexto:/)
  })

  it('keeps nothing of a failed, too long or cancelled message', async () => {
    const failing = createApiHost(
      async () => ({ status: 'error', message: 'sem conexão' }),
      () => false
    )
    expect(await failing.send('oi')).toEqual({ status: 'error', message: 'sem conexão' })
    expect((await failing.send('a'.repeat(501))).status).toBe('error')
    expect(failing.snapshot()!.messages).toEqual([])

    const host = createApiHost(
      (_, __, signal) =>
        new Promise((resolve) =>
          signal.addEventListener('abort', () => resolve({ status: 'error', message: 'x' }))
        ),
      () => false
    )
    const sending = host.sendImage(png, '', false)
    host.cancel()
    expect(await sending).toEqual({ status: 'cancelled' })
  })

  it('stops at the message limit', async () => {
    const ask = vi.fn(ok)
    const host = createApiHost(ask, () => false)
    for (let i = 0; i < 10; i++) await host.send('pergunta')

    expect(host.snapshot()!.full).toBe(true)
    expect((await host.send('mais')).status).toBe('error')
    expect(ask).toHaveBeenCalledTimes(10)
  })
})
