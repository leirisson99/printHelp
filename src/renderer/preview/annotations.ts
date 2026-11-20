// Annotations are kept in image pixels, so they do not depend on the window size

export type Tool = 'arrow' | 'rect' | 'ellipse' | 'pixelate' | 'text'

export interface Point {
  x: number
  y: number
}

export interface Shape {
  tool: Tool
  color: string
  from: Point
  to: Point
  /** Only for the text tool, which is placed at `from`. */
  text?: string
}

export interface Size {
  width: number
  height: number
}

export interface History {
  shapes: Shape[]
  undone: Shape[]
}

export const COLORS = [
  { name: 'Vermelho', value: '#e5262b' },
  { name: 'Amarelo', value: '#ffc400' },
  { name: 'Verde', value: '#1fa34a' },
  { name: 'Azul', value: '#1c6dd0' }
] as const

export const emptyHistory: History = { shapes: [], undone: [] }

/** A new shape discards what could be redone. */
export function addShape(history: History, shape: Shape): History {
  return { shapes: [...history.shapes, shape], undone: [] }
}

export function undo(history: History): History {
  const last = history.shapes.at(-1)
  if (!last) return history
  return { shapes: history.shapes.slice(0, -1), undone: [...history.undone, last] }
}

export function redo(history: History): History {
  const next = history.undone.at(-1)
  if (!next) return history
  return { shapes: [...history.shapes, next], undone: history.undone.slice(0, -1) }
}

/** Converts a pointer position to image pixels, limited to the image. */
export function toImagePoint(
  pointer: Point,
  displayed: { left: number; top: number; width: number; height: number },
  image: Size
): Point {
  const clamp = (value: number, max: number): number => Math.min(Math.max(value, 0), max)
  return {
    x: clamp(((pointer.x - displayed.left) / displayed.width) * image.width, image.width),
    y: clamp(((pointer.y - displayed.top) / displayed.height) * image.height, image.height)
  }
}

/** Distinguishes a drag from a click, measured on screen. */
export function isDrag(start: Point, end: Point): boolean {
  return Math.hypot(end.x - start.x, end.y - start.y) >= 4
}

export function strokeWidth(image: Size): number {
  return Math.max(3, Math.round(Math.max(image.width, image.height) / 300))
}
