import type { AnalysisState } from './useAnalysis'
import { useProgress } from '../shared/useProgress'

interface Props {
  state: AnalysisState
  outdated: boolean
  onCancel: () => void
  onOpenChat: () => void
  /** With the chat open, the sidebar already shows what was identified. */
  chatOpen: boolean
  apiAddress: string | null
}

function AnalysisPanel(props: Props): React.JSX.Element | null {
  const { state, outdated, onCancel, onOpenChat, chatOpen, apiAddress } = props
  const { stage } = useProgress(state.step === 'running')
  if (state.step === 'idle' || (state.step === 'done' && !outdated && chatOpen)) return null

  return (
    <section className="analysis" aria-live="polite">
      {state.step === 'running' && (
        <>
          <p>{apiAddress ? (stage ?? 'Aguardando a resposta…') : 'Analisando a imagem…'}</p>
          <div className="buttons">
            <button onClick={onCancel}>{apiAddress ? 'Cancelar envio' : 'Cancelar análise'}</button>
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
              {apiAddress
                ? 'As marcações mudaram. Clique em “Pedir ajuda” para enviar a imagem de novo.'
                : 'Análise desatualizada: as marcações mudaram. Clique em “Pedir ajuda” para refazer.'}
            </p>
          )}
          {state.analysis && (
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
          )}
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
