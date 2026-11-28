import { stepNumber, stepRadius, strokeWidth, type Shape, type Size } from './annotations'
import { blockSize, pixelate, pixelateRegion } from './pixelate'
import { fitPosition, fontSize, wrapText } from './textLayout'

function drawArrow(context: CanvasRenderingContext2D, shape: Shape, width: number): void {
  const { from, to } = shape
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  const head = Math.min(width * 5, length)
  const spread = Math.PI / 7

  // The line stops inside the head, so it does not show past the tip
  context.beginPath()
  context.moveTo(from.x, from.y)
  context.lineTo(to.x - Math.cos(angle) * head * 0.8, to.y - Math.sin(angle) * head * 0.8)
  context.stroke()

  context.beginPath()
  context.moveTo(to.x, to.y)
  context.lineTo(to.x - Math.cos(angle - spread) * head, to.y - Math.sin(angle - spread) * head)
  context.lineTo(to.x - Math.cos(angle + spread) * head, to.y - Math.sin(angle + spread) * head)
  context.closePath()
  context.fill()
}

/** Overwrites what is already on the canvas, including earlier shapes. */
function drawPixelation(context: CanvasRenderingContext2D, shape: Shape, size: Size): void {
  const region = pixelateRegion(shape.from, shape.to, size)
  const data = context.getImageData(region.x, region.y, region.width, region.height)
  const dragged = {
    width: Math.abs(shape.to.x - shape.from.x),
    height: Math.abs(shape.to.y - shape.from.y)
  }
  pixelate(data.data, region, blockSize(size, dragged))
  context.putImageData(data, region.x, region.y)
}

/** Text with an outline, so it reads over light and dark areas. */
function drawText(context: CanvasRenderingContext2D, shape: Shape, size: Size): void {
  const height = fontSize(size)
  const lineHeight = Math.round(height * 1.25)
  const margin = Math.round(height / 4)

  context.save()
  context.font = `bold ${height}px sans-serif`
  context.textBaseline = 'top'
  const measure = (line: string): number => context.measureText(line).width
  const lines = wrapText(shape.text ?? '', size.width - margin * 2, measure)
  const block = { width: Math.max(...lines.map(measure)), height: lines.length * lineHeight }
  const { x, y } = fitPosition(shape.from, block, size, margin)

  context.lineWidth = Math.max(3, height / 5)
  // Yellow needs a dark outline; the other colors need a light one
  context.strokeStyle = shape.color === '#eab308' ? '#000' : '#fff'
  context.fillStyle = shape.color
  lines.forEach((line, index) => {
    context.strokeText(line, x, y + index * lineHeight)
    context.fillText(line, x, y + index * lineHeight)
  })
  context.restore()
}

/** Numbered circle, to show the order of things. */
function drawStep(
  context: CanvasRenderingContext2D,
  shape: Shape,
  number: number,
  size: Size
): void {
  const radius = stepRadius(size)
  context.save()
  context.beginPath()
  context.arc(shape.from.x, shape.from.y, radius, 0, Math.PI * 2)
  context.fillStyle = shape.color
  context.fill()
  context.fillStyle = shape.color === '#eab308' ? '#000' : '#fff'
  context.font = `bold ${radius}px sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(String(number), shape.from.x, shape.from.y)
  context.restore()
}

/** Draws the image and then the shapes, both for the screen and for the saved file. */
export function drawAnnotations(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  size: Size,
  shapes: readonly Shape[]
): void {
  context.clearRect(0, 0, size.width, size.height)
  context.drawImage(image, 0, 0, size.width, size.height)

  context.lineCap = 'round'
  context.lineJoin = 'round'

  for (const [index, shape] of shapes.entries()) {
    const { from, to } = shape
    const width = strokeWidth(size, shape.thickness)
    context.lineWidth = width
    context.strokeStyle = shape.color
    context.fillStyle = shape.color

    if (shape.tool === 'pixelate') {
      drawPixelation(context, shape, size)
      continue
    }

    if (shape.tool === 'step') {
      drawStep(context, shape, stepNumber(shapes, index), size)
      continue
    }

    if (shape.tool === 'text') {
      drawText(context, shape, size)
      continue
    }

    if (shape.tool === 'arrow') {
      drawArrow(context, shape, width)
      continue
    }

    context.beginPath()
    if (shape.tool === 'rect') {
      context.rect(from.x, from.y, to.x - from.x, to.y - from.y)
    } else {
      context.ellipse(
        (from.x + to.x) / 2,
        (from.y + to.y) / 2,
        Math.abs(to.x - from.x) / 2,
        Math.abs(to.y - from.y) / 2,
        0,
        0,
        Math.PI * 2
      )
    }
    context.stroke()
  }
}
