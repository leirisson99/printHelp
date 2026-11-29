import { useEffect, useState } from 'react'
import AnnotationCanvas from './AnnotationCanvas'
import {
  addShape,
  COLORS,
  DEFAULT_THICKNESS,
  emptyHistory,
  undo,
  type Shape,
  type Size,
  type Tool
} from './annotations'
import { exportAnnotatedPng } from './exportImage'
import { Icon } from './icons'
import { useProgress } from '../shared/useProgress'

interface Props {
  image: HTMLImageElement
  size: Size
  /** True while the image is being sent. */
  sending: boolean
  error: string | null
  apiAddress: string | null
  onSend: (png: Uint8Array | undefined, shapes: Shape[]) => void
  onCancel: () => void
}

const TOOLS: { id: Tool; label: string }[] = [
  { id: 'pixelate', label: 'Pixelar' },
  { id: 'rect', label: 'Retângulo' },
  { id: 'arrow', label: 'Seta' }
]

const ignore = (): void => {}

/** The new capture, to hide data before it is sent to the conversation. */
function AttachStep(props: Props): React.JSX.Element {
  const { image, size, sending, onCancel } = props
  const { stage } = useProgress(sending)
  const [tool, setTool] = useState<Tool>('pixelate')
  const [history, setHistory] = useState(emptyHistory)
  const [dragging, setDragging] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // Captured first: Esc leaves only this step, not the conversation
    const onKeyDown = (event: KeyboardEvent): void => {
      event.stopImmediatePropagation()
      if (event.key === 'Escape') onCancel()
      else if (event.ctrlKey && event.key.toLowerCase() === 'z') setHistory(undo)
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [onCancel])

  const send = async (): Promise<void> => {
    setFailed(false)
    try {
      const png = history.shapes.length
        ? await exportAnnotatedPng(image, size, history.shapes)
        : undefined
      props.onSend(png, history.shapes)
    } catch (error) {
      console.error(error)
      setFailed(true)
    }
  }

  return (
    <div className="attach">
      <div className="toolbar" role="toolbar" aria-label="Ferramentas da nova captura">
        <div className="group">
          {TOOLS.map(({ id, label }) => (
            <button
              key={id}
              className="tool"
              aria-label={label}
              title={label}
              aria-pressed={tool === id}
              onClick={() => setTool(id)}
            >
              <Icon name={id} />
            </button>
          ))}
          <span className="divider" />
          <button
            className="tool"
            aria-label="Desfazer"
            title="Desfazer (Ctrl+Z)"
            disabled={history.past.length === 0}
            onClick={() => setHistory(undo)}
          >
            <Icon name="undo" />
          </button>
        </div>
        <span className="hint">Esconda os dados sensíveis antes de enviar.</span>
      </div>

      <div className="image">
        <AnnotationCanvas
          image={image}
          size={size}
          shapes={history.shapes}
          tool={tool}
          color={COLORS[0].value}
          thickness={DEFAULT_THICKNESS}
          selected={null}
          editingText={false}
          onBusy={setDragging}
          onAdd={(shape) => setHistory((current) => addShape(current, shape))}
          onSelect={ignore}
          onMove={ignore}
          onPlaceText={ignore}
          onScale={ignore}
        />
      </div>

      {(props.error || failed) && (
        <p className="error" role="alert">
          {props.error ?? 'Não foi possível preparar a imagem. Nada foi enviado.'}
        </p>
      )}

      <footer>
        <span className="hint">
          {props.apiAddress
            ? `Ao enviar, a imagem vai para ${props.apiAddress}.`
            : 'Ao enviar, a imagem sai do seu computador para ser analisada pela IA.'}
        </span>
        <div className="buttons">
          <button className="ghost" onClick={onCancel}>
            Cancelar
          </button>
          <button className="primary with-icon" disabled={sending || dragging} onClick={send}>
            {sending ? (stage ?? 'Enviando…') : 'Enviar para a conversa'}
            <Icon name="send" />
          </button>
        </div>
      </footer>
    </div>
  )
}

export default AttachStep
