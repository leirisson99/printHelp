import { writeFile } from 'fs/promises'
import { CaptureError } from './capture/errors'
import { readPngSize } from './capture/png'
import type { CaptureResult } from './capture/types'

/** Returns the image sent by the renderer if it is a PNG of the size of the capture. */
export function checkAnnotatedImage(capture: CaptureResult, image: unknown): Buffer {
  if (!(image instanceof Uint8Array)) throw new Error('Annotated image is not binary data')

  const png = Buffer.from(image)
  const { width, height } = readPngSize(png)
  if (width !== capture.metadata.width || height !== capture.metadata.height) {
    throw new Error(`Annotated image has the wrong size: ${width}x${height}`)
  }
  return png
}

/**
 * Replaces the temporary capture with the annotated image sent by the renderer, so the
 * original is never saved. Throws instead of falling back to the original.
 */
export async function applyAnnotatedImage(capture: CaptureResult, image: unknown): Promise<Buffer> {
  try {
    const png = checkAnnotatedImage(capture, image)
    await writeFile(capture.path, png)
    return png
  } catch (error) {
    console.error('[preview] Could not apply the annotations', error)
    throw new CaptureError('Não foi possível salvar a imagem marcada. Nada foi salvo.')
  }
}
