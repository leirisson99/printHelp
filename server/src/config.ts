export interface Config {
  host: string
  port: number
  tokens: string[]
  apiKey: string
  model: string
  rateLimitPerMinute: number
  maxImageBytes: number
}

const MIN_TOKEN_LENGTH = 32

function positiveInteger(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const value = env[name] ? Number(env[name]) : fallback
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} deve ser um inteiro > 0`)
  return value
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const tokens = (env.PRINTHELP_TOKENS ?? '')
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean)
  if (tokens.length === 0 || tokens.some((token) => token.length < MIN_TOKEN_LENGTH)) {
    throw new Error(`PRINTHELP_TOKENS precisa de credenciais com ${MIN_TOKEN_LENGTH}+ caracteres`)
  }

  const apiKey = env.OPENROUTER_API_KEY?.trim()
  if (!apiKey) throw new Error('OPENROUTER_API_KEY não foi definida')

  const model = env.PRINTHELP_MODEL || 'anthropic/claude-haiku-5.5'
  if (!model.includes('/')) {
    throw new Error(`PRINTHELP_MODEL deve ser um nome do OpenRouter (provedor/modelo): ${model}`)
  }

  return {
    host: env.HOST || '127.0.0.1',
    port: positiveInteger(env, 'PORT', 8787),
    tokens,
    apiKey,
    model,
    rateLimitPerMinute: positiveInteger(env, 'RATE_LIMIT_PER_MINUTE', 20),
    // Keeps the base64 form under 10 MB
    maxImageBytes: positiveInteger(env, 'MAX_IMAGE_BYTES', 7_000_000)
  }
}
