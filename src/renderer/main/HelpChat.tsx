import { useEffect, useRef, useState } from 'react'
import { API_MAX_QUERY_CHARS, MAX_MESSAGE_CHARS, type ChatSnapshot } from '../../shared/chat'
import type { HomeState } from '../../shared/home'
import { Icon } from '../preview/icons'
import Message from '../shared/Message'
import Support from '../shared/Support'
import { useFollowEnd } from '../shared/useFollowEnd'
import { useProgress } from '../shared/useProgress'
import { useTypewriter } from '../shared/useTypewriter'

function HowTo({ state }: { state: HomeState }): React.JSX.Element {
  return (
    <div className="how-to">
      <p>Pergunte por texto aqui. Para pedir ajuda sobre uma tela:</p>
      <ol>
        <li>Capture a tela com “Capturar tela” ou com o atalho {state.shortcut}.</li>
        <li>Marque o problema e pixele os dados que não devem sair do computador.</li>
        <li>Clique em “Pedir ajuda”, confira o aviso e envie.</li>
      </ol>
      {state.isWayland && (
        <p>
          Se o atalho não funcionar, crie um em Configurações do GNOME → Teclado → Atalhos
          personalizados, com o comando <code>printhelp --capture=area</code>.
        </p>
      )}
    </div>
  )
}

interface Props {
  /** Stays mounted when hidden, so the draft and the pending answer are kept. */
  open: boolean
  state: HomeState
}

function HelpChat({ open, state }: Props): React.JSX.Element {
  const [chat, setChat] = useState<ChatSnapshot | null>(null)
  const [text, setText] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const { end, onScroll, follow, stick } = useFollowEnd()
  const { stage, text: partial } = useProgress(pending !== null)
  const typedPartial = useTypewriter(partial.length, partial.length)
  // The answer starts being revealed from what was already shown while waiting
  const [typedFrom, setTypedFrom] = useState(0)
  // Messages already shown whole; null until the conversation is first loaded
  const [revealed, setRevealed] = useState<number | null>(null)

  useEffect(() => {
    // Also picks up a change of settings and an answer that arrived to a previous window
    window.api.chat.getSnapshot().then((snapshot) => {
      setChat(snapshot)
      // What was already there when the window opened is not typed again
      setRevealed((current) => current ?? snapshot?.messages.length ?? 0)
    })
  }, [state])

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: 'end' })
  }, [open, chat, pending, error, typedPartial, end])

  if (!chat) return <section className="help-page" hidden={!open} />

  const apiAddress = chat.apiAddress ?? null
  const api = apiAddress !== null
  const maxLength = api ? API_MAX_QUERY_CHARS : MAX_MESSAGE_CHARS
  const empty = chat.messages.length === 0
  const shownWhole = revealed ?? chat.messages.length
  // The last answer is still being revealed
  const typing = chat.messages.length > shownWhole
  const canAsk = pending === null && !chat.full

  const send = async (): Promise<void> => {
    const message = text.trim()
    if (!message || !canAsk) return
    setPending(message)
    setTypedFrom(0)
    stick()
    // The field is cleared at once; the text comes back only if the message is not delivered
    setText('')
    setError(null)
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

  const reset = async (): Promise<void> => {
    await window.api.chat.reset()
    setError(null)
    setText('')
    setRevealed(0)
    stick()
    setChat(await window.api.chat.getSnapshot())
  }

  const suggest = (question: string): void => {
    setText(question.slice(0, maxLength))
    input.current?.focus()
  }

  return (
    <section className="help-page chat" hidden={!open} aria-label="Ajuda">
      <header>
        <h1>Ajuda</h1>
        <button onClick={() => window.api.home.capture('area')}>Capturar tela</button>
        <button disabled={empty || pending !== null} onClick={() => void reset()}>
          Nova conversa
        </button>
      </header>

      <div className="messages" aria-live="polite" onScroll={onScroll}>
        {empty && pending === null && <HowTo state={state} />}
        <p className="warning">
          {api
            ? 'Respostas geradas por IA podem estar erradas. Cada pergunta é respondida sozinha, sem lembrar as anteriores: escreva a pergunta completa.'
            : 'Respostas geradas por IA podem estar erradas e ainda não consultam os manuais da empresa.'}
        </p>
        {chat.messages.map((message, index) => (
          <Message
            key={index}
            message={message}
            onAsk={canAsk ? suggest : null}
            active={open}
            typing={
              index >= shownWhole && message.role === 'assistant'
                ? { from: typedFrom, onGrow: follow, onDone: () => setRevealed(index + 1) }
                : null
            }
          />
        ))}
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
        {chat.supportEnabled && !empty && !typing && (
          <Support
            key={chat.messages.length}
            answered={pending === null}
            needsSupport={chat.needsSupport}
            hint="Gere um resumo desta conversa para enviar ao suporte."
          />
        )}
        <div ref={end} />
      </div>

      <div className="composer">
        {chat.full ? (
          <p>A conversa chegou ao limite de mensagens. Comece uma nova conversa.</p>
        ) : (
          <>
            <textarea
              ref={input}
              className="message-input"
              aria-label="Sua mensagem"
              placeholder={api ? 'Faça uma pergunta completa…' : 'Escreva sua dúvida…'}
              rows={1}
              maxLength={maxLength}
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
              onClick={() => void send()}
            >
              <Icon name="send" />
            </button>
          </>
        )}
      </div>
    </section>
  )
}

export default HelpChat
