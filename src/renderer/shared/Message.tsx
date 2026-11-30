import { useEffect, useState } from 'react'
import { formatTime, type ChatFaq, type ChatMessage } from '../../shared/chat'
import { useTypewriter } from './useTypewriter'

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
  /** False while the conversation is off screen: the players are removed so nothing keeps playing. */
  active: boolean
  /** Reveals a just received answer little by little; null shows it whole. */
  typing: { from: number; onGrow: () => void; onDone: () => void } | null
}

/** The first `count` items of the lists, taken in order: all of one list before the next. */
function revealedParts<T extends Record<string, unknown[]>>(lists: T, count: number): T {
  let before = 0
  return Object.fromEntries(
    Object.entries(lists).map(([name, list]) => {
      const shown = list.slice(0, Math.max(0, count - before))
      before += list.length
      return [name, shown]
    })
  ) as T
}

/** The text of a message and, with the own API, everything that came with it. */
export default function Message(props: MessageProps): React.JSX.Element {
  const { message, onAsk, active, typing } = props
  const { role, content, faq } = message
  const all = {
    avisos: message.avisos ?? [],
    passos: message.passos ?? [],
    bomSaber: message.bomSaber ?? [],
    momentos: message.momentos ?? [],
    faqs: faq ? [faq] : [],
    faqsRelacionados: message.faqsRelacionados ?? [],
    perguntas: message.perguntas ?? []
  }
  const [videoFailed, setVideoFailed] = useState(false)
  const parts = Object.values(all).reduce((total, list) => total + list.length, 0)
  const total = content.length + parts
  const typed = useTypewriter(total, content.length, typing ? typing.from : total)
  const count = typing ? typed : total

  const onGrow = typing?.onGrow
  const onDone = typing?.onDone
  useEffect(() => {
    onGrow?.()
    if (count >= total) onDone?.()
    // Only a new unit on screen counts, not new callbacks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, total])

  const text = content.slice(0, count)
  if (parts === 0) return <p className={role}>{text}</p>

  // Parts come after the text, one at a time, in the order they are shown
  const visible = revealedParts(all, Math.max(0, count - content.length))
  const { avisos, passos, bomSaber, momentos, faqsRelacionados, perguntas } = visible
  const shownFaq = visible.faqs[0]

  const openVideo = async (url: string): Promise<void> => {
    setVideoFailed(!(await window.api.chat.openVideo(url)))
  }
  return (
    <div className="answer">
      <p>{text}</p>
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
            {momentos.map(({ titulo, rotulo, quote, start, url, embed }, index) => (
              <li key={index}>
                <strong>
                  {formatTime(start)} · {titulo}
                </strong>
                {rotulo && <span>{rotulo}</span>}
                {quote && <span className="quote">“{quote}”</span>}
                {embed && active && (
                  <iframe
                    src={embed}
                    title={titulo}
                    loading="lazy"
                    // Without "autoplay": a video only starts when the client presses play
                    allow="encrypted-media"
                    // No popups and no navigation of the app window
                    sandbox="allow-scripts allow-same-origin allow-presentation"
                  />
                )}
                {url && <button onClick={() => openVideo(url)}>Abrir no navegador</button>}
              </li>
            ))}
          </ul>
          {momentos.some(({ embed }) => embed) && (
            <small>Vídeos do YouTube, que recebe dados de quem os vê.</small>
          )}
          {videoFailed && <span role="alert">Não foi possível abrir o vídeo.</span>}
        </>
      )}
      {shownFaq && (
        <>
          <h3>FAQ</h3>
          <Faq faq={shownFaq} />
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
