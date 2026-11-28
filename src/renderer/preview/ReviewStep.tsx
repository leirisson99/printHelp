import type { CaptureInfo } from '../../shared/preview'
import { captureDetails } from './captureDetails'
import { Icon } from './icons'

interface Props {
  image: HTMLImageElement | null
  size: { width: number; height: number } | null
  info: CaptureInfo | null
  copy: boolean
  disabled: boolean
  onCopy: (copy: boolean) => void
  onCancel: () => void
  onRetake: () => void
  onConfirm: () => void
}

/** First step: check the capture and its details before marking it. */
function ReviewStep(props: Props): React.JSX.Element {
  const { image, size, info } = props

  return (
    <div className="review">
      <div className="review-body">
        <div className="image">
          {image && size && (
            <img src={image.src} alt={`Captura de ${size.width} × ${size.height} pixels`} />
          )}
        </div>
        <aside className="details">
          <h2>Detalhes</h2>
          {info && size && (
            <dl>
              {captureDetails(info, size).map(({ label, value, missing }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd className={missing ? 'missing' : undefined}>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <label>
            <input
              type="checkbox"
              checked={props.copy}
              onChange={(event) => props.onCopy(event.target.checked)}
            />
            Copiar para a área de transferência ao salvar
          </label>
        </aside>
      </div>

      <footer>
        <span className="hint">Próximo passo: marcar o problema e perguntar.</span>
        <div className="buttons">
          <button className="ghost" disabled={props.disabled} onClick={props.onCancel}>
            Cancelar
          </button>
          <button className="with-icon" disabled={props.disabled} onClick={props.onRetake}>
            <Icon name="retake" />
            Refazer
          </button>
          <button
            className="primary with-icon"
            autoFocus
            disabled={props.disabled || !image}
            onClick={props.onConfirm}
          >
            <Icon name="check" />
            Confirmar
          </button>
        </div>
      </footer>
    </div>
  )
}

export default ReviewStep
