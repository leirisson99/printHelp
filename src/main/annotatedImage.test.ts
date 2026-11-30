import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyAnnotatedImage } from './annotatedImage'
import type { CaptureResult } from './capture/types'

// PNG headers with the given size
const png = (width: number, height: number): Uint8Array => {
  const data = Buffer.from('89504e470d0a1a0a0000000d494844520000000000000000', 'hex')
  data.writeUInt32BE(width, 16)
  data.writeUInt32BE(height, 20)
  return new Uint8Array(data)
}

describe('applyAnnotatedImage', () => {
  let dir: string
  let capture: CaptureResult

  beforeEach(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    dir = await mkdtemp(join(tmpdir(), 'printhelp-'))
    const path = join(dir, 'capture.png')
    await writeFile(path, 'original')
    capture = { id: 'a', path, metadata: { width: 300, height: 200 } as CaptureResult['metadata'] }
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('overwrites the temporary capture', async () => {
    await applyAnnotatedImage(capture, png(300, 200))

    expect(await readFile(capture.path)).toEqual(Buffer.from(png(300, 200)))
  })

  it.each([
    ['another size', png(10, 10)],
    ['not a PNG', new Uint8Array([1, 2, 3])],
    ['not binary', 'image']
  ])('rejects an image that is %s', async (_, image) => {
    await expect(applyAnnotatedImage(capture, image)).rejects.toThrow('Nada foi salvo')
    expect(await readFile(capture.path, 'utf8')).toBe('original')
  })

  it('reports a write failure', async () => {
    capture.path = join(dir, 'missing', 'capture.png')

    await expect(applyAnnotatedImage(capture, png(300, 200))).rejects.toThrow('Nada foi salvo')
  })
})
