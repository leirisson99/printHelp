import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, RequestListener, ServerResponse } from 'node:http'
import type { Analyze } from './analyze.ts'
import { ServiceError } from './errors.ts'
import { checkPng } from './png.ts'

export interface AppDeps {
  analyze: Analyze
  tokens: string[]
  allow: (key: string) => boolean
  maxImageBytes: number
  /** One entry per request. Never receives the image, the text read from it or a credential. */
  log: (entry: Record<string, unknown>) => void
}

const digest = (value: string): Buffer => createHash('sha256').update(value).digest()

/** Returns the position of the accepted token, used to identify it without logging it. */
function authenticate(request: IncomingMessage, tokens: string[]): number {
  const [scheme, token] = (request.headers.authorization ?? '').split(' ')
  if (scheme === 'Bearer' && token) {
    const given = digest(token)
    const index = tokens.findIndex((accepted) => timingSafeEqual(digest(accepted), given))
    if (index >= 0) return index
  }
  throw new ServiceError('unauthorized')
}

/** Reads the body, stopping as soon as it passes the limit. */
async function readBody(request: IncomingMessage, limit: number): Promise<Buffer> {
  if (Number(request.headers['content-length']) > limit) {
    throw new ServiceError('image_too_large')
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    size += (chunk as Buffer).length
    if (size > limit) throw new ServiceError('image_too_large')
    chunks.push(chunk as Buffer)
  }
  return Buffer.concat(chunks)
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  })
  response.end(JSON.stringify(body))
}

export function createApp(deps: AppDeps): RequestListener {
  return async (request, response) => {
    const started = Date.now()
    const entry: Record<string, unknown> = { request: randomUUID() }
    try {
      if (request.method !== 'POST' || request.url !== '/v1/analyses') {
        throw new ServiceError('not_found')
      }
      // Order matters: nothing is read or paid for before the checks pass
      const credential = authenticate(request, deps.tokens)
      entry.credential = credential
      if (!deps.allow(String(credential))) throw new ServiceError('rate_limited')
      if (request.headers['content-type'] !== 'image/png') {
        throw new ServiceError('invalid_image')
      }
      const png = await readBody(request, deps.maxImageBytes)
      checkPng(png)
      entry.imageBytes = png.length

      const result = await deps.analyze(png)
      entry.status = 200
      entry.model = result.model
      entry.inputTokens = result.usage.inputTokens
      entry.outputTokens = result.usage.outputTokens
      send(response, 200, result)
    } catch (error) {
      const failure = error instanceof ServiceError ? error : new ServiceError('internal_error')
      entry.status = failure.status
      entry.error = failure.code
      // Names and statuses only: error messages may quote the request
      const cause = (error instanceof ServiceError ? error.cause : error) as
        { name?: string; status?: number } | undefined
      if (cause) entry.cause = [cause.name, cause.status].filter(Boolean).join(' ')
      send(response, failure.status, { error: { code: failure.code, message: failure.message } })
      // Discards what is left of a rejected upload
      request.resume()
    } finally {
      entry.durationMs = Date.now() - started
      deps.log(entry)
    }
  }
}
