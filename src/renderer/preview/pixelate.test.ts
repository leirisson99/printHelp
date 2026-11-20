import { describe, expect, it } from 'vitest'
import { blockSize, pixelate, pixelateRegion } from './pixelate'

/** Opaque image where every pixel has a different red value. */
function gradient(width: number, height: number): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) pixels.set([i % 256, 0, 0, 255], i * 4)
  return pixels
}

const reds = (pixels: Uint8ClampedArray): number[] =>
  Array.from(pixels).filter((_, i) => i % 4 === 0)

describe('pixelate', () => {
  it('leaves one color per block, without thin leftover blocks', () => {
    // 50 px wide with 24 px blocks: two blocks of 25, never 24 + 24 + 2
    const size = { width: 50, height: 24 }
    const pixels = gradient(size.width, size.height)

    pixelate(pixels, size, 24)

    const firstRow = reds(pixels).slice(0, size.width)
    expect(new Set(firstRow.slice(0, 25)).size).toBe(1)
    expect(new Set(firstRow.slice(25)).size).toBe(1)
    expect(new Set(reds(pixels)).size).toBe(2)
  })

  it('turns a region smaller than a block into a single color', () => {
    const pixels = gradient(5, 3)

    pixelate(pixels, { width: 5, height: 3 }, 24)

    expect(new Set(reds(pixels))).toEqual(new Set([7]))
  })
})

describe('blockSize', () => {
  it('has a minimum and grows with the image and the region', () => {
    expect(blockSize({ width: 800, height: 600 }, { width: 50, height: 20 })).toBe(24)
    expect(blockSize({ width: 3840, height: 2160 }, { width: 50, height: 20 })).toBe(48)
    expect(blockSize({ width: 800, height: 600 }, { width: 400, height: 150 })).toBe(50)
    expect(blockSize({ width: 800, height: 600 }, { width: 700, height: 500 })).toBe(64)
  })
})

describe('pixelateRegion', () => {
  const image = { width: 800, height: 600 }

  it('covers partially selected pixels in any drag direction', () => {
    expect(pixelateRegion({ x: 200.4, y: 150.9 }, { x: 99.8, y: 100.2 }, image)).toEqual({
      x: 99,
      y: 100,
      width: 102,
      height: 51
    })
  })

  it('widens a tiny selection around its center', () => {
    expect(pixelateRegion({ x: 100, y: 200 }, { x: 108, y: 204 }, image)).toEqual({
      x: 92,
      y: 190,
      width: 24,
      height: 24
    })
  })

  it('keeps the widened region inside the image', () => {
    expect(pixelateRegion({ x: 799, y: 599 }, { x: 800, y: 600 }, image)).toEqual({
      x: 776,
      y: 576,
      width: 24,
      height: 24
    })
  })
})
