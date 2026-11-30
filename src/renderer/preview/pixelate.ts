import type { Point, Size } from './annotations'

const MIN_BLOCK = 24
const MAX_REGION_BLOCK = 64

export interface Region extends Size {
  x: number
  y: number
}

/** Blocks grow with the image resolution and with the height of what is being hidden. */
export function blockSize(image: Size, region: Size): number {
  const fromImage = Math.round(Math.max(image.width, image.height) / 80)
  const fromRegion = Math.min(
    Math.round(Math.min(region.width, region.height) / 3),
    MAX_REGION_BLOCK
  )
  return Math.max(MIN_BLOCK, fromImage, fromRegion)
}

/**
 * Whole pixels covering the dragged area, widened to at least one block so that a tiny
 * selection cannot keep its content.
 */
export function pixelateRegion(from: Point, to: Point, image: Size): Region {
  const axis = (a: number, b: number, max: number, min: number): [number, number] => {
    let start = Math.floor(Math.min(a, b))
    let length = Math.ceil(Math.max(a, b)) - start
    if (length < min) {
      // Grows to both sides, around what was selected
      start -= Math.floor((min - length) / 2)
      length = min
    }
    length = Math.min(length, max)
    start = Math.max(0, Math.min(start, max - length))
    return [start, length]
  }

  const dragged = { width: Math.abs(to.x - from.x), height: Math.abs(to.y - from.y) }
  const block = blockSize(image, dragged)
  const [x, width] = axis(from.x, to.x, image.width, block)
  const [y, height] = axis(from.y, to.y, image.height, block)
  return { x, y, width, height }
}

/** Block limits along one side. Every block is at least `block` long: no thin leftovers. */
function edges(length: number, block: number): number[] {
  const count = Math.max(1, Math.floor(length / block))
  return Array.from({ length: count + 1 }, (_, i) => Math.round((i * length) / count))
}

/** Replaces every block of the RGBA pixels with its average color, in place. */
export function pixelate(pixels: Uint8ClampedArray, size: Size, block: number): void {
  const columns = edges(size.width, block)
  const rows = edges(size.height, block)

  for (let row = 0; row < rows.length - 1; row++) {
    for (let column = 0; column < columns.length - 1; column++) {
      const offsets: number[] = []
      for (let y = rows[row]; y < rows[row + 1]; y++) {
        for (let x = columns[column]; x < columns[column + 1]; x++) {
          offsets.push((y * size.width + x) * 4)
        }
      }
      for (let channel = 0; channel < 4; channel++) {
        let sum = 0
        for (const offset of offsets) sum += pixels[offset + channel]
        const average = Math.round(sum / offsets.length)
        for (const offset of offsets) pixels[offset + channel] = average
      }
    }
  }
}
