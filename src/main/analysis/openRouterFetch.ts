import { createAnalyzer } from '../../../server/src/analyze.ts'
import { chatRequestSchema, createChat } from '../../../server/src/chat.ts'
import { ServiceError } from '../../../server/src/errors.ts'
import type { ModelOptions } from '../../../server/src/openrouter.ts'
import type { Fetch } from './client'
import type { ServiceConfig } from './config'

const MODEL = 'anthropic/claude-haiku-5.5'
const MAX_IMAGE_BYTES = 7_000_000

/** Never resolved: every request to it is answered here. */
export const OWN_KEY_SERVICE: ServiceConfig = { url: 'https://openrouter.invalid', token: '' }

const reply = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status })

function failure(error: unknown): Response {
  const known = error instanceof ServiceError ? error : new ServiceError('internal_error')
  const cause = known.cause as { name?: string; status?: number } | undefined
  // Names and statuses only: nothing of the conversation or of the key goes to the log
  console.error(`[openrouter] ${known.code}`, cause?.status ?? '')
  // A refused key or an account without credit reads as a refused credential
  const refused = cause?.status === 401 || cause?.status === 402
  return reply(refused ? 401 : known.status, {})
}

/**
 * Answers the requests made to the company service by calling the model from this computer, with
 * the user's own key. Same prompts, schemas and privacy rules as the service in `server/`.
 */
export function openRouterFetch(key: string, fetch: typeof globalThis.fetch): Fetch {
  return async (url, init) => {
    const options: ModelOptions = {
      apiKey: key,
      model: MODEL,
      fetch,
      signal: init.signal ?? undefined
    }
    try {
      const path = new URL(url).pathname
      let body: unknown
      if (path === '/v1/analyses') {
        const png = Buffer.from(init.body as Uint8Array)
        if (png.length > MAX_IMAGE_BYTES) return reply(413, {})
        body = await createAnalyzer(options)(png)
      } else if (path === '/v1/chat') {
        const request = chatRequestSchema.safeParse(JSON.parse(init.body as string))
        if (!request.success) return reply(400, {})
        body = await createChat(options)(request.data)
      } else return reply(404, {})
      // A cancelled request must reject, as a real one would
      init.signal?.throwIfAborted()
      return reply(200, body)
    } catch (error) {
      init.signal?.throwIfAborted()
      return failure(error)
    }
  }
}
