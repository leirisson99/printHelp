import { createServer } from 'node:http'
import { createAnalyzer } from './analyze.ts'
import { createApp } from './app.ts'
import { createChat } from './chat.ts'
import { loadConfig } from './config.ts'
import { createRateLimiter } from './rateLimit.ts'

const config = loadConfig(process.env)

const server = createServer(
  createApp({
    analyze: createAnalyzer(config),
    chat: createChat(config),
    tokens: config.tokens,
    allow: createRateLimiter(config.rateLimitPerMinute),
    maxImageBytes: config.maxImageBytes,
    log: (entry) => console.log(JSON.stringify({ time: new Date().toISOString(), ...entry }))
  })
)

server.listen(config.port, config.host, () => {
  console.log(`PrintHelp: serviço em http://${config.host}:${config.port} (${config.model})`)
})
