import { useCallback, useEffect, useRef, useState } from 'react'
import { ATTACHMENT_HEADER } from '../../shared/attach'
import { API_MAX_QUERY_CHARS, MAX_MESSAGE_CHARS, type ChatSnapshot } from '../../shared/chat'
import type { Shape, Size } from './annotations'
import Message from '../shared/Message'
import Support from '../shared/Support'
import { useFollowEnd } from '../shared/useFollowEnd'
import { useProgress } from '../shared/useProgress'
import { useTypewriter } from '../shared/useTypewriter'
import AttachStep from './AttachStep'
import { drawAnnotations } from './drawShapes'
import { Icon } from './icons'

interface Props {
  /** Stays mounted when closed, so the draft and the consent are kept. */
  open: boolean
  /** What was typed in "O que você estava tentando fazer?"; the user still sends it. */
  initialText: string
  image: HTMLImageElement
  size: Size
  shapes: Shape[]
  /** The own API in use, or null for the company service. */
  apiAddress: string | null
  /** The request made by "Pedir ajuda", still without an answer. */
  waiting: { question: string } | null
  onCancelWaiting: () => void
  /** Tells the preview that closing the window would now lose a conversation. */
  onStarted: () => void
}

interface Attached extends NewImage {
  shapes: Shape[]
}

/** The image as it was analyzed, only for display. */
function Thumbnail({ image, size, shapes }: Attached): React.JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const context = canvas.current?.getContext('2d', { willReadFrequently: true })
    if (context) drawAnnotations(context, image, size, shapes)
  }, [image, size, shapes])

  return (
    <canvas ref={canvas} width={size.width} height={size.height} aria-label="Captura enviada" />
  )
}

interface NewImage {
  image: HTMLImageElement
  size: Size
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = source
  })
}

