import type { ChatFaq, ChatMoment, ChatStep } from '../../shared/chat'
import type { Fetch } from '../analysis/client'
import { videoEmbed, videoUrl } from '../videoLink'

const TIMEOUT_MS = 60_000
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
// Tried in order while the PNG does not fit
const SHRINK_STEPS = [
  { scale: 1, quality: 90 },
  { scale: 1, quality: 75 },
  { scale: 0.75, quality: 80 },
  { scale: 0.5, quality: 80 }
]

// Names of the steps the API goes through; anything else is not shown
const STAGES: Record<string, string> = {
  CLASSIFY: 'Entendendo a pergunta…',
  ROUTE: 'Buscando nos materiais…',
  VALIDATE: 'Conferindo o que foi encontrado…',
  MERGE: 'Escrevendo a resposta…'
}
const MAX_STREAM_CHARS = 2_000_000

const MESSAGES: Record<number, string> = {
  413: 'A API recusou a imagem por ser grande demais.',
  422: 'A API não aceitou essa pergunta ou imagem.',
  502: 'A API falhou ao gerar a resposta. Tente de novo.',
  503: 'A busca da API está indisponível. Tente de novo.'
}

/** The parts of the API answer that are shown. */
export interface ApiReply {
  resposta: string
  avisos: string[]
  passos: ChatStep[]
  bomSaber: string[]
  momentos: ChatMoment[]
  faq: ChatFaq | null
  faqsRelacionados: ChatFaq[]
  perguntas: string[]
  foraDoEscopo: boolean
}

export type ApiAnswer = { status: 'ok'; reply: ApiReply } | { status: 'error'; message: string }

/** Re-encodes a PNG as a smaller JPEG. */
export type Shrink = (png: Buffer, scale: number, quality: number) => Buffer

const failure = (message: string): ApiAnswer => ({ status: 'error', message })

/** The image as the API accepts it, or null when it cannot be made small enough. */
export function fitImage(png: Buffer, shrink: Shrink): { data: Buffer; type: string } | null {
  if (png.length <= MAX_IMAGE_BYTES) return { data: png, type: 'image/png' }
  for (const { scale, quality } of SHRINK_STEPS) {
    const data = shrink(png, scale, quality)
    if (data.length > 0 && data.length <= MAX_IMAGE_BYTES) return { data, type: 'image/jpeg' }
  }
  return null
}

// The window shows plain text, and the answer may come with **bold**
const plain = (value: string): string => value.replaceAll('**', '')

const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')

function parseStep(value: unknown): ChatStep | null {
  const step = value as { titulo?: unknown; descricao?: unknown; caminho?: unknown } | null
  const { titulo, descricao = '', caminho = [] } = step ?? {}
  if (typeof titulo !== 'string' || typeof descricao !== 'string' || !isTextList(caminho)) {
    return null
  }
  return { titulo: plain(titulo), descricao: plain(descricao), caminho }
}

function parseMoment(value: unknown): ChatMoment | null {
  const moment = (value ?? {}) as Record<string, unknown>
  const { titulo, rotulo = '', quote = '', start, youtube_url } = moment
  if (typeof titulo !== 'string' || typeof rotulo !== 'string' || typeof quote !== 'string') {
    return null
  }
  if (typeof start !== 'number' || !Number.isFinite(start) || start < 0) return null
  return {
    titulo: plain(titulo),
    rotulo: plain(rotulo),
    quote: plain(quote),
    start,
    url: videoUrl(youtube_url),
    embed: videoEmbed(youtube_url, start)
  }
}

type Faq = ChatFaq & { id: unknown }

function parseFaq(value: unknown): Faq | null {
  const { faq_id, titulo, pergunta = '', passos = [] } = (value ?? {}) as Record<string, unknown>
  if (typeof titulo !== 'string' || typeof pergunta !== 'string' || !isTextList(passos)) return null
  return { id: faq_id, titulo: plain(titulo), pergunta: plain(pergunta), passos: passos.map(plain) }
}

const withoutId = ({ titulo, pergunta, passos }: Faq): ChatFaq => ({ titulo, pergunta, passos })

// These parts are extras: a bad item is left out instead of losing the answer
function parseItems<T>(value: unknown, parse: (item: unknown) => T | null): T[] {
  if (!Array.isArray(value)) return []
  return value.map(parse).filter((item): item is T => item !== null)
}

function parseExtras(
  value: Record<string, unknown>
): Pick<ApiReply, 'momentos' | 'faq' | 'faqsRelacionados' | 'perguntas'> {
  const faq = parseFaq(value.faq)
  // The API repeats the FAQ it used among the related ones
  const related = parseItems(value.faqs_relacionados, parseFaq).filter(
    (item) => !faq || item.id === undefined || item.id !== faq.id
  )
  return {
    momentos: parseItems(value.momentos, parseMoment),
    faq: faq && withoutId(faq),
    faqsRelacionados: related.map(withoutId),
    perguntas: parseItems(value.perguntas_relacionadas, (item) =>
      typeof item === 'string' && item.trim() ? plain(item.trim()) : null
    )
  }
}

