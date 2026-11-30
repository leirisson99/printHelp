import { writeFile } from 'fs/promises'
import { extname, join } from 'path'
import type { SaveImageResult } from '../shared/preview'
import { checkAnnotatedImage } from './annotatedImage'
import type { CaptureResult } from './capture/types'

/** Asks where to save; resolves with null when the user gives up. */
export type AskPath = (defaultPath: string) => Promise<string | null>

export function defaultImageName(capturedAt: string): string {
  const date = new Date(capturedAt)
  const two = (value: number): string => String(value).padStart(2, '0')
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
  return `PrintHelp-${day}-${two(date.getHours())}${two(date.getMinutes())}.png`
}

/**
 * Saves a copy of what is on screen to a place chosen by the user. It does not confirm
 * the capture. `annotated` is the flattened image, or undefined without annotations.
 */
export async function saveImageAs(
  capture: CaptureResult,
  original: Buffer,
  annotated: unknown,
  folder: string,
  askPath: AskPath
): Promise<SaveImageResult> {
  try {
    // An invalid image is an error: the original is never saved in its place
    const png = annotated === undefined ? original : checkAnnotatedImage(capture, annotated)

    const chosen = await askPath(join(folder, defaultImageName(capture.metadata.capturedAt)))
    if (!chosen) return { status: 'cancelled' }
    const path = extname(chosen).toLowerCase() === '.png' ? chosen : `${chosen}.png`

    await writeFile(path, png)
    return { status: 'saved', path }
  } catch (error) {
    console.error('[preview] Could not save the image', (error as Error).name)
    return { status: 'error', message: 'Não foi possível salvar a imagem.' }
  }
}
