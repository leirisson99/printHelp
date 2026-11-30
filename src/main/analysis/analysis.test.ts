import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CaptureResult } from '../capture/types'
import { requestAnalysis, type Fetch } from './client'
import { loadServiceConfig } from './config'
import { createAnalysisSession } from './session'

const config = { url: 'http://127.0.0.1:8787', token: 'segredo' }
const analysis = { tela: 't', erro: null, contexto: 'c' }

// PNG header with the given size
const png = (width: number, height: number): Buffer => {
  const data = Buffer.from('89504e470d0a1a0a0000000d494844520000000000000000', 'hex')
  data.writeUInt32BE(width, 16)
  data.writeUInt32BE(height, 20)
  return data
}
const original = png(300, 200)
const capture = { metadata: { width: 300, height: 200 } } as CaptureResult

const answer = (body: unknown, status = 200): Fetch =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }))

/** Never answers; rejects when aborted. */
const hanging: Fetch = (_, init) =>
  new Promise((_, reject) => {
    init.signal?.addEventListener('abort', () => reject(new Error('aborted')))
  })

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('loadServiceConfig', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'printhelp-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  const load = async (content: string, env = {}): Promise<unknown> => {
    await writeFile(join(dir, 'service.json'), content)
    return loadServiceConfig(dir, env)
  }

  it('reads the file, with the environment taking precedence', async () => {
    expect(await load(JSON.stringify(config))).toEqual(config)
    expect(await load(JSON.stringify(config), { PRINTHELP_SERVICE_TOKEN: 'outro' })).toEqual({
      url: config.url,
      token: 'outro'
    })
    expect(await load('{"url":"https://exemplo.com","token":"x"}')).not.toBeNull()
  })

  it.each([
    '{}',
    'não é json',
    'null',
    '{"url":"http://exemplo.com","token":"x"}',
    '{"url":"ftp://127.0.0.1","token":"x"}'
  ])('is not configured with %s', async (content) => {
    expect(await load(content)).toBeNull()
  })

  it('is not configured without the file', async () => {
    expect(await loadServiceConfig(dir, {})).toBeNull()
  })
})

describe('requestAnalysis', () => {
  const request = (
    fetch: Fetch,
    signal = new AbortController().signal,
    timeout?: number
  ): ReturnType<typeof requestAnalysis> => requestAnalysis(config, original, signal, fetch, timeout)

  it('posts the PNG with the credential and refuses redirects', async () => {
    const fetch = answer({ analysis })

    expect(await request(fetch)).toEqual({ status: 'ok', analysis, model: 'unknown' })
    const [url, init] = vi.mocked(fetch).mock.calls[0]
    expect(url).toBe('http://127.0.0.1:8787/v1/analyses')
    expect(init.redirect).toBe('error')
    expect(init.headers).toMatchObject({ authorization: 'Bearer segredo' })
  })

  it.each([401, 413, 422, 429, 500, 503, 504])('explains status %i', async (status) => {
    expect(await request(answer({}, status))).toMatchObject({
      status: 'error',
      message: expect.any(String)
    })
  })

  it('rejects an answer in another format', async () => {
    expect(await request(answer({ analysis: { tela: 1 } }))).toMatchObject({ status: 'error' })
  })

  it('reports no connection and timeout', async () => {
    const offline: Fetch = () => Promise.reject(new TypeError('fetch failed'))

    expect(await request(offline)).toMatchObject({
      message: expect.stringContaining('conexão')
    })
    expect(await request(hanging, undefined, 20)).toMatchObject({
      message: expect.stringContaining('demorou')
    })
  })
})

describe('createAnalysisSession', () => {
  const sentBody = (fetch: Fetch): Buffer =>
    Buffer.from(vi.mocked(fetch).mock.calls[0][1].body as Uint8Array)

  it('sends the annotated image instead of the original', async () => {
    const fetch = answer({ analysis })
    const annotated = Buffer.concat([png(300, 200), Buffer.from('pixelado')])

    await createAnalysisSession(capture, original, config, fetch).analyze(new Uint8Array(annotated))

    expect(sentBody(fetch)).toEqual(annotated)
  })

  it('sends the original only when there are no annotations', async () => {
    const fetch = answer({ analysis })

    await createAnalysisSession(capture, original, config, fetch).analyze(undefined)

    expect(sentBody(fetch)).toEqual(original)
  })

  it.each([new Uint8Array([1]), 'imagem', null])(
    'sends nothing when the annotated image is invalid (%s)',
    async (image) => {
      const fetch = answer({ analysis })

      const reply = await createAnalysisSession(capture, original, config, fetch).analyze(image)

      expect(reply.status).toBe('error')
      expect(fetch).not.toHaveBeenCalled()
    }
  )

  it('allows one request at a time and cancels it', async () => {
    const fetch = vi.fn(hanging)
    const session = createAnalysisSession(capture, original, config, fetch)

    const first = session.analyze(undefined)
    expect((await session.analyze(undefined)).status).toBe('error')
    session.cancel()

    expect(await first).toEqual({ status: 'cancelled' })
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('keeps the result only for the image that was analyzed', async () => {
    const fetch = answer({ analysis, model: 'modelo' })
    const session = createAnalysisSession(capture, original, config, fetch)
    expect(session.resultFor(original)).toBeNull()

    const reply = await session.analyze(undefined)

    // The model stays in the main process
    expect(reply).toEqual({ status: 'ok', analysis })
    expect(session.resultFor(original)).toMatchObject({ analysis, model: 'modelo' })
    expect(session.resultFor(original)?.analyzedAt).toEqual(expect.any(String))
    expect(session.resultFor(Buffer.concat([original, Buffer.from('x')]))).toBeNull()
  })

  it('is unavailable without configuration', async () => {
    const fetch = answer({ analysis })
    const session = createAnalysisSession(capture, original, null, fetch)

    expect(session.available).toBe(false)
    expect((await session.analyze(undefined)).status).toBe('error')
    expect(fetch).not.toHaveBeenCalled()
  })
})
