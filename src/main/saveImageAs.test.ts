import { access, mkdtemp, readFile, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CaptureResult } from './capture/types'
import { defaultImageName, saveImageAs } from './saveImageAs'

// PNG header with the given size
const png = (width: number, height: number, extra = ''): Buffer => {
  const data = Buffer.from('89504e470d0a1a0a0000000d494844520000000000000000', 'hex')
  data.writeUInt32BE(width, 16)
  data.writeUInt32BE(height, 20)
  return Buffer.concat([data, Buffer.from(extra)])
}
const original = png(300, 200)
const capture = {
  metadata: { width: 300, height: 200, capturedAt: new Date(2026, 10, 28, 9, 5).toISOString() }
} as CaptureResult

describe('saveImageAs', () => {
  let dir: string

  beforeEach(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    dir = await mkdtemp(join(tmpdir(), 'printhelp-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('suggests a name with the date and saves the original without annotations', async () => {
    const askPath = vi.fn(async (suggested: string) => suggested)

    const result = await saveImageAs(capture, original, undefined, dir, askPath)

    const path = join(dir, 'PrintHelp-2026-11-28-0905.png')
    expect(askPath).toHaveBeenCalledWith(path)
    expect(result).toEqual({ status: 'saved', path })
    expect(await readFile(path)).toEqual(original)
  })

  it('saves the annotated image and adds the extension', async () => {
    const annotated = png(300, 200, 'pixelado')

    const result = await saveImageAs(capture, original, new Uint8Array(annotated), dir, async () =>
      join(dir, 'nome')
    )

    expect(result).toEqual({ status: 'saved', path: join(dir, 'nome.png') })
    expect(await readFile(join(dir, 'nome.png'))).toEqual(annotated)
  })

  it('writes nothing when cancelled', async () => {
    expect(await saveImageAs(capture, original, undefined, dir, async () => null)).toEqual({
      status: 'cancelled'
    })
    await expect(access(join(dir, defaultImageName(capture.metadata.capturedAt)))).rejects.toThrow()
  })

  it('never saves the original in place of an invalid annotated image', async () => {
    const askPath = vi.fn(async () => join(dir, 'x.png'))

    const result = await saveImageAs(capture, original, new Uint8Array([1]), dir, askPath)

    expect(result.status).toBe('error')
    expect(askPath).not.toHaveBeenCalled()
  })

  it('reports a write failure', async () => {
    const result = await saveImageAs(capture, original, undefined, dir, async () =>
      join(dir, 'missing', 'x.png')
    )

    expect(result.status).toBe('error')
  })
})
