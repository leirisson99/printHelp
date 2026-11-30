import { useEffect, useRef, type PointerEvent } from 'react'
import { isDrag, toImagePoint, type Point, type Shape, type Size, type Tool } from './annotations'
import { drawAnnotations } from './drawShapes'

interface Props {
  image: HTMLImageElement
  size: Size
  shapes: Shape[]
  draft: Shape | null
  tool: Tool
  color: string
  onDraft: (shape: Shape | null) => void
  onAdd: (shape: Shape) => void
  /** True while the text field is open: a click then only commits it. */
  editingText: boolean
  onPlaceText: (at: Point, screen: { x: number; y: number; scale: number }) => void
}

function AnnotationCanvas(props: Props): React.JSX.Element {
  const { image, size, shapes, draft, tool, color, onDraft, onAdd } = props
  const { editingText, onPlaceText } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const start = useRef<{ screen: Point; image: Point } | null>(null)

  useEffect(() => {
    // Pixelation reads the pixels back on every redraw
    const context = canvas.current?.getContext('2d', { willReadFrequently: true })
    if (context) drawAnnotations(context, image, size, draft ? [...shapes, draft] : shapes)
  }, [image, size, shapes, draft])

  const pointOf = (event: PointerEvent<HTMLCanvasElement>): Point =>
    toImagePoint(
      { x: event.clientX, y: event.clientY },
      event.currentTarget.getBoundingClientRect(),
      size
    )

  const shapeTo = (event: PointerEvent<HTMLCanvasElement>): Shape | null =>
    start.current ? { tool, color, from: start.current.image, to: pointOf(event) } : null

  const finish = (event: PointerEvent<HTMLCanvasElement>): void => {
    const shape = shapeTo(event)
    const origin = start.current
    start.current = null
    onDraft(null)
    if (tool === 'text') {
      if (!origin) return
      const displayed = event.currentTarget.getBoundingClientRect()
      onPlaceText(origin.image, {
        x: origin.screen.x,
        y: origin.screen.y,
        scale: displayed.width / size.width
      })
      return
    }
    if (shape && origin && isDrag(origin.screen, { x: event.clientX, y: event.clientY })) {
      onAdd(shape)
    }
  }

  return (
    <canvas
      ref={canvas}
      width={size.width}
      height={size.height}
      aria-label={`Captura de ${size.width} × ${size.height} pixels`}
      onPointerDown={(event) => {
        // The click that leaves the text field commits it and does nothing else
        if (event.button !== 0 || editingText) return
        // Keeps receiving the drag when the pointer leaves the image
        event.currentTarget.setPointerCapture(event.pointerId)
        start.current = { screen: { x: event.clientX, y: event.clientY }, image: pointOf(event) }
      }}
      onPointerMove={(event) => {
        const shape = tool === 'text' ? null : shapeTo(event)
        if (shape) onDraft(shape)
      }}
      onPointerUp={finish}
      onPointerCancel={() => {
        start.current = null
        onDraft(null)
      }}
    />
  )
}

export default AnnotationCanvas
