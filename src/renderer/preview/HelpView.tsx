import { useCallback, useEffect, useRef, useState } from 'react'
import { ATTACHMENT_HEADER } from '../../shared/attach'
import {
  API_MAX_QUERY_CHARS,
  formatTime,
  MAX_MESSAGE_CHARS,
  type ChatFaq,
  type ChatMessage,
  type ChatSnapshot
} from '../../shared/chat'
import type { Shape, Size } from './annotations'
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

function Faq({ faq }: { faq: ChatFaq }): React.JSX.Element {
  return (
    <>
      <strong>{faq.titulo}</strong>
      {faq.pergunta && <span>{faq.pergunta}</span>}
      {faq.passos.length > 0 && (
        <ol>
          {faq.passos.map((passo, index) => (
            <li key={index}>{passo}</li>
          ))}
        </ol>
      )}
    </>
  )
}

interface MessageProps {
  message: ChatMessage
  /** A related question was chosen; null when no new message can be written. */
  onAsk: ((question: string) => void) | null
  /** The moment of this message being played. */
  playing: number | null
  onPlay: (moment: number | null) => void
}

/** The text of a message and, with the own API, everything that came with it. */
function Message({ message, onAsk, playing, onPlay }: MessageProps): React.JSX.Element {
  const { role, content, avisos = [], passos = [], bomSaber = [] } = message
  const { momentos = [], faq, faqsRelacionados = [], perguntas = [] } = message
  const [videoFailed, setVideoFailed] = useState(false)
  const lists = [avisos, passos, bomSaber, momentos, faqsRelacionados, perguntas]
  if (!faq && lists.every((list) => list.length === 0)) return <p className={role}>{content}</p>

  const openVideo = async (url: string): Promise<void> => {
    setVideoFailed(!(await window.api.chat.openVideo(url)))
  }
  return (
    <div className="answer">
      <p>{content}</p>
      {avisos.length > 0 && (
        <>
          <h3>Antes de começar</h3>
          <ul>
            {avisos.map((aviso, index) => (
              <li key={index}>{aviso}</li>
            ))}
          </ul>
        </>
      )}
      {passos.length > 0 && (
        <>
          <h3>Passos</h3>
          <ol>
            {passos.map(({ titulo, descricao, caminho }, index) => (
              <li key={index}>
                <strong>{titulo}</strong>
                {descricao && <span>{descricao}</span>}
                {caminho.length > 0 && <span className="path">{caminho.join(' › ')}</span>}
              </li>
            ))}
          </ol>
        </>
      )}
      {bomSaber.length > 0 && (
        <>
          <h3>Bom saber</h3>
          <ul>
            {bomSaber.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </>
      )}
      {momentos.length > 0 && (
        <>
          <h3>No vídeo</h3>
          <ul className="moments">
            {momentos.map(({ titulo, rotulo, quote, start, url, embed }, index) => {
              const details = (
                <>
                  <strong>
                    {formatTime(start)} · {titulo}
                  </strong>
                  {rotulo && <span>{rotulo}</span>}
                  {quote && <span className="quote">“{quote}”</span>}
                </>
              )
              return (
                <li key={index}>
                  {url ? (
                    <button
                      title={embed ? 'Assistir aqui' : 'Abrir no navegador'}
                      aria-expanded={embed ? playing === index : undefined}
                      onClick={() => (embed ? onPlay(index) : openVideo(url))}
                    >
                      {details}
                    </button>
                  ) : (
                    <div>{details}</div>
                  )}
                  {url && embed && playing === index && (
                    <div className="player">
                      <iframe
                        src={embed}
                        title={titulo}
                        allow="autoplay; encrypted-media"
                        // No popups and no navigation of the app window
                        sandbox="allow-scripts allow-same-origin allow-presentation"
                      />
                      <small>Vídeo do YouTube, que recebe dados de quem assiste.</small>
                      <div className="actions">
                        <button onClick={() => openVideo(url)}>Abrir no navegador</button>
                        <button onClick={() => onPlay(null)}>Fechar vídeo</button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {videoFailed && <span role="alert">Não foi possível abrir o vídeo.</span>}
        </>
      )}
      {faq && (
        <>
          <h3>FAQ</h3>
          <Faq faq={faq} />
        </>
      )}
      {faqsRelacionados.length > 0 && (
        <>
          <h3>FAQs relacionados</h3>
          <ul>
            {faqsRelacionados.map((item, index) => (
              <li key={index}>
                <Faq faq={{ ...item, passos: [] }} />
              </li>
            ))}
          </ul>
        </>
      )}
      {perguntas.length > 0 && (
        <>
          <h3>Perguntas relacionadas</h3>
          <div className="related">
            {perguntas.map((pergunta, index) => (
              <button key={index} disabled={!onAsk} onClick={() => onAsk?.(pergunta)}>
                {pergunta}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function HelpView(props: Props): React.JSX.Element {
  const { open, shapes, onStarted, apiAddress } = props
  const api = apiAddress !== null
  const [chat, setChat] = useState<ChatSnapshot | null>(null)
  // With the own API the notice was shown before the first send
  const [agreed, setAgreed] = useState(api)
  const [text, setText] = useState(props.initialText)
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Answer to "Isso resolveu?" about the last reply
  const [solved, setSolved] = useState<boolean | null>(null)
  const [summary, setSummary] = useState<string | null>(null)
  const [copied, setCopied] = useState<boolean | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  // One video at a time in the whole conversation
  const [playing, setPlaying] = useState<{ message: number; moment: number } | null>(null)
  // The view stays mounted when closed, so the video has to be removed
  if (!open && playing) setPlaying(null)
  // A new capture being prepared for the conversation
  const [attaching, setAttaching] = useState<NewImage | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [sendingImage, setSendingImage] = useState(false)
  const [attachError, setAttachError] = useState<string | null>(null)
  // Images sent, by the position of their message in the conversation
  const [thumbnails, setThumbnails] = useState<Record<number, Attached>>({})

  useEffect(() => {
    // Reopening picks up a newer analysis if nothing was said yet
    if (open) window.api.chat.getSnapshot().then(setChat)
  }, [open])

  useEffect(
    () =>
      window.api.chat.onSupportChanged((supportEnabled) => {
        setChat((current) => current && { ...current, supportEnabled })
        setSolved(null)
        setSummary(null)
      }),
    []
  )

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [chat, pending, error, solved, summary])

  const send = async (): Promise<void> => {
    const message = text.trim()
    if (!message || pending !== null || chat?.full) return
    setPending(message)
    setError(null)
    setSolved(null)
    setSummary(null)
    onStarted()
    try {
      const result = await window.api.chat.send(message)
      if (result.status === 'ok') {
        setChat(result.snapshot)
        setText('')
      } else setError(result.message)
    } catch (failure) {
      console.error(failure)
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

  const showSummary = async (): Promise<void> => {
    setCopied(null)
    setSummary(await window.api.chat.getSummary())
  }

  const addCapture = async (): Promise<void> => {
    setCapturing(true)
    setPlaying(null)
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
        setSolved(null)
        setSummary(null)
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
  const answered = chat?.messages.at(-1)?.role === 'assistant' && pending === null
  const support = chat?.supportEnabled === true
  const suggested = solved === false || (chat?.needsSupport === true && solved !== true)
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
        <div className="messages" aria-live="polite">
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
            const canAsk = pending === null && !chat.full
            return (
              <Message
                key={index}
                message={message}
                onAsk={canAsk ? suggest : null}
                playing={playing?.message === index ? playing.moment : null}
                onPlay={(moment) => setPlaying(moment === null ? null : { message: index, moment })}
              />
            )
          })}
          {pending !== null && (
            <>
              <p className="user">{pending}</p>
              <p className="assistant waiting">Respondendo…</p>
            </>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          {support && answered && (
            <div className="feedback">
              {solved === true ? (
                <span>Que bom. Se precisar, é só perguntar.</span>
              ) : (
                <>
                  <span>Isso resolveu?</span>
                  <button aria-pressed={false} onClick={() => setSolved(true)}>
                    Sim, resolveu
                  </button>
                  <button aria-pressed={solved === false} onClick={() => setSolved(false)}>
                    Não resolveu
                  </button>
                </>
              )}
            </div>
          )}

          {support && (
            <div className={suggested ? 'support suggested' : 'support'}>
              <Icon name="headset" />
              <div>
                <strong>Falar com o suporte</strong>
                <span>Gere um resumo desta conversa para enviar junto com o print.</span>
              </div>
              <button onClick={showSummary}>Ver resumo</button>
            </div>
          )}

          {support && summary !== null && (
            <div className="summary">
              <textarea aria-label="Resumo para o suporte" readOnly rows={10} value={summary} />
              <div>
                <button
                  className="primary"
                  onClick={async () => setCopied(await window.api.chat.copySummary())}
                >
                  Copiar resumo
                </button>
                {copied === true && <span role="status">Copiado. Nada foi enviado.</span>}
                {copied === false && (
                  <span role="alert">Não foi possível copiar. Selecione o texto acima.</span>
                )}
              </div>
            </div>
          )}
          <div ref={end} />
        </div>

        {!agreed ? (
          <div className="composer consent">
            <p>
              <strong>O que você escrever vai sair do seu computador</strong>, junto com o resumo do
              print, para o servidor da empresa, o OpenRouter e o provedor do modelo. A imagem não é
              enviada pelo chat. Não escreva senhas nem dados sigilosos.
            </p>
            <button className="primary" onClick={() => setAgreed(true)}>
              Entendi, continuar
            </button>
          </div>
        ) : (
          <div className="composer">
            <button
              className="square"
              aria-label="Adicionar captura"
              title="Adicionar captura à conversa"
              disabled={capturing || pending !== null || chat?.full === true}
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
                  readOnly={pending !== null}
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
                  disabled={pending !== null || !text.trim()}
                  onClick={send}
                >
                  <Icon name="send" />
                </button>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

export default HelpView