export function parseReply(body: unknown): ApiReply | null {
  const value = body as Record<string, unknown> | null
  const { resposta, fora_do_escopo, avisos = [], passos = [], bom_saber = [] } = value ?? {}
  if (typeof resposta !== 'string' || !resposta || typeof fora_do_escopo !== 'boolean') return null
  if (!isTextList(avisos) || !isTextList(bom_saber) || !Array.isArray(passos)) return null
  const steps = passos.map(parseStep)
  if (steps.includes(null)) return null
  return {
    resposta: plain(resposta),
    avisos: avisos.map(plain),
    passos: steps as ChatStep[],
    bomSaber: bom_saber.map(plain),
    ...parseExtras(value!),
    foraDoEscopo: fora_do_escopo
  }
}

const statusFailure = (status: number): ApiAnswer => {
  console.error(`[api] Answered with status ${status}`)
  return failure(MESSAGES[status] ?? 'A API falhou. Tente de novo.')
}

const answerOf = (body: unknown): ApiAnswer => {
  const reply = parseReply(body)
  return reply ? { status: 'ok', reply } : failure('A API respondeu em um formato inválido.')
}

/** What can be shown before the answer is ready. */
export interface Progress {
  stage: (stage: string) => void
  /** The summary written so far, always from the beginning. */
  text: (text: string) => void
}

// A half-written **bold** must not show its asterisks
const partial = (value: string): string => plain(value).replace(/\*+$/, '')

/** One JSON event per line: steps and text while the API works, then the answer or an error. */
async function readStream(
  body: ReadableStream<Uint8Array>,
  progress: Progress
): Promise<ApiAnswer> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let pending = ''
  let size = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      pending += decoder.decode(value, { stream: !done })
      size += value?.length ?? 0
      if (size > MAX_STREAM_CHARS) break
      const lines = pending.split('\n')
      pending = done ? '' : lines.pop()!
      for (const line of lines) {
        if (!line.trim()) continue
        const event = JSON.parse(line) as {
          tipo?: unknown
          etapa?: unknown
          dados?: unknown
          status?: unknown
          texto?: unknown
        }
        if (event.tipo === 'resposta') return answerOf(event.dados)
        if (event.tipo === 'erro') return statusFailure(Number(event.status))
        if (event.tipo === 'etapa' && Object.hasOwn(STAGES, String(event.etapa))) {
          progress.stage(STAGES[String(event.etapa)])
        }
        if (event.tipo === 'texto' && typeof event.texto === 'string') {
          progress.text(partial(event.texto))
        }
      }
      if (done) break
    }
    return failure('A resposta foi interrompida. Tente de novo.')
  } catch (error) {
    if (error instanceof SyntaxError) return failure('A API respondeu em um formato inválido.')
    throw error
  } finally {
    reader.cancel().catch(() => {})
  }
}

/** One independent question to the own API: it keeps no conversation. */
export async function requestAsk(
  address: string,
  query: string,
  png: Buffer | null,
  shrink: Shrink,
  signal: AbortSignal,
  fetch: Fetch,
  timeoutMs = TIMEOUT_MS,
  /** When given, the answer is asked for as a stream, reporting what arrives. */
  progress?: Progress
): Promise<ApiAnswer> {
  const timeout = AbortSignal.timeout(timeoutMs)
  try {
    const image = png ? fitImage(png, shrink) : null
    if (png && !image) return failure('A imagem é grande demais para a API. Nada foi enviado.')

    const init: RequestInit = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query,
        imagem_base64: image?.data.toString('base64') ?? null,
        imagem_tipo: image?.type ?? null,
        modo: null
      }),
      // A redirect could take the question and the image somewhere else
      redirect: 'error',
      signal: AbortSignal.any([signal, timeout])
    }
    const post = (path: string): Promise<Response> => fetch(new URL(path, `${address}/`).href, init)

    if (progress) {
      const streamed = await post('ask/stream')
      // An API without this route is asked the usual way; any other failure is not retried
      if (streamed.status !== 404 && streamed.status !== 405) {
        if (!streamed.ok) return statusFailure(streamed.status)
        if (!streamed.body) return failure('A API respondeu em um formato inválido.')
        return await readStream(streamed.body, progress)
      }
    }

    const response = await post('ask')
    if (!response.ok) return statusFailure(response.status)
    return answerOf(await response.json())
  } catch (error) {
    if (timeout.aborted) return failure('A resposta demorou demais. Tente de novo.')
    // The error name only: nothing of the conversation goes to the log
    console.error('[api] Request failed', (error as Error).name)
    return failure('Não foi possível falar com a API. Verifique se ela está ligada.')
  }
}
