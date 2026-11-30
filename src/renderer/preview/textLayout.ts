import type { Point, Size } from './annotations'

/** Text size follows the image, not the window. */
export function fontSize(image: Size): number {
  return Math.max(16, Math.round(Math.max(image.width, image.height) / 60))
}

/** Breaks the text into lines no wider than `maxWidth`, splitting words only when needed. */
export function wrapText(
  text: string,
  maxWidth: number,
  measure: (line: string) => number
): string[] {
  return text.split('\n').flatMap((paragraph) => {
    const lines: string[] = []
    let line = ''
    for (const word of paragraph.split(' ')) {
      const joined = line ? `${line} ${word}` : word
      if (measure(joined) <= maxWidth) {
        line = joined
        continue
      }
      if (line) lines.push(line)
      line = ''
      for (const character of word) {
        if (line && measure(line + character) > maxWidth) {
          lines.push(line)
          line = ''
        }
        line += character
      }
    }
    return [...lines, line]
  })
}

/** Moves the text block so that it stays inside the image. */
export function fitPosition(point: Point, block: Size, image: Size, margin: number): Point {
  const fit = (value: number, length: number, max: number): number =>
    Math.max(margin, Math.min(value, max - length - margin))
  return {
    x: fit(point.x, block.width, image.width),
    y: fit(point.y, block.height, image.height)
  }
}
