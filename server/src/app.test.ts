import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, type AppDeps } from './app.ts'
import { ServiceError } from './errors.ts'
import { createRateLimiter } from './rateLimit.ts'

const TOKEN = 'a'.repeat(32)
let server: Server | undefined

function png(width = 100, height = 50): Uint8Array<ArrayBuffer> {
  const data = Buffer.from('89504e470d0a1a0a0000000d494844520000000000000000', 'hex')
  data.writeUInt32BE(width, 16)
  data.writeUInt32BE(height, 20)
  return new Uint8Array(data)
}

const result = {
  analysis: { tela: 'Tela secreta', erro: null, contexto: 'c' },
  model: 'claude-opus-5-5',
  usage: { inputTokens: 10, outputTokens: 5 }
}

interface Reply {
  status: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any
}

type Post = (
  body?: Uint8Array<ArrayBuffer>,
  headers?: Record<string, string>,
  path?: string
) => Promise<Reply>

async function start(overrides: Partial<AppDeps> = {}): Promise<{ deps: AppDeps; post: Post }> {
  const deps: AppDeps = {
    analyze: vi.fn(async () => result),
    tokens: [TOKEN],
    allow: () => true,
    maxImageBytes: 1000,
    log: vi.fn(),
    ...overrides
  }
  server = createServer(createApp(deps))
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

  const post: Post = async (body = png(), headers = {}, path = '/v1/analyses') => {
    const response = await fetch(base + path, {
      method: 'POST',
      headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'image/png', ...headers },
      body
    })
    return { status: response.status, body: await response.json() }
  }

  return { deps, post }
}

afterEach(() => {
  server?.closeAllConnections()
  server?.close()
})

describe('service', () => {
  it('returns the analysis and logs usage without content or credential', async () => {
    const { deps, post } = await start()

    expect(await post()).toEqual({ status: 200, body: result })
    await vi.waitFor(() => expect(deps.log).toHaveBeenCalled())
    const entry = vi.mocked(deps.log).mock.calls[0][0]
    expect(entry).toMatchObject({ status: 200, inputTokens: 10, outputTokens: 5 })
    expect(entry.durationMs).toEqual(expect.any(Number))
    expect(JSON.stringify(entry)).not.toMatch(new RegExp(`Tela secreta|${TOKEN}`))
  })

  it.each([
    ['no credential', { authorization: '' }, 401, 'unauthorized'],
    ['a wrong credential', { authorization: `Bearer ${'b'.repeat(32)}` }, 401, 'unauthorized'],
    ['another content type', { 'content-type': 'image/jpeg' }, 415, 'invalid_image']
  ])('rejects %s without calling the model', async (_, headers, status, code) => {
    const { deps, post } = await start()

    expect(await post(png(), headers)).toMatchObject({ status, body: { error: { code } } })
    expect(deps.analyze).not.toHaveBeenCalled()
  })

  it.each([
    ['a file that is not a PNG', new Uint8Array(100), 415],
    ['an image over the size limit', new Uint8Array(2000), 413],
    ['an image over the pixel limit', png(9000, 100), 413]
  ])('rejects %s without calling the model', async (_, body, status) => {
    const { deps, post } = await start()

    expect((await post(body)).status).toBe(status)
    expect(deps.analyze).not.toHaveBeenCalled()
  })

  it('limits requests per credential', async () => {
    const { deps, post } = await start({ allow: createRateLimiter(2) })

    expect((await post()).status).toBe(200)
    expect((await post()).status).toBe(200)
    expect((await post()).status).toBe(429)
    expect(deps.analyze).toHaveBeenCalledTimes(2)
  })

  it('answers with the failure of the analysis and keeps running', async () => {
    const analyze = vi
      .fn()
      .mockRejectedValueOnce(new ServiceError('model_timeout'))
      .mockRejectedValueOnce(new Error('segredo no erro'))
      .mockResolvedValue(result)
    const { deps, post } = await start({ analyze })

    expect((await post()).status).toBe(504)
    const unexpected = await post()
    expect(unexpected.status).toBe(500)
    expect(JSON.stringify([unexpected, vi.mocked(deps.log).mock.calls])).not.toContain('segredo')
    expect((await post()).status).toBe(200)
  })

  it('has a single route', async () => {
    const { post } = await start()

    expect((await post(png(), {}, '/outra')).status).toBe(404)
  })
})

describe('createRateLimiter', () => {
  it('opens a new window after a minute, per key', () => {
    let time = 0
    const allow = createRateLimiter(1, () => time)

    expect([allow('a'), allow('a'), allow('b')]).toEqual([true, false, true])
    time = 60_000
    expect(allow('a')).toBe(true)
  })
})
