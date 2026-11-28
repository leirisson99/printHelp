import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createAnalyzer, type AnalyzeResult } from './analyze.ts'

// A local stand-in for OpenRouter, so requests are checked without cost
const fake = { status: 200, body: {} as unknown, delayMs: 0 }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let received: { url?: string; authorization?: string; body: Record<string, any> }
let server: Server

const analysis = { tela: 'Login', erro: null, contexto: 'Entrando no sistema' }
const completion = (content: string, finishReason = 'stop', extra: object = {}): unknown => ({
  model: 'anthropic/claude-haiku-5.5',
  choices: [{ finish_reason: finishReason, message: { content, ...extra } }],
  usage: { prompt_tokens: 2700, completion_tokens: 90 }
})
const apiError = (code: number, errorType?: string): unknown => ({
  error: { code, message: 'x', metadata: { error_type: errorType } }
})

beforeAll(async () => {
  server = createServer(async (request, response) => {
    const chunks: Buffer[] = []
    for await (const chunk of request) chunks.push(chunk as Buffer)
    received = {
      url: request.url,
      authorization: request.headers.authorization,
      body: JSON.parse(Buffer.concat(chunks).toString())
    }
    setTimeout(() => {
      response.writeHead(fake.status, { 'content-type': 'application/json' })
      response.end(JSON.stringify(fake.body))
    }, fake.delayMs)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
})

afterAll(() => {
  server.closeAllConnections()
  server.close()
})

function analyze(
  body: unknown,
  options: { status?: number; delayMs?: number } = {}
): Promise<AnalyzeResult> {
  Object.assign(fake, { body, status: options.status ?? 200, delayMs: options.delayMs ?? 0 })
  return createAnalyzer({
    apiKey: 'test-key',
    model: 'anthropic/claude-haiku-5.5',
    baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    timeoutMs: 200
  })(Buffer.from('png'))
}

describe('createAnalyzer', () => {
  it('sends the image with a strict schema to providers that keep no data', async () => {
    const result = await analyze(completion(JSON.stringify(analysis)))

    expect(result).toEqual({
      analysis,
      model: 'anthropic/claude-haiku-5.5',
      usage: { inputTokens: 2700, outputTokens: 90 }
    })
    expect(received.url).toBe('/chat/completions')
    expect(received.authorization).toBe('Bearer test-key')
    expect(received.body.provider).toEqual({
      require_parameters: true,
      data_collection: 'deny',
      zdr: true
    })
    expect(received.body.response_format.json_schema.strict).toBe(true)
    expect(received.body.response_format.json_schema.schema.additionalProperties).toBe(false)
    expect(received.body.messages[1].content[0]).toEqual({
      type: 'image_url',
      image_url: { url: `data:image/png;base64,${Buffer.from('png').toString('base64')}` }
    })
  })

  it.each([
    ['text that is not JSON', completion('nada')],
    ['a missing field', completion(JSON.stringify({ tela: 'a', contexto: 'b' }))],
    ['an extra field', completion(JSON.stringify({ ...analysis, extra: 1 }))],
    ['a truncated answer', completion('{"tela":', 'length')],
    ['an empty answer', { choices: [] }]
  ])('rejects %s', async (_, body) => {
    await expect(analyze(body)).rejects.toMatchObject({ code: 'invalid_model_response' })
  })

  it.each([
    ['a filtered answer', completion('', 'content_filter'), 200],
    ['a refusal message', completion('', 'stop', { refusal: 'não' }), 200],
    ['a refusal error', apiError(403, 'refusal'), 403]
  ])('reports %s as refused', async (_, body, status) => {
    await expect(analyze(body, { status })).rejects.toMatchObject({ code: 'refused' })
  })

  it.each([
    [401, 'model_error'],
    [402, 'model_error'],
    [408, 'model_timeout'],
    [429, 'model_busy'],
    [503, 'model_busy'],
    [502, 'model_error']
  ])('maps status %i to %s, also inside a 200 response', async (status, code) => {
    await expect(analyze(apiError(status), { status })).rejects.toMatchObject({ code })
    await expect(analyze(apiError(status))).rejects.toMatchObject({ code })
  })

  it('does not keep the API message in the cause', async () => {
    const failure = await analyze(apiError(400), { status: 400 }).catch((error) => error)

    expect(failure.cause).toEqual({ name: 'OpenRouter', status: 400 })
  })

  it('reports a timeout', async () => {
    await expect(analyze(completion('{}'), { delayMs: 1000 })).rejects.toMatchObject({
      code: 'model_timeout'
    })
  })
})
