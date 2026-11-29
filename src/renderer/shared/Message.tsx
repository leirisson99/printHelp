import { useState } from 'react'
import { formatTime, type ChatFaq, type ChatMessage } from '../../shared/chat'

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
}

/** The text of a message and, with the own API, everything that came with it. */
export default function Message({ message, onAsk, active }: MessageProps): React.JSX.Element {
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
                    allow="autoplay; encrypted-media"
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
