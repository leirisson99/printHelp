import { describe, expect, it, vi } from 'vitest'
import type { Fetch } from '../analysis/client'
import { createApiHost, type AskApi } from './apiHost'
import { requestChat } from './client'
import { createHelpChat, createTextHost } from './helpChat'

const reply = {
  resposta: 'Faça assim.',
  avisos: [],
  passos: [],
  bomSaber: [],
  momentos: [],
  faq: null,
  faqsRelacionados: [],
  perguntas: [],
  foraDoEscopo: false
}
const ok: AskApi = async () => ({ status: 'ok', reply })

describe('createHelpChat', () => {
  it('follows the destination until the first message, and again after a reset', async () => {
    let address: string | null = null
    const build = vi.fn(() => createApiHost(ok, () => false, false))
    const chat = createHelpChat(() => address, build)

    expect(chat.snapshot().apiAddress).toBeNull()
    address = 'http://127.0.0.1:8000'
    expect(chat.snapshot().apiAddress).toBe(address)

    await chat.send('como?')
    address = null
    expect(chat.snapshot().apiAddress).toBe('http://127.0.0.1:8000')
    expect(chat.snapshot().messages).toHaveLength(2)

    chat.reset()
    expect(chat.snapshot()).toMatchObject({ apiAddress: null, messages: [] })
    expect(build).toHaveBeenCalledTimes(3)
  })

  it('sends to the destination of the last snapshot', async () => {
    let address: string | null = 'http://127.0.0.1:8000'
    const build = vi.fn(() => createApiHost(ok, () => false, false))
    const chat = createHelpChat(() => address, build)

    chat.snapshot()
    address = null
    await chat.send('como?')

    expect(build).toHaveBeenCalledTimes(1)
    expect(build).toHaveBeenCalledWith('http://127.0.0.1:8000')
  })

  it('drops the answer of a discarded conversation', async () => {
    const chat = createHelpChat(
      () => null,
      () => createApiHost(ok, () => false, false)
    )
    const sending = chat.send('como?')
    chat.reset()

    expect((await sending).status).toBe('error')
    expect(chat.snapshot().messages).toEqual([])
  })

  it('asks the service without analysis and summarizes without asking for a print', async () => {
    const fetch: Fetch = vi.fn(
      async () => new Response(JSON.stringify({ reply: { resposta: 'Ok', precisaSuporte: false } }))
    )
    const host = createTextHost(
      (analysis, messages, signal, support) =>
        requestChat(
          { url: 'http://127.0.0.1:1', token: 't' },
          analysis,
          messages,
          support,
          signal,
          fetch
        ),
      () => true
    )
    await host.send('como?')

    expect(JSON.parse(vi.mocked(fetch).mock.calls[0][1].body as string)).toEqual({
      messages: [{ role: 'user', content: 'como?' }],
      suporte: true
    })
    const summary = host.summary(new Date())
    expect(summary).toContain('Cliente: como?')
    expect(summary).not.toMatch(/print|Tela:/)
  })
})
