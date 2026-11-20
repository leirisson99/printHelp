import { useEffect, useState } from 'react'
import type { PreviewAction, PreviewData } from '../../shared/preview'

function Preview(): React.JSX.Element {
  const [data, setData] = useState<PreviewData | null>(null)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    window.api.preview.getData().then(setData)
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') window.api.preview.respond('cancel', false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const respond = (action: PreviewAction, copy = false): void => {
    setSent(true)
    window.api.preview.respond(action, copy)
  }

  return (
    <main>
      <div className="image">
        {data && (
          <img src={data.imageDataUrl} alt={`Captura de ${data.width} × ${data.height} pixels`} />
        )}
      </div>
      <footer>
        <button disabled={sent || !data} onClick={() => respond('confirm', true)}>
          Copiar
        </button>
        <div className="buttons">
          <button disabled={sent} onClick={() => respond('cancel')}>
            Cancelar
          </button>
          <button disabled={sent} onClick={() => respond('retake')}>
            Refazer
          </button>
          <button className="primary" disabled={sent || !data} onClick={() => respond('confirm')}>
            Confirmar
          </button>
        </div>
      </footer>
    </main>
  )
}

export default Preview
