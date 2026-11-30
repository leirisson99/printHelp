import { useEffect, useState } from 'react'
import type { HomeCaptureMode, HomeState } from '../../shared/home'
import TitleBar from '../shared/TitleBar'
import HelpChat from './HelpChat'
import { Icon, type HomeIconName } from './icons'

type Page = 'captures' | 'help' | 'settings'

const PAGES: { id: Page; label: string; icon: HomeIconName }[] = [
  { id: 'captures', label: 'Capturas', icon: 'captures' },
  { id: 'help', label: 'Ajuda', icon: 'help' },
  { id: 'settings', label: 'Configurações', icon: 'settings' }
]

const MODE_ICONS: Record<HomeCaptureMode, HomeIconName> = {
  area: 'area',
  window: 'window',
  screen: 'screen'
}

const FIRST_ROW = 3

function Captures({ state }: { state: HomeState }): React.JSX.Element {
  const [all, setAll] = useState(false)
  const shown = all ? state.recent : state.recent.slice(0, FIRST_ROW)

  return (
    <>
      {state.captureInProgress && (
        <div className="resume">
          <span>Você tem uma captura em andamento.</span>
          <button className="primary" onClick={() => window.api.home.resumeCapture()}>
            Voltar para a captura
          </button>
        </div>
      )}

      <header>
        <h1>Nova captura</h1>
        <p>Capture a tela do sistema onde está com dúvida ou erro.</p>
      </header>

      <div className="modes">
        {state.modes.map(({ mode, label, hasShortcut }) => (
          <button
            key={mode}
            className={hasShortcut ? 'mode primary' : 'mode'}
            onClick={() => window.api.home.capture(mode)}
          >
            <Icon name={MODE_ICONS[mode]} />
            <span className="mode-label">
              <span>{label}</span>
              {hasShortcut && <kbd>{state.shortcut}</kbd>}
            </span>
          </button>
        ))}
      </div>

      {state.isWayland && (
        <p className="notice">
          <Icon name="info" />
          Ubuntu (Wayland): a seleção de área ou janela usa a ferramenta nativa do GNOME.
        </p>
      )}

      <section>
        <div className="section-title">
          <h2>Recentes</h2>
          {state.recent.length > FIRST_ROW && (
            <button className="link" onClick={() => setAll(!all)}>
              {all ? 'Ver menos' : 'Ver todas'}
            </button>
          )}
        </div>
        {shown.length === 0 ? (
          <p className="empty">
            Nenhuma captura ainda. Use um dos botões acima ou o atalho {state.shortcut}.
          </p>
        ) : (
          <ul className="recent">
            {shown.map((capture) => (
              <li key={capture.id}>
                <button className="card" onClick={() => window.api.home.openCapture(capture.id)}>
                  <span className="thumbnail">
                    {capture.thumbnailDataUrl && <img src={capture.thumbnailDataUrl} alt="" />}
                  </span>
                  <strong>{capture.title}</strong>
                  <span>{capture.meta}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function ApiForm({ state }: { state: HomeState }): React.JSX.Element {
  const [url, setUrl] = useState(state.api.url)
  const [port, setPort] = useState(state.api.port)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const save = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    setFeedback(null)
    try {
      const result = await window.api.home.setApi(url, port)
      if (result.status === 'invalid') setFeedback({ ok: false, text: result.message })
      else if (result.status === 'ok') {
        const saved = await window.api.home.getState()
        setUrl(saved.api.url)
        setPort(saved.api.port)
        setFeedback({ ok: true, text: 'Salvo. Vale a partir da próxima captura.' })
      } else {
        // Shows again what is really saved
        setUrl(state.api.url)
        setPort(state.api.port)
        setFeedback({ ok: false, text: 'Não foi possível salvar o endereço.' })
      }
    } catch (error) {
      console.error(error)
      setFeedback({ ok: false, text: 'Não foi possível salvar o endereço.' })
    }
  }

  return (
    <form className="api" onSubmit={(event) => void save(event)}>
      <strong>API própria</strong>
      <p>
        Preenchida, ela responde o chat e lê o print no lugar do assistente atual. Deixe a URL vazia
        para voltar. A API não tem autenticação: informe só um endereço em que você confia.
      </p>
      <div>
        <label>
          URL
          <input
            type="text"
            placeholder="http://127.0.0.1"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>
        <label className="port">
          Porta
          <input
            type="text"
            inputMode="numeric"
            placeholder="8000"
            value={port}
            onChange={(event) => setPort(event.target.value)}
          />
        </label>
        <button type="submit">Salvar</button>
      </div>
      {feedback && (
        <p className={feedback.ok ? 'done' : 'failed'} role={feedback.ok ? 'status' : 'alert'}>
          {feedback.text}
        </p>
      )}
    </form>
  )
}

function KeyForm({ state }: { state: HomeState }): React.JSX.Element {
  const [key, setKey] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const save = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    setFeedback(null)
    try {
      const result = await window.api.home.setModelKey(key)
      if (result.status === 'ok') {
        // The key is not kept on screen
        setKey('')
        setFeedback({ ok: true, text: 'Chave salva. Vale a partir da próxima captura.' })
      } else setFeedback({ ok: false, text: result.message })
    } catch (error) {
      console.error(error)
      setFeedback({ ok: false, text: 'Não foi possível salvar a chave.' })
    }
  }

  const remove = async (): Promise<void> => {
    const removed = await window.api.home.removeModelKey()
    setFeedback(
      removed
        ? { ok: true, text: 'Chave apagada.' }
        : { ok: false, text: 'Não foi possível apagar a chave.' }
    )
  }

  return (
    <form className="api" onSubmit={(event) => void save(event)}>
      <strong>Chave do OpenRouter</strong>
      <p>
        Usada quando não há API própria: o app chama o modelo direto. A chave é pessoal e o uso é
        cobrado na conta dela. Não digite a chave da empresa no computador de um cliente.
      </p>
      <div>
        <label>
          Chave
          <input
            type="password"
            autoComplete="off"
            placeholder={state.hasModelKey ? 'Chave salva' : 'sk-or-…'}
            value={key}
            onChange={(event) => setKey(event.target.value)}
          />
        </label>
        <button type="submit" disabled={!key.trim()}>
          Salvar
        </button>
        {state.hasModelKey && (
          <button type="button" onClick={() => void remove()}>
            Apagar chave
          </button>
        )}
      </div>
      {feedback && (
        <p className={feedback.ok ? 'done' : 'failed'} role={feedback.ok ? 'status' : 'alert'}>
          {feedback.text}
        </p>
      )}
    </form>
  )
}

function Settings({ state }: { state: HomeState }): React.JSX.Element {
  const [failed, setFailed] = useState(false)

  const setSupport = async (enabled: boolean): Promise<void> => {
    setFailed(false)
    try {
      // The new value arrives with the state, only after it is saved
      setFailed(!(await window.api.home.setSupportEnabled(enabled)))
    } catch (error) {
      console.error(error)
      setFailed(true)
    }
  }

  return (
    <>
      <header>
        <h1>Configurações</h1>
        <p>Preferências deste computador.</p>
      </header>
      <label className="toggle">
        <span>
          <strong>Encaminhar para o suporte</strong>
          <span>
            No chat, oferece um resumo da conversa para você enviar ao suporte. Desligado, o
            assistente apenas tira dúvidas.
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={state.supportEnabled}
          onChange={(event) => void setSupport(event.target.checked)}
        />
      </label>
      {failed && (
        <p className="error" role="alert">
          Não foi possível salvar a preferência.
        </p>
      )}
      <ApiForm state={state} />
      <KeyForm state={state} />
      <dl className="settings">
        <dt>Atalho de captura</dt>
        <dd>{state.shortcut}</dd>
        <dt>Ajuda por IA</dt>
        <dd>
          {state.apiAddress
            ? `API própria em ${state.apiAddress}`
            : state.hasModelKey
              ? 'Direto no OpenRouter, com a chave deste computador'
              : state.helpConfigured
                ? 'Configurada neste computador'
                : 'Não configurada'}
        </dd>
        <dt>Pasta das capturas</dt>
        <dd>
          <code>{state.capturesFolder}</code>
          <button onClick={() => window.api.home.openCapturesFolder()}>Abrir pasta</button>
        </dd>
      </dl>
    </>
  )
}

function Home(): React.JSX.Element {
  const [state, setState] = useState<HomeState | null>(null)
  const [page, setPage] = useState<Page>('captures')

  useEffect(() => {
    const load = (): void => {
      window.api.home.getState().then(setState)
    }
    load()
    return window.api.home.onChanged(load)
  }, [])

  return (
    <div className="window">
      <TitleBar title="PrintHelp" />
      <div className="home">
        <nav>
          {PAGES.map(({ id, label, icon }) => (
            <button
              key={id}
              aria-current={page === id ? 'page' : undefined}
              onClick={() => setPage(id)}
            >
              <Icon name={icon} />
              {label}
            </button>
          ))}
          {state && (
            <div className="shortcut">
              <span>Atalho de captura</span>
              <kbd>{state.shortcut}</kbd>
            </div>
          )}
        </nav>
        <main hidden={page === 'help'}>
          {state && page === 'captures' && <Captures state={state} />}
          {state && page === 'settings' && <Settings state={state} />}
        </main>
        {state && <HelpChat open={page === 'help'} state={state} />}
      </div>
    </div>
  )
}

export default Home
