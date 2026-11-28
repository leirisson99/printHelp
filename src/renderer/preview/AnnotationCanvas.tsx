import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  hitTest,
  isDrag,
  isMovable,
  moveShape,
  shapeBounds,
  toImagePoint,
  type Point,
  type Shape,
  type Size,
  type Tool
} from './annotations'
import { drawAnnotations } from './drawShapes'

interface Props {
  image: HTMLImageElement
  size: Size
  shapes: Shape[]
  tool: Tool
  color: string
  thickness: number
  selected: number | null
  /** True while the text field is open: a click then only commits it. */
  editingText: boolean
  /** True during a drag, when what is on screen is not in the history yet. */
  onBusy: (busy: boolean) => void
  onAdd: (shape: Shape) => void
  onSelect: (index: number | null) => void
  onMove: (index: number, shape: Shape) => void
  onPlaceText: (at: Point, screen: { x: number; y: number; scale: number }) => void
  /** How large the image appears, as a fraction of its real size. */
  onScale: (scale: number) => void
}

interface Drag {
  screen: Point
  image: Point
  /** Shape being moved, with the select tool. */
  moving: number | null
}

/** The shape as it would be with the pointer at `end`. */
function draggedShape(
  props: Pick<Props, 'shapes' | 'tool' | 'color' | 'thickness' | 'size'>,
  drag: Drag,
  end: Point
): Shape | null {
  if (props.tool === 'select') {
    const shape = drag.moving === null ? undefined : props.shapes[drag.moving]
    if (!shape || !isMovable(shape)) return null
    return moveShape(shape, end.x - drag.image.x, end.y - drag.image.y, props.size)
  }
  if (props.tool === 'text' || props.tool === 'step') return null
  return {
    tool: props.tool,
    color: props.color,
    thickness: props.thickness,
    from: drag.image,
    to: end
  }
}

function AnnotationCanvas(props: Props): React.JSX.Element {
  const { image, size, shapes, tool, selected, onScale } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<Drag | null>(null)
  const [preview, setPreview] = useState<{ shape: Shape; moving: number | null } | null>(null)

  useEffect(() => {
    // Pixelation reads the pixels back on every redraw
    const context = canvas.current?.getContext('2d', { willReadFrequently: true })
    if (!context) return

    const shown = !preview
      ? shapes
      : preview.moving === null
        ? [...shapes, preview.shape]
        : shapes.map((shape, index) => (index === preview.moving ? preview.shape : shape))
    drawAnnotations(context, image, size, shown)

    // The selection outline is only on screen: the saved file is drawn separately
    const highlighted = selected === null ? undefined : shown[selected]
    if (highlighted) {
      const { x, y, width, height } = shapeBounds(highlighted, size)
      const scale = size.width / (canvas.current?.clientWidth || size.width)
      context.save()
      context.strokeStyle = '#2457d6'
      context.lineWidth = 2 * scale
      context.setLineDash([6 * scale, 4 * scale])
      context.strokeRect(x - 4 * scale, y - 4 * scale, width + 8 * scale, height + 8 * scale)
      context.restore()
    }
  }, [image, size, shapes, preview, selected])

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const observer = new ResizeObserver(() => onScale(element.clientWidth / size.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [size, onScale])

  const pointOf = (event: PointerEvent<HTMLCanvasElement>): Point =>
    toImagePoint(
      { x: event.clientX, y: event.clientY },
      event.currentTarget.getBoundingClientRect(),
      size
    )

  const stop = (): void => {
    drag.current = null
    setPreview(null)
    props.onBusy(false)
  }

  const finish = (event: PointerEvent<HTMLCanvasElement>): void => {
    const origin = drag.current
    if (!origin) return
    const end = pointOf(event)
    const dragged = isDrag(origin.screen, { x: event.clientX, y: event.clientY })
    const displayed = event.currentTarget.getBoundingClientRect()
    stop()

    if (tool === 'text') {
      props.onPlaceText(origin.image, { ...origin.screen, scale: displayed.width / size.width })
      return
    }
    if (tool === 'step') {
      const { color, thickness } = props
      props.onAdd({ tool: 'step', color, thickness, from: origin.image, to: origin.image })
      return
    }
    const shape = draggedShape(props, origin, end)
    if (!shape || !dragged) return
    if (origin.moving === null) props.onAdd(shape)
    else props.onMove(origin.moving, shape)
  }

  return (
    <canvas
      ref={canvas}
      className={tool === 'select' ? 'selecting' : undefined}
      width={size.width}
      height={size.height}
      aria-label={`Captura de ${size.width} × ${size.height} pixels`}
      onPointerDown={(event) => {
        // The click that leaves the text field commits it and does nothing else
        if (event.button !== 0 || props.editingText) return
        // Keeps receiving the drag when the pointer leaves the image
        event.currentTarget.setPointerCapture(event.pointerId)
        const point = pointOf(event)
        let moving: number | null = null
        if (tool === 'select') {
          const tolerance = 8 * (size.width / event.currentTarget.clientWidth)
          moving = hitTest(shapes, point, size, tolerance)
          props.onSelect(moving)
        }
        drag.current = { screen: { x: event.clientX, y: event.clientY }, image: point, moving }
        props.onBusy(true)
      }}
      onPointerMove={(event) => {
        const origin = drag.current
        if (!origin || !isDrag(origin.screen, { x: event.clientX, y: event.clientY })) return
        const shape = draggedShape(props, origin, pointOf(event))
        if (shape) setPreview({ shape, moving: origin.moving })
      }}
      onPointerUp={finish}
      onPointerCancel={stop}
    />
  )
}

export default AnnotationCanvas
