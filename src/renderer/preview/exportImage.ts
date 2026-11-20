import type { Shape, Size } from './annotations'
import { drawAnnotations } from './drawShapes'

/** Flattens the annotations into a PNG with the size of the capture. */
export async function exportAnnotatedPng(
  image: CanvasImageSource,
  size: Size,
  shapes: readonly Shape[]
): Promise<Uint8Array> {
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  drawAnnotations(context, image, size, shapes)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not encode the annotated image')
  return new Uint8Array(await blob.arrayBuffer())
}
