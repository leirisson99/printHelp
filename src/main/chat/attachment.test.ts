import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CaptureResult } from '../capture/types'
import {
  analyzeThenSay,
  attachmentMessage,
  createAttachments,
  type AttachmentDeps
} from './attachment'

// PNG header with the given size
const png = (width: number, height: number, extra = ''): Buffer => {
  const data = Buffer.from('89504e470d0a1a0a0000000d494844520000000000000000', 'hex')
  data.writeUInt32BE(width, 16)
  data.writeUInt32BE(height, 20)
  return Buffer.concat([data, Buffer.from(extra)])
}
const analysis = { tela: 'Outra tela', erro: { mensagem: 'Falhou', codigo: 'E2' }, contexto: 'c' }

describe('attachments', () => {
  let dir: string
  let capture: CaptureResult
  type Analyze = Parameters<typeof analyzeThenSay>[0]
  type Say = Parameters<typeof analyzeThenSay>[1]
  let deps: Omit<AttachmentDeps, 'deliver'> & { analyze: Analyze; say: Say }
  const attach = (): ReturnType<typeof createAttachments> =>
    createAttachments({ ...deps, deliver: analyzeThenSay(deps.analyze, deps.say) })

  beforeEach(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    dir = await mkdtemp(join(tmpdir(), 'printhelp-'))
    const path = join(dir, 'a.png')
    await writeFile(path, png(300, 200))
    capture = { id: 'a', path, metadata: { width: 300, height: 200 } as CaptureResult['metadata'] }
    deps = {
      capture: vi.fn(async () => capture),
      discard: vi.fn(async () => {}),
      analyze: vi.fn(async () => ({ status: 'ok' as const, analysis })),
      say: vi.fn(async () => ({ status: 'ok' as const, snapshot: {} as never }))
    }
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('captures, discards the file and sends only the reading to the chat', async () => {
    const attachments = attach()

    expect(await attachments.start()).toMatchObject({ status: 'ok', width: 300, height: 200 })
    expect(deps.discard).toHaveBeenCalledWith(capture)
    expect(deps.analyze).not.toHaveBeenCalled()

    expect((await attachments.send(undefined)).status).toBe('ok')
    expect(deps.say).toHaveBeenCalledWith(attachmentMessage(analysis))
    // Nothing is left to send twice
    expect((await attachments.send(undefined)).status).toBe('error')
  })

  it('analyzes the pixelated image instead of the original', async () => {
    const attachments = attach()
    await attachments.start()
    const annotated = png(300, 200, 'pixelado')

    await attachments.send(new Uint8Array(annotated))

    expect(vi.mocked(deps.analyze).mock.calls[0][0]).toEqual(annotated)
  })

  it('sends nothing when the annotated image is invalid or after cancelling', async () => {
    const attachments = attach()
    await attachments.start()
    expect((await attachments.send(new Uint8Array([1]))).status).toBe('error')
    attachments.cancel()
    expect((await attachments.send(undefined)).status).toBe('error')

    expect(deps.analyze).not.toHaveBeenCalled()
    expect(deps.say).not.toHaveBeenCalled()
  })

  it('keeps the image to try again when the analysis fails', async () => {
    deps.analyze = vi
      .fn()
      .mockResolvedValueOnce({ status: 'error', message: 'sem conexão' })
      .mockResolvedValue({ status: 'ok', analysis })
    const attachments = attach()
    await attachments.start()

    expect(await attachments.send(undefined)).toEqual({ status: 'error', message: 'sem conexão' })
    expect(deps.say).not.toHaveBeenCalled()
    expect((await attachments.send(undefined)).status).toBe('ok')
  })

  it('reports a cancelled capture', async () => {
    deps.capture = vi.fn(async () => null)

    expect(await attach().start()).toEqual({ status: 'cancelled' })
  })

  it('keeps the message within the limit of the service', () => {
    const message = attachmentMessage({ ...analysis, contexto: 'a'.repeat(5000) })

    expect(message.length).toBe(2000)
    expect(message).toContain('E2: Falhou')
  })
})