function HelpView(props: Props): React.JSX.Element {
  const { open, shapes, onStarted, apiAddress, waiting } = props
  const firstRequest = waiting !== null
  const api = apiAddress !== null
  const [chat, setChat] = useState<ChatSnapshot | null>(null)
  const [text, setText] = useState(props.initialText)
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { end, onScroll, follow, stick } = useFollowEnd()
  const { stage, text: partial } = useProgress(pending !== null || firstRequest)
  const typedPartial = useTypewriter(partial.length, partial.length)
  // The answer starts being revealed from what was already shown while waiting
  const [typedFrom, setTypedFrom] = useState(0)
  // Messages already shown whole: the answer to "Pedir ajuda" is revealed too
  const [revealed, setRevealed] = useState(0)
  const input = useRef<HTMLTextAreaElement>(null)
  // How much of the partial answer was on screen, to go on from there
  const shownPartial = useRef(0)
  // A new capture being prepared for the conversation
  const [attaching, setAttaching] = useState<NewImage | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [sendingImage, setSendingImage] = useState(false)
  const [attachError, setAttachError] = useState<string | null>(null)
  // Images sent, by the position of their message in the conversation
  const [thumbnails, setThumbnails] = useState<Record<number, Attached>>({})

  useEffect(() => {
    if (firstRequest) shownPartial.current = typedPartial
  }, [firstRequest, typedPartial])

  useEffect(() => {
    // Reopening picks up a newer analysis if nothing was said yet
    if (!open || firstRequest) return
    window.api.chat.getSnapshot().then((snapshot) => {
      setTypedFrom(shownPartial.current)
      shownPartial.current = 0
      setChat(snapshot)
    })
  }, [open, firstRequest])

  useEffect(
    () =>
      window.api.chat.onSupportChanged((supportEnabled) => {
        setChat((current) => current && { ...current, supportEnabled })
      }),
    []
  )

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [chat, pending, error, typedPartial, end])

  const send = async (): Promise<void> => {
    const message = text.trim()
    if (!message || pending !== null || firstRequest || chat?.full) return
    setPending(message)
    setTypedFrom(0)
    stick()
    // The field is cleared at once; the text comes back only if the message is not delivered
    setText('')
    setError(null)
    onStarted()
    try {
      const result = await window.api.chat.send(message)
      if (result.status === 'ok') {
        setTypedFrom(typedPartial)
        setChat(result.snapshot)
      } else {
        setText(message)
        setError(result.message)
      }
    } catch (failure) {
      console.error(failure)
      setText(message)
      setError('Não foi possível enviar. Tente de novo.')
    } finally {
      setPending(null)
    }
  }

  // Only fills the field: the user still reviews and sends it
  const suggest = (question: string): void => {
    setText(question.slice(0, API_MAX_QUERY_CHARS))
    input.current?.focus()
  }

  const addCapture = async (): Promise<void> => {
    setCapturing(true)
    setError(null)
    setAttachError(null)
    try {
      const result = await window.api.attach.start()
      if (result.status === 'ok') {
        const image = await loadImage(result.imageDataUrl)
        setAttaching({ image, size: { width: result.width, height: result.height } })
      } else if (result.status === 'error') setError(result.message)
    } catch (failure) {
      console.error(failure)
      setError('Não foi possível capturar a tela.')
    } finally {
      setCapturing(false)
    }
  }

  const cancelAttach = useCallback((): void => {
    window.api.attach.cancel()
    setAttaching(null)
    setSendingImage(false)
  }, [])

  const sendCapture = async (png: Uint8Array | undefined, marks: Shape[]): Promise<void> => {
    if (!attaching) return
    setSendingImage(true)
    setAttachError(null)
    onStarted()
    try {
      const result = await window.api.attach.send(png)
      if (result.status === 'ok') {
        const position = result.snapshot.messages.length - 2
        setThumbnails((current) => ({ ...current, [position]: { ...attaching, shapes: marks } }))
        setChat(result.snapshot)
        setAttaching(null)
      } else setAttachError(result.message)
    } catch (failure) {
      console.error(failure)
      setAttachError('Não foi possível enviar a imagem.')
    } finally {
      setSendingImage(false)
    }
  }

  const hidden = shapes.filter((shape) => shape.tool === 'pixelate').length
  // The last answer is still being revealed
  const typing = (chat?.messages.length ?? 0) > revealed
  const answered = chat?.messages.at(-1)?.role === 'assistant' && pending === null
  const support = chat?.supportEnabled === true
  const identifiedError = chat?.erro

  if (attaching && open) {
    return (
      <AttachStep
        image={attaching.image}
        size={attaching.size}
        sending={sendingImage}
        error={attachError}
        apiAddress={apiAddress}
        onSend={sendCapture}
        onCancel={cancelAttach}
      />
    )
  }

  return (
    <div className="help-view" hidden={!open}>
      <aside className="identified">
        <h2>Captura enviada</h2>
        <div className="sent-image">
          <Thumbnail image={props.image} size={props.size} shapes={shapes} />
        </div>
        {!api && (
          <>
            <h2>O que a IA identificou</h2>
            <dl>
              <div>
                <dt>Tela</dt>
                <dd>{chat?.tela}</dd>
              </div>
              <div>
                <dt>Erro</dt>
                <dd>
                  {identifiedError
                    ? [identifiedError.codigo, identifiedError.mensagem].filter(Boolean).join(': ')
                    : 'Nenhum erro identificado'}
                </dd>
              </div>
              <div>
                <dt>Contexto</dt>
                <dd>{chat?.contexto}</dd>
              </div>
              <div>
                <dt>Dados ocultos</dt>
                <dd>
                  {hidden === 0
                    ? 'Nenhum'
                    : hidden === 1
                      ? '1 área pixelada'
                      : `${hidden} áreas pixeladas`}
                </dd>
              </div>
            </dl>
          </>
        )}
      </aside>

      <section className="chat" aria-label="Conversa">
        <div className="messages" aria-live="polite" onScroll={onScroll}>
          <p className="warning">
            {api
              ? 'Respostas geradas por IA podem estar erradas. Cada pergunta é respondida sozinha, sem lembrar as anteriores: escreva a pergunta completa.'
              : 'Respostas geradas por IA podem estar erradas e ainda não consultam os manuais da empresa.'}
          </p>
          {chat?.messages.map((message, index) => {
            const attached = thumbnails[index]
            const isAttachment =
              message.attachment ||
              (message.role === 'user' && message.content.startsWith(ATTACHMENT_HEADER))
            if (isAttachment) {
              return (
                <figure key={index} className="attachment">
                  {attached && <Thumbnail {...attached} />}
                  <figcaption>Nova captura enviada para a conversa</figcaption>
                </figure>
              )
            }
            const canAsk = pending === null && !firstRequest && !chat.full
            return (
              <Message
                key={index}
                message={message}
                onAsk={canAsk ? suggest : null}
                active={open}
                typing={
                  open && index >= revealed && message.role === 'assistant'
                    ? { from: typedFrom, onGrow: follow, onDone: () => setRevealed(index + 1) }
                    : null
                }
              />
            )
          })}
          {waiting && (
            <>
              <p className="user">{(api && waiting.question) || 'Captura enviada.'}</p>
              {typedPartial > 0 && <p className="assistant">{partial.slice(0, typedPartial)}</p>}
              <p className="assistant waiting">
                {stage ?? (api ? 'Aguardando a resposta…' : 'Analisando a imagem…')}
              </p>
              <button className="cancel" onClick={props.onCancelWaiting}>
                Cancelar envio
              </button>
            </>
          )}
          {pending !== null && (
            <>
              <p className="user">{pending}</p>
              {typedPartial > 0 && <p className="assistant">{partial.slice(0, typedPartial)}</p>}
              <p className="assistant waiting">{stage ?? 'Respondendo…'}</p>
            </>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          {support && !typing && !firstRequest && (
            <Support
              key={chat.messages.length}
              answered={answered}
              needsSupport={chat.needsSupport}
              hint="Gere um resumo desta conversa para enviar junto com o print."
            />
          )}
          <div ref={end} />
        </div>

        <div className="composer">
          <button
            className="square"
            aria-label="Adicionar captura"
            title="Adicionar captura à conversa"
            disabled={capturing || pending !== null || firstRequest || chat?.full === true}
            onClick={addCapture}
          >
            <Icon name="capture" />
          </button>
          {chat?.full ? (
            <p>
              A conversa chegou ao limite de mensagens.{' '}
              {support
                ? 'Procure o suporte.'
                : 'Para falar com um atendente, ligue “Encaminhar para o suporte” nas Configurações.'}
            </p>
          ) : (
            <>
              <textarea
                ref={input}
                className="message-input"
                aria-label="Sua mensagem"
                placeholder={api ? 'Faça uma pergunta completa…' : 'Pergunte mais alguma coisa…'}
                autoFocus
                rows={1}
                maxLength={api ? API_MAX_QUERY_CHARS : MAX_MESSAGE_CHARS}
                readOnly={pending !== null || firstRequest}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  // Enter that only finishes an accent or IME composition does not send
                  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) {
                    return
                  }
                  event.preventDefault()
                  void send()
                }}
              />
              <button
                className="primary square"
                aria-label="Enviar"
                title="Enviar"
                disabled={pending !== null || firstRequest || !text.trim()}
                onClick={send}
              >
                <Icon name="send" />
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

export default HelpView
