import { z } from 'zod'
import { ServiceError, type ErrorCode } from './errors.ts'

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1'

export interface ModelOptions {
  apiKey: string
  model: string
  baseUrl?: string
  timeoutMs?: number
  /** The app passes its own, which follows the system proxy. */
  fetch?: typeof fetch
  /** Lets the caller give up before the time limit. */
  signal?: AbortSignal
}

export interface Usage {
  inputTokens: number
  outputTokens: number
}

export interface Completion<T> {
  data: T
  model: string
  usage: Usage
}

// Only providers that honor the schema and neither keep nor train on the data
const PROVIDER = { require_parameters: true, data_collection: 'deny', zdr: true }

interface ApiError {
  code?: number
  metadata?: { error_type?: string }
}

interface ApiResponse {
  error?: ApiError
  model?: string
  usage?: { prompt_tokens?: number; completion_tokens?: number }
  choices?: {
    error?: ApiError
    finish_reason?: string
    message?: { content?: string | null; refusal?: string | null }
  }[]
}

/** The cause carries only a type and a status: API messages may quote the request. */
function apiFailure(status: number, error?: ApiError): ServiceError {
  const type = error?.metadata?.error_type
  const code: ErrorCode =
    type === 'refusal' || type === 'content_policy_violation'
      ? 'refused'
      : status === 408
        ? 'model_timeout'
        : status === 429 || status === 503
          ? 'model_busy'
          : 'model_error'
  return new ServiceError(code, {
    cause: { name: `OpenRouter${type ? ` ${type}` : ''}`, status }
  })
}

async function post(body: object, options: ModelOptions): Promise<ApiResponse> {
  try {
    const timeout = AbortSignal.timeout(options.timeoutMs ?? 60_000)
    const response = await (options.fetch ?? fetch)(
      `${options.baseUrl ?? OPENROUTER_URL}/chat/completions`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${options.apiKey}`,
          'content-type': 'application/json'
        },
        // A redirect could take the request and the key somewhere else
        redirect: 'error',
        signal: options.signal ? AbortSignal.any([options.signal, timeout]) : timeout,
        body: JSON.stringify(body)
      }
    )

    const answer = (await response.json().catch(() => ({}))) as ApiResponse
    if (!response.ok) throw apiFailure(response.status, answer.error)
    // Errors raised while the model is generating arrive with HTTP 200
    const error = answer.error ?? answer.choices?.[0]?.error
    if (error) throw apiFailure(error.code ?? 200, error)
    return answer
  } catch (error) {
    if (error instanceof ServiceError) throw error
    const name = error instanceof Error ? error.name : 'Error'
    throw new ServiceError(name === 'TimeoutError' ? 'model_timeout' : 'model_error', {
      cause: { name }
    })
  }
}

/** Asks the model for an answer that follows `schema`, and validates it. */
export async function complete<T>(
  options: ModelOptions,
  request: { name: string; schema: z.ZodType<T>; messages: object[] }
): Promise<Completion<T>> {
  const jsonSchema = z.toJSONSchema(request.schema)
  delete jsonSchema.$schema

  const answer = await post(
    {
      model: options.model,
      max_tokens: 4000,
      provider: PROVIDER,
      response_format: {
        type: 'json_schema',
        json_schema: { name: request.name, strict: true, schema: jsonSchema }
      },
      messages: request.messages
    },
    options
  )
  const choice = answer.choices?.[0]

  // Checked before reading the content: a refusal may have partial or no JSON
  if (choice?.finish_reason === 'content_filter' || choice?.message?.refusal) {
    throw new ServiceError('refused')
  }
  if (choice?.finish_reason !== 'stop') {
    throw new ServiceError('invalid_model_response', {
      cause: { name: `finish_reason ${choice?.finish_reason}` }
    })
  }

  let data: T
  try {
    data = request.schema.parse(JSON.parse(choice.message?.content ?? ''))
  } catch {
    // The original error quotes the model's text, which must not reach the logs
    throw new ServiceError('invalid_model_response')
  }

  return {
    data,
    model: answer.model ?? options.model,
    usage: {
      inputTokens: answer.usage?.prompt_tokens ?? 0,
      outputTokens: answer.usage?.completion_tokens ?? 0
    }
  }
}
