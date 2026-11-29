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

/** One independent question to the own API: it keeps no conversation. */
export async function requestAsk(
  address: string,
  query: string,
  png: Buffer | null,
  shrink: Shrink,
  signal: AbortSignal,
  fetch: Fetch,
  timeoutMs = TIMEOUT_MS
): Promise<ApiAnswer> {
  const timeout = AbortSignal.timeout(timeoutMs)
  try {
    const image = png ? fitImage(png, shrink) : null
    if (png && !image) return failure('A imagem é grande demais para a API. Nada foi enviado.')

    const response = await fetch(new URL('ask', `${address}/`).href, {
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
    })
    if (!response.ok) {
      console.error(`[api] Answered with status ${response.status}`)
      return failure(MESSAGES[response.status] ?? 'A API falhou. Tente de novo.')
    }

    const reply = parseReply(await response.json())
    return reply ? { status: 'ok', reply } : failure('A API respondeu em um formato inválido.')
  } catch (error) {
    if (timeout.aborted) return failure('A resposta demorou demais. Tente de novo.')
    // The error name only: nothing of the conversation goes to the log
    console.error('[api] Request failed', (error as Error).name)
    return failure('Não foi possível falar com a API. Verifique se ela está ligada.')
  }
}
