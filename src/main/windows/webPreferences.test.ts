import { describe, expect, it } from 'vitest'
import { secureWebPreferences } from './webPreferences'

describe('secureWebPreferences', () => {
  it('isolates the renderer from Node', () => {
    expect(secureWebPreferences('/preload.js')).toMatchObject({
      preload: '/preload.js',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    })
  })
})
