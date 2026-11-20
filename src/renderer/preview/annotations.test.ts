import { describe, expect, it } from 'vitest'
import {
  addShape,
  emptyHistory,
  isDrag,
  redo,
  strokeWidth,
  toImagePoint,
  undo,
  type Shape
} from './annotations'

const shape = (x: number): Shape => ({
  tool: 'rect',
  color: 'red',
  from: { x: 0, y: 0 },
  to: { x, y: x }
})

describe('history', () => {
  it('undoes and redoes in order', () => {
    const two = addShape(addShape(emptyHistory, shape(1)), shape(2))

    expect(undo(two).shapes).toEqual([shape(1)])
    expect(redo(undo(undo(two))).shapes).toEqual([shape(1)])
    expect(redo(redo(undo(undo(two))))).toEqual(two)
  })

  it('does nothing when there is nothing to undo or redo', () => {
    expect(undo(emptyHistory)).toBe(emptyHistory)
    expect(redo(emptyHistory)).toBe(emptyHistory)
  })

  it('drops the redo list when a shape is added', () => {
    const history = addShape(undo(addShape(emptyHistory, shape(1))), shape(2))

    expect(history).toEqual({ shapes: [shape(2)], undone: [] })
  })
})

describe('toImagePoint', () => {
  const displayed = { left: 10, top: 20, width: 500, height: 250 }
  const image = { width: 2000, height: 1000 }

  it('scales from the displayed size to image pixels', () => {
    expect(toImagePoint({ x: 260, y: 145 }, displayed, image)).toEqual({ x: 1000, y: 500 })
  })

  it('limits the point to the image', () => {
    expect(toImagePoint({ x: -50, y: 900 }, displayed, image)).toEqual({ x: 0, y: 1000 })
  })
})

describe('isDrag and strokeWidth', () => {
  it('ignores a click', () => {
    expect(isDrag({ x: 5, y: 5 }, { x: 6, y: 6 })).toBe(false)
    expect(isDrag({ x: 5, y: 5 }, { x: 5, y: 15 })).toBe(true)
  })

  it('grows with the image and has a minimum', () => {
    expect(strokeWidth({ width: 100, height: 50 })).toBe(3)
    expect(strokeWidth({ width: 3000, height: 2000 })).toBe(10)
  })
})
