import { describe, expect, it, vi } from 'vitest'
import { requestChat } from '../chat/client'
import { requestAnalysis } from './client'
import { openRouterFetch, OWN_KEY_SERVICE } from './openRouterFetch'

const KEY = 'sk-or-v1-0123456789abcdef0123456789'
const PNG = Buffer.from('89504e470d0a1a0a', 'hex')
const signal = (): AbortSignal => new AbortController().signal

const model = (content: unknown, status = 200): typeof fetch =>
  vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          model: 'm',
          choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(content) } }]
        }),
        { status }
      )
  )

describe('openRouterFetch', () => {
  it('reads a screen by calling only OpenRouter, with the privacy rules', async () => {
    const network = model({ tela: 'Notas', erro: null, contexto: 'c' })

    const result = await requestAnalysis(
      OWN_KEY_SERVICE,
      PNG,
      signal(),
      openRouterFetch(KEY, network)
    )

    expect(result).toMatchObject({ status: 'ok', analysis: { tela: 'Notas' } })
    const [url, init] = vi.mocked(network).mock.calls[0]
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions')
    expect(init?.redirect).toBe('error')
    expect(init?.headers).toMatchObject({ authorization: `Bearer ${KEY}` })
    expect(JSON.parse(init!.body as string).provider).toMatchObject({
      zdr: true,
      data_collection: 'deny'
    })
  })

  it('chats with and without a print', async () => {
    const network = model({ resposta: 'Ok', precisaSuporte: false })

    const result = await requestChat(
      OWN_KEY_SERVICE,
      null,
      [{ role: 'user', content: 'como?' }],
      false,
      signal(),
      openRouterFetch(KEY, network)
    )

    expect(result).toEqual({ status: 'ok', resposta: 'Ok', precisaSuporte: false })
  })

  it.each([401, 402])('reports a refused key (%i) without logging it', async (status) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await requestAnalysis(
      OWN_KEY_SERVICE,
      PNG,
      signal(),
      openRouterFetch(KEY, model({}, status))
    )

    expect(result).toMatchObject({ status: 'error', message: expect.stringContaining('recusa') })
    expect(JSON.stringify(log.mock.calls)).not.toContain(KEY)
    log.mockRestore()
  })

  it('is cancelled like a request to the service', async () => {
    const controller = new AbortController()
    const network: typeof fetch = (_, init) =>
      new Promise<Response>((_resolve, reject) =>
        init!.signal!.addEventListener('abort', () => reject(new DOMException('', 'AbortError')))
      )
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const running = requestAnalysis(
      OWN_KEY_SERVICE,
      PNG,
      controller.signal,
      openRouterFetch(KEY, network)
    )
    controller.abort()

    expect(await running).toEqual({ status: 'cancelled' })
  })
})
