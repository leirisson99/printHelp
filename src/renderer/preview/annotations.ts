// Annotations are kept in image pixels, so they do not depend on the window size
import { fitPosition, fontSize } from './textLayout'

export type Tool = 'select' | 'arrow' | 'rect' | 'ellipse' | 'text' | 'step' | 'pixelate'

export interface Point {
  x: number
  y: number
}

export interface Shape {
  tool: Exclude<Tool, 'select'>
  color: string
  from: Point
  /** Same as `from` for text and steps, which are placed on a single point. */
  to: Point
  /** Only for the text tool. */
  text?: string
  /** Line thickness chosen by the user, from MIN to MAX_THICKNESS. */
  thickness?: number
}

export interface Size {
  width: number
  height: number
}

/** Snapshots of the list of shapes, so that adding, moving and deleting can be undone. */
export interface History {
  shapes: Shape[]
  past: Shape[][]
  future: Shape[][]
}

export const COLORS = [
  { name: 'Laranja', value: '#ea580c' },
  { name: 'Azul', value: '#2563eb' },
  { name: 'Amarelo', value: '#eab308' },
  { name: 'Preto', value: '#111827' }
] as const

export const MIN_THICKNESS = 1
export const MAX_THICKNESS = 8
export const DEFAULT_THICKNESS = 3

export const emptyHistory: History = { shapes: [], past: [], future: [] }

/** A new change discards what could be redone. */
function change(history: History, shapes: Shape[]): History {
  return { shapes, past: [...history.past, history.shapes], future: [] }
}

export function addShape(history: History, shape: Shape): History {
  return change(history, [...history.shapes, shape])
}

export function replaceShape(history: History, index: number, shape: Shape): History {
  if (!history.shapes[index]) return history
  return change(
    history,
    history.shapes.map((current, i) => (i === index ? shape : current))
  )
}

export function removeShape(history: History, index: number): History {
  if (!history.shapes[index]) return history
  return change(
    history,
    history.shapes.filter((_, i) => i !== index)
  )
}

export function undo(history: History): History {
  const shapes = history.past.at(-1)
  if (!shapes) return history
  return {
    shapes,
    past: history.past.slice(0, -1),
    future: [...history.future, history.shapes]
  }
}

export function redo(history: History): History {
  const shapes = history.future.at(-1)
  if (!shapes) return history
  return {
    shapes,
    past: [...history.past, history.shapes],
    future: history.future.slice(0, -1)
  }
}

/** Number shown by the step at `index`: steps are numbered in the order they appear. */
export function stepNumber(shapes: readonly Shape[], index: number): number {
  return shapes.slice(0, index + 1).filter((shape) => shape.tool === 'step').length
}

export function stepRadius(image: Size): number {
  return Math.round(fontSize(image) * 0.8)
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

export function strokeWidth(image: Size, thickness: number = DEFAULT_THICKNESS): number {
  const normal = Math.max(3, Math.round(Math.max(image.width, image.height) / 300))
  return Math.max(1, Math.round((normal * thickness) / DEFAULT_THICKNESS))
}

export interface Bounds extends Size {
  x: number
  y: number
}

/** Area a shape occupies. Text is estimated, which is enough to click and highlight it. */
export function shapeBounds(shape: Shape, image: Size): Bounds {
  if (shape.tool === 'step') {
    const radius = stepRadius(image)
    return {
      x: shape.from.x - radius,
      y: shape.from.y - radius,
      width: radius * 2,
      height: radius * 2
    }
  }
  if (shape.tool === 'text') {
    const height = fontSize(image)
    const lines = (shape.text ?? '').split('\n')
    const block = {
      width: Math.min(image.width, Math.max(...lines.map((line) => line.length)) * height * 0.6),
      height: lines.length * height * 1.25
    }
    return { ...fitPosition(shape.from, block, image, Math.round(height / 4)), ...block }
  }
  return {
    x: Math.min(shape.from.x, shape.to.x),
    y: Math.min(shape.from.y, shape.to.y),
    width: Math.abs(shape.to.x - shape.from.x),
    height: Math.abs(shape.to.y - shape.from.y)
  }
}

function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = dx * dx + dy * dy
  const t = length ? ((point.x - a.x) * dx + (point.y - a.y) * dy) / length : 0
  const along = Math.min(1, Math.max(0, t))
  return Math.hypot(point.x - (a.x + dx * along), point.y - (a.y + dy * along))
}

/** Index of the topmost shape at the point, or null. */
export function hitTest(
  shapes: readonly Shape[],
  point: Point,
  image: Size,
  tolerance: number
): number | null {
  for (let index = shapes.length - 1; index >= 0; index--) {
    const shape = shapes[index]
    if (shape.tool === 'arrow') {
      if (distanceToSegment(point, shape.from, shape.to) <= tolerance) return index
      continue
    }
    const { x, y, width, height } = shapeBounds(shape, image)
    if (
      point.x >= x - tolerance &&
      point.x <= x + width + tolerance &&
      point.y >= y - tolerance &&
      point.y <= y + height + tolerance
    ) {
      return index
    }
  }
  return null
}

/** A hidden area only moves by deleting it: dragging it would uncover the data. */
export const isMovable = (shape: Shape): boolean => shape.tool !== 'pixelate'

/** Moves a shape, keeping both of its points inside the image. */
export function moveShape(shape: Shape, dx: number, dy: number, image: Size): Shape {
  const limit = (delta: number, a: number, b: number, max: number): number =>
    Math.min(Math.max(delta, -Math.min(a, b)), max - Math.max(a, b))
  const x = limit(dx, shape.from.x, shape.to.x, image.width)
  const y = limit(dy, shape.from.y, shape.to.y, image.height)
  return {
    ...shape,
    from: { x: shape.from.x + x, y: shape.from.y + y },
    to: { x: shape.to.x + x, y: shape.to.y + y }
  }
}

/** Name shown in the list of annotations. */
export function shapeName(shapes: readonly Shape[], index: number): string {
  const shape = shapes[index]
  switch (shape.tool) {
    case 'arrow':
      return 'Seta'
    case 'rect':
      return 'Retângulo'
    case 'ellipse':
      return 'Círculo'
    case 'pixelate':
      return 'Área pixelada'
    case 'step':
      return `Passo ${stepNumber(shapes, index)}`
    case 'text':
      return `Texto: ${(shape.text ?? '').replaceAll('\n', ' ')}`
  }
}
