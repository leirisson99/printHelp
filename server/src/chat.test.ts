import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createChat, type ChatRequest } from './chat.ts'

let server: Server
let content = ''
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let received: Record<string, any>

beforeAll(async () => {
  server = createServer(async (request, response) => {
    const chunks: Buffer[] = []
    for await (const chunk of request) chunks.push(chunk as Buffer)
    received = JSON.parse(Buffer.concat(chunks).toString())
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(
      JSON.stringify({
        model: 'modelo',
        choices: [{ finish_reason: 'stop', message: { content } }],
        usage: { prompt_tokens: 10, completion_tokens: 5 }
      })
    )
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
})

afterAll(() => {
  server.closeAllConnections()
  server.close()
})

const request: ChatRequest = {
  analysis: { tela: 'Notas', erro: { mensagem: 'Falhou', codigo: 'E1' }, contexto: 'c' },
  messages: [
    { role: 'user', content: 'primeira' },
    { role: 'assistant', content: 'resposta' },
    { role: 'user', content: 'segunda' }
  ]
}

const chat = (): ReturnType<ReturnType<typeof createChat>> =>
  createChat({
    apiKey: 'k',
    model: 'anthropic/claude-haiku-5.5',
    baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })(request)

describe('createChat', () => {
  it('sends the analysis as user data, with the history, to private providers', async () => {
    content = JSON.stringify({ resposta: 'Não sei.', precisaSuporte: true })

    expect(await chat()).toEqual({
      reply: { resposta: 'Não sei.', precisaSuporte: true },
      model: 'modelo',
      usage: { inputTokens: 10, outputTokens: 5 }
    })
    expect(received.provider).toEqual({
      require_parameters: true,
      data_collection: 'deny',
      zdr: true
    })
    const [system, first, ...rest] = received.messages
    expect(system.role).toBe('system')
    expect(system.content).not.toContain('Notas')
    expect(first.role).toBe('user')
    expect(first.content).toContain('"codigo":"E1"')
    expect(first.content).toContain('primeira')
    expect(rest).toEqual(request.messages.slice(1))
  })

  it.each(['texto solto', '{"resposta":"a"}', '{"resposta":"","precisaSuporte":false}'])(
    'rejects the model answer %s',
    async (answer) => {
      content = answer

      await expect(chat()).rejects.toMatchObject({ code: 'invalid_model_response' })
    }
  )
})
