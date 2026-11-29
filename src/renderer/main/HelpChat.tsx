import { useEffect, useRef, useState } from 'react'
import { API_MAX_QUERY_CHARS, MAX_MESSAGE_CHARS, type ChatSnapshot } from '../../shared/chat'
import type { HomeState } from '../../shared/home'
import { Icon } from '../preview/icons'
import Message from '../shared/Message'
import Support from '../shared/Support'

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
  // Destination the notice was accepted for; undefined while it was not
  const [agreedTo, setAgreedTo] = useState<string | null>()
  const [text, setText] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Also picks up a change of settings and an answer that arrived to a previous window
    window.api.chat.getSnapshot().then(setChat)
  }, [state])

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: 'end' })
  }, [open, chat, pending, error])

  if (!chat) return <section className="help-page" hidden={!open} />

  const apiAddress = chat.apiAddress ?? null
  const api = apiAddress !== null
  const maxLength = api ? API_MAX_QUERY_CHARS : MAX_MESSAGE_CHARS
  const empty = chat.messages.length === 0
  const agreed = !empty || agreedTo === apiAddress
  const canAsk = pending === null && !chat.full && agreed

  const send = async (): Promise<void> => {
    const message = text.trim()
    if (!message || !canAsk) return
    setPending(message)
    setError(null)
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

  const reset = async (): Promise<void> => {
    await window.api.chat.reset()
    setError(null)
    setText('')
    setAgreedTo(undefined)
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

      <div className="messages" aria-live="polite">
        {empty && pending === null && <HowTo state={state} />}
        <p className="warning">
          {api
            ? 'Respostas geradas por IA podem estar erradas. Cada pergunta é respondida sozinha, sem lembrar as anteriores: escreva a pergunta completa.'
            : 'Respostas geradas por IA podem estar erradas e ainda não consultam os manuais da empresa.'}
        </p>
        {chat.messages.map((message, index) => (
          <Message key={index} message={message} onAsk={canAsk ? suggest : null} active={open} />
        ))}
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
        {chat.supportEnabled && !empty && (
          <Support
            key={chat.messages.length}
            answered={pending === null}
            needsSupport={chat.needsSupport}
            hint="Gere um resumo desta conversa para enviar ao suporte."
          />
        )}
        <div ref={end} />
      </div>

      {!agreed ? (
        <div className="composer consent">
          <p>
            <strong>O que você escrever vai sair do seu computador</strong>
            {api
              ? `, para ${apiAddress}. Essa API pode registrar as perguntas e repassar os dados a um provedor de modelo.`
              : ', para o servidor da empresa, o OpenRouter e o provedor do modelo.'}{' '}
            Não escreva senhas nem dados sigilosos.
          </p>
          <button className="primary" onClick={() => setAgreedTo(apiAddress)}>
            Entendi, continuar
          </button>
        </div>
      ) : (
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
      )}
    </section>
  )
}

export default HelpChat
