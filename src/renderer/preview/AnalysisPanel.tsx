import type { AnalysisState } from './useAnalysis'

interface Props {
  state: AnalysisState
  outdated: boolean
  onSend: () => void
  onBack: () => void
  onCancel: () => void
  onOpenChat: () => void
  /** With the chat open, the sidebar already shows what was identified. */
  chatOpen: boolean
}

function AnalysisPanel(props: Props): React.JSX.Element | null {
  const { state, outdated, onSend, onBack, onCancel, onOpenChat, chatOpen } = props
  if (state.step === 'idle' || (state.step === 'done' && !outdated && chatOpen)) return null

  return (
    <section className="analysis" aria-live="polite">
      {state.step === 'asking' && (
        <>
          <p>
            <strong>A imagem vai sair do seu computador.</strong> Ela será enviada como aparece
            aqui, com as marcações e o pixelado, ao servidor da empresa, ao OpenRouter e ao provedor
            do modelo. Confira se não há senhas ou outros dados que não devam ser enviados.
          </p>
          <div className="buttons">
            <button onClick={onBack}>Voltar</button>
            <button className="primary" onClick={onSend}>
              Enviar
            </button>
          </div>
        </>
      )}

      {state.step === 'running' && (
        <>
          <p>Analisando a imagem…</p>
          <div className="buttons">
            <button onClick={onCancel}>Cancelar análise</button>
          </div>
        </>
      )}

      {state.step === 'failed' && (
        <p className="error" role="alert">
          {state.message}
        </p>
      )}

      {state.step === 'done' && (
        <>
          {outdated && (
            <p className="outdated">
              Análise desatualizada: as marcações mudaram. Clique em “Pedir ajuda” para refazer.
            </p>
          )}
          <dl>
            <dt>Tela</dt>
            <dd>{state.analysis.tela}</dd>
            <dt>Erro</dt>
            <dd>
              {state.analysis.erro
                ? [state.analysis.erro.codigo, state.analysis.erro.mensagem]
                    .filter(Boolean)
                    .join(': ')
                : 'Nenhum erro identificado'}
            </dd>
            <dt>Contexto</dt>
            <dd>{state.analysis.contexto}</dd>
          </dl>
          {!outdated && (
            <div className="buttons doubt">
              <button onClick={onOpenChat}>Tirar dúvida</button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default AnalysisPanel
