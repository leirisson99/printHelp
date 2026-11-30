import { readFile } from 'fs/promises'
import {
  ATTACHMENT_HEADER,
  type AttachSendResult,
  type AttachStartResult
} from '../../shared/attach'
import { MAX_MESSAGE_CHARS, type ChatSendResult } from '../../shared/chat'
import type { Analysis, AnalyzeReply } from '../../shared/preview'
import { checkAnnotatedImage } from '../annotatedImage'
import type { CaptureResult } from '../capture/types'

export interface AttachmentDeps {
  /** Takes a capture into a temporary file; null when the user gives up. */
  capture: () => Promise<CaptureResult | null>
  discard: (capture: CaptureResult) => Promise<void>
  /** Takes the new image to the conversation. */
  deliver: (png: Buffer, signal: AbortSignal) => Promise<ChatSendResult>
}

export interface Attachments {
  start: () => Promise<AttachStartResult>
  send: (annotated: unknown) => Promise<AttachSendResult>
  cancel: () => void
}

/** What the assistant receives about the new capture: text only, never the image. */
export function attachmentMessage(analysis: Analysis): string {
  const error = analysis.erro
    ? [analysis.erro.codigo, analysis.erro.mensagem].filter(Boolean).join(': ')
    : 'nenhum erro identificado'
  const text = [
    ATTACHMENT_HEADER,
    `Tela: ${analysis.tela}`,
    `Erro: ${error}`,
    `Contexto: ${analysis.contexto}`
  ].join('\n')
  return text.length <= MAX_MESSAGE_CHARS ? text : `${text.slice(0, MAX_MESSAGE_CHARS - 1)}…`
}

/** Delivery through the company service: it reads the image and the chat gets the text. */
export function analyzeThenSay(
  analyze: (png: Buffer, signal: AbortSignal) => Promise<AnalyzeReply>,
  say: (text: string) => Promise<ChatSendResult>
): AttachmentDeps['deliver'] {
  return async (png, signal) => {
    const reply = await analyze(png, signal)
    if (reply.status !== 'ok') {
      const message = reply.status === 'error' ? reply.message : 'Envio cancelado.'
      return { status: 'error', message }
    }
    if (signal.aborted) return { status: 'error', message: 'Envio cancelado.' }
    return say(attachmentMessage(reply.analysis))
  }
}

/**
 * One extra capture at a time, kept only in memory: it is not saved to the history.
 */
export function createAttachments(deps: AttachmentDeps): Attachments {
  let pending: { capture: CaptureResult; png: Buffer } | null = null
  let running: AbortController | null = null
  let busy = false

  const failure = (message: string): { status: 'error'; message: string } => ({
    status: 'error',
    message
  })

  return {
    async start() {
      if (busy) return failure('Aguarde a captura em andamento.')
      busy = true
      try {
        const capture = await deps.capture()
        if (!capture) return { status: 'cancelled' }
        try {
          const png = await readFile(capture.path)
          pending = { capture, png }
          return {
            status: 'ok',
            imageDataUrl: `data:image/png;base64,${png.toString('base64')}`,
            width: capture.metadata.width,
            height: capture.metadata.height
          }
        } finally {
          // The image stays only in memory from here on
          await deps.discard(capture)
        }
      } catch (error) {
        console.error('[attach] Could not capture', error)
        return failure('Não foi possível capturar a tela.')
      } finally {
        busy = false
      }
    },

    async send(annotated) {
      if (!pending) return failure('Capture uma imagem primeiro.')
      if (running) return failure('A imagem já está sendo enviada.')
      const controller = new AbortController()
      running = controller
      try {
        // An invalid image is an error: the original is never sent in its place
        const png =
          annotated === undefined ? pending.png : checkAnnotatedImage(pending.capture, annotated)
        const answer = await deps.deliver(png, controller.signal)
        if (answer.status === 'ok') pending = null
        return answer
      } catch (error) {
        console.error('[attach] Could not send the image', (error as Error).name)
        return failure('Não foi possível enviar a imagem. Nada foi enviado.')
      } finally {
        if (running === controller) running = null
      }
    },

    cancel() {
      running?.abort()
      running = null
      pending = null
    }
  }
}
