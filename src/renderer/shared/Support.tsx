import { useState } from 'react'
import { Icon } from '../preview/icons'

interface Props {
  /** There is an answer to ask about. */
  answered: boolean
  /** The last answer said the case should go to a person. */
  needsSupport: boolean
  hint: string
}

/** "Isso resolveu?" and the summary for the human support. Remount it on each new message. */
export default function Support({ answered, needsSupport, hint }: Props): React.JSX.Element {
  // Answer to "Isso resolveu?" about the last reply
  const [solved, setSolved] = useState<boolean | null>(null)
  const [summary, setSummary] = useState<string | null>(null)
  const [copied, setCopied] = useState<boolean | null>(null)
  const suggested = solved === false || (needsSupport && solved !== true)

  const showSummary = async (): Promise<void> => {
    setCopied(null)
    setSummary(await window.api.chat.getSummary())
  }

  return (
    <>
      {answered && (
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

      <div className={suggested ? 'support suggested' : 'support'}>
        <Icon name="headset" />
        <div>
          <strong>Falar com o suporte</strong>
          <span>{hint}</span>
        </div>
        <button onClick={showSummary}>Ver resumo</button>
      </div>

      {summary !== null && (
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
    </>
  )
}
