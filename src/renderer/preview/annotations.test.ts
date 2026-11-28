import { describe, expect, it } from 'vitest'
import {
  addShape,
  emptyHistory,
  hitTest,
  isDrag,
  isMovable,
  moveShape,
  redo,
  removeShape,
  replaceShape,
  shapeName,
  stepNumber,
  strokeWidth,
  toImagePoint,
  undo,
  type Shape
} from './annotations'

const shape = (x: number, tool: Shape['tool'] = 'rect'): Shape => ({
  tool,
  color: 'red',
  from: { x: 0, y: 0 },
  to: { x, y: x }
})
const image = { width: 800, height: 600 }

describe('history', () => {
  it('undoes and redoes adding, moving and deleting', () => {
    let history = addShape(addShape(emptyHistory, shape(1)), shape(2))
    history = replaceShape(history, 0, shape(9))
    history = removeShape(history, 1)
    expect(history.shapes).toEqual([shape(9)])

    history = undo(history)
    expect(history.shapes).toEqual([shape(9), shape(2)])
    history = undo(history)
    expect(history.shapes).toEqual([shape(1), shape(2)])
    expect(redo(redo(history)).shapes).toEqual([shape(9)])
  })

  it('does nothing when there is nothing to change', () => {
    expect(undo(emptyHistory)).toBe(emptyHistory)
    expect(redo(emptyHistory)).toBe(emptyHistory)
    expect(removeShape(emptyHistory, 0)).toBe(emptyHistory)
    expect(replaceShape(emptyHistory, 3, shape(1))).toBe(emptyHistory)
  })

  it('drops the redo list after a new change', () => {
    const history = addShape(undo(addShape(emptyHistory, shape(1))), shape(2))

    expect(history.shapes).toEqual([shape(2)])
    expect(history.future).toEqual([])
  })
})

describe('steps and names', () => {
  const shapes = [shape(0, 'step'), shape(5), shape(0, 'step'), shape(9, 'pixelate')]

  it('numbers the steps in order', () => {
    expect([stepNumber(shapes, 0), stepNumber(shapes, 2)]).toEqual([1, 2])
    expect(stepNumber(shapes.slice(2), 0)).toBe(1)
  })

  it('names the annotations', () => {
    expect(shapes.map((_, index) => shapeName(shapes, index))).toEqual([
      'Passo 1',
      'Retângulo',
      'Passo 2',
      'Área pixelada'
    ])
    expect(shapeName([{ ...shape(0, 'text'), text: 'a\nb' }], 0)).toBe('Texto: a b')
  })
})

describe('hitTest', () => {
  const box: Shape = { ...shape(100), from: { x: 100, y: 100 }, to: { x: 200, y: 200 } }
  const arrow: Shape = { ...box, tool: 'arrow' }

  it('picks the topmost shape under the point', () => {
    expect(hitTest([box, box], { x: 150, y: 150 }, image, 4)).toBe(1)
    expect(hitTest([box], { x: 300, y: 150 }, image, 4)).toBeNull()
  })

  it('only picks an arrow near its line', () => {
    expect(hitTest([arrow], { x: 150, y: 151 }, image, 4)).toBe(0)
    expect(hitTest([arrow], { x: 195, y: 105 }, image, 4)).toBeNull()
  })
})

describe('moveShape', () => {
  it('moves both points and stops at the borders', () => {
    const box: Shape = { ...shape(0), from: { x: 700, y: 500 }, to: { x: 780, y: 560 } }

    expect(moveShape(box, -10, 5, image)).toMatchObject({
      from: { x: 690, y: 505 },
      to: { x: 770, y: 565 }
    })
    expect(moveShape(box, 100, 100, image)).toMatchObject({ to: { x: 800, y: 600 } })
  })

  it('does not allow moving a pixelated area', () => {
    expect(isMovable(shape(1, 'pixelate'))).toBe(false)
    expect(isMovable(shape(1))).toBe(true)
  })
})

describe('toImagePoint, isDrag and strokeWidth', () => {
  const displayed = { left: 10, top: 20, width: 500, height: 250 }
  const large = { width: 2000, height: 1000 }

  it('scales from the displayed size and limits to the image', () => {
    expect(toImagePoint({ x: 260, y: 145 }, displayed, large)).toEqual({ x: 1000, y: 500 })
    expect(toImagePoint({ x: -50, y: 900 }, displayed, large)).toEqual({ x: 0, y: 1000 })
  })

  it('ignores a click', () => {
    expect(isDrag({ x: 5, y: 5 }, { x: 6, y: 6 })).toBe(false)
    expect(isDrag({ x: 5, y: 5 }, { x: 5, y: 15 })).toBe(true)
  })

  it('follows the image size and the chosen thickness', () => {
    expect(strokeWidth({ width: 100, height: 50 })).toBe(3)
    expect(strokeWidth({ width: 3000, height: 2000 })).toBe(10)
    expect(strokeWidth({ width: 3000, height: 2000 }, 6)).toBe(20)
    expect(strokeWidth({ width: 100, height: 50 }, 1)).toBe(1)
  })
})
