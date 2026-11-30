import { describe, expect, it } from 'vitest'
import { fitPosition, fontSize, wrapText } from './textLayout'

// One unit per character
const measure = (line: string): number => line.length

describe('wrapText', () => {
  it('keeps line breaks and wraps at spaces', () => {
    expect(wrapText('ação e você\naté', 7, measure)).toEqual(['ação e', 'você', 'até'])
  })

  it('splits a word wider than the line', () => {
    expect(wrapText('ab abcdefgh', 3, measure)).toEqual(['ab', 'abc', 'def', 'gh'])
  })

  it('keeps empty lines', () => {
    expect(wrapText('a\n\nb', 10, measure)).toEqual(['a', '', 'b'])
  })
})

describe('fitPosition', () => {
  const image = { width: 800, height: 600 }

  it('keeps the point when the text fits', () => {
    expect(fitPosition({ x: 100, y: 50 }, { width: 200, height: 40 }, image, 8)).toEqual({
      x: 100,
      y: 50
    })
  })

  it('moves the text back from the right and bottom edges', () => {
    expect(fitPosition({ x: 790, y: 595 }, { width: 200, height: 40 }, image, 8)).toEqual({
      x: 592,
      y: 552
    })
  })
})

describe('fontSize', () => {
  it('grows with the image and has a minimum', () => {
    expect(fontSize({ width: 300, height: 200 })).toBe(16)
    expect(fontSize({ width: 3840, height: 2160 })).toBe(64)
  })
})
