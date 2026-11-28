import { describe, expect, it } from 'vitest'
import { loadConfig } from './config.ts'

const env = { PRINTHELP_TOKENS: 'a'.repeat(32), OPENROUTER_API_KEY: 'key' }

describe('loadConfig', () => {
  it('has safe defaults', () => {
    expect(loadConfig(env)).toMatchObject({
      host: '127.0.0.1',
      model: 'anthropic/claude-haiku-5.5'
    })
  })

  it.each([
    {},
    { ...env, PRINTHELP_TOKENS: 'curta' },
    { ...env, OPENROUTER_API_KEY: '' },
    { ...env, PRINTHELP_MODEL: 'claude-haiku-5-5' },
    { ...env, RATE_LIMIT_PER_MINUTE: '0' }
  ])('refuses to start with %o', (invalid) => {
    expect(() => loadConfig(invalid)).toThrow()
  })
})
