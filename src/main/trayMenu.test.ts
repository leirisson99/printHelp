import { describe, expect, it } from 'vitest'
import { captureMenuItems } from './trayMenu'

describe('captureMenuItems', () => {
  it('has no separate window item on Wayland', () => {
    expect(captureMenuItems(true).map((item) => item.mode)).toEqual(['area', 'screen'])
  })

  it('offers the three modes elsewhere', () => {
    expect(captureMenuItems(false).map((item) => item.mode)).toEqual(['area', 'window', 'screen'])
  })
})
