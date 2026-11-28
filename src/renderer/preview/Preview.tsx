import { useEffect, useRef, useState } from 'react'
import type { PreviewAction } from '../../shared/preview'
import AnalysisPanel from './AnalysisPanel'
import AnnotationCanvas from './AnnotationCanvas'
import {
  addShape,
  COLORS,
  emptyHistory,
  redo,
  undo,
  type Shape,
  type Size,
  type Tool
} from './annotations'
import { exportAnnotatedPng } from './exportImage'
import TextEditor, { type TextEdit } from './TextEditor'
import { fontSize } from './textLayout'
import { useAnalysis } from './useAnalysis'

const TOOLS: { id: Tool; label: string }[] = [
  { id: 'arrow', label: 'Seta' },
  { id: 'rect', label: 'Retângulo' },
  { id: 'ellipse', label: 'Círculo' },
  { id: 'pixelate', label: 'Pixelar' },
  { id: 'text', label: 'Texto' }
]

type Discard = Extract<PreviewAction, 'cancel' | 'retake'>

/** The shape for the text being typed, or null when there is nothing to add. */
function textShape(edit: TextEdit | null): Shape | null {
  if (!edit?.value.trim()) return null
  return {
    tool: 'text',
    color: edit.color,
    from: edit.at,
    to: edit.at,
    text: edit.value.trimEnd()
  }
}

function Preview(): React.JSX.Element {
  const [capture, setCapture] = useState<{ image: HTMLImageElement; size: Size } | null>(null)
  const [analysisAvailable, setAnalysisAvailable] = useState(true)
  const analysis = useAnalysis()
  const [tool, setTool] = useState<Tool>('arrow')
  const [color, setColor] = useState<string>(COLORS[0].value)
  const [history, setHistory] = useState(emptyHistory)
  const [draft, setDraft] = useState<Shape | null>(null)
  const [pendingDiscard, setPendingDiscard] = useState<Discard | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [textEdit, setTextEdit] = useState<TextEdit | null>(null)
  // Read by event handlers: Enter, Esc and the blur that follows must act only once
  const textEditRef = useRef<TextEdit | null>(null)

  const updateText = (edit: TextEdit | null): void => {
    textEditRef.current = edit
    setTextEdit(edit)
  }

  const commitText = (): void => {
    const shape = textShape(textEditRef.current)
    updateText(null)
    if (shape) setHistory((current) => addShape(current, shape))
  }

  const annotated = history.shapes.length > 0
  // A drag in progress is on screen but not in the history, so it cannot be confirmed yet
  const cannotConfirm = sent || !capture || draft !== null

  useEffect(() => {
    window.api.preview.getData().then((data) => {
      setAnalysisAvailable(data.analysisAvailable)
      const image = new Image()
      image.onload = () => setCapture({ image, size: { width: data.width, height: data.height } })
      image.src = data.imageDataUrl
    })
  }, [])

  const discard = (action: Discard): void => {
    setSent(true)
    window.api.preview.respond(action, false)
  }

  // Annotations are lost with the capture, so ask before discarding them
  const askDiscard = (action: Discard): void => {
    if (annotated) setPendingDiscard(action)
    else discard(action)
  }

  const confirm = async (copy: boolean): Promise<void> => {
    if (!capture) return
    setSent(true)
    setError(null)
    try {
      // Includes the text still being typed
      const pending = textShape(textEditRef.current)
      const shapes = pending ? [...history.shapes, pending] : history.shapes
      const png =
        shapes.length > 0
          ? await exportAnnotatedPng(capture.image, capture.size, shapes)
          : undefined
      window.api.preview.respond('confirm', copy, png)
    } catch (failure) {
      console.error(failure)
      setError('Não foi possível gerar a imagem marcada. Nada foi salvo.')
      setSent(false)
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      // The text field handles its own keys
      if (sent || textEditRef.current) return
      if (event.key === 'Escape') {
        if (analysis.state.step === 'asking') analysis.back()
        else if (pendingDiscard) setPendingDiscard(null)
        else askDiscard('cancel')
      } else if (event.ctrlKey && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        setHistory(event.shiftKey ? redo : undo)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <main>
      <div className="toolbar" role="toolbar" aria-label="Anotação">
        <div className="group">
          {TOOLS.map(({ id, label }) => (
            <button key={id} aria-pressed={tool === id} onClick={() => setTool(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="group">
          {COLORS.map(({ name, value }) => (
            <button
              key={value}
              className="color"
              style={{ backgroundColor: value }}
              aria-label={name}
              title={name}
              aria-pressed={color === value}
              onClick={() => setColor(value)}
            />
          ))}
        </div>
        <div className="group">
          <button disabled={!annotated} onClick={() => setHistory(undo)} title="Ctrl+Z">
            Desfazer
          </button>
          <button
            disabled={history.undone.length === 0}
            onClick={() => setHistory(redo)}
            title="Ctrl+Shift+Z"
          >
            Refazer marcação
          </button>
        </div>
      </div>

      <div className="image">
        {capture && (
          <AnnotationCanvas
            image={capture.image}
            size={capture.size}
            shapes={history.shapes}
            draft={draft}
            tool={tool}
            color={color}
            onDraft={setDraft}
            onAdd={(shape) => setHistory((current) => addShape(current, shape))}
            editingText={textEdit !== null}
            onPlaceText={(at, screen) =>
              updateText({
                at,
                color,
                value: '',
                screen: {
                  x: screen.x,
                  y: screen.y,
                  fontSize: Math.max(12, fontSize(capture.size) * screen.scale)
                }
              })
            }
          />
        )}
      </div>

      {textEdit && (
        <TextEditor
          edit={textEdit}
          onChange={(value) => updateText({ ...textEdit, value })}
          onCommit={commitText}
          onCancel={() => updateText(null)}
        />
      )}

      <AnalysisPanel
        state={analysis.state}
        outdated={analysis.isOutdated(history.shapes)}
        onSend={() => {
          if (capture) void analysis.send(capture.image, capture.size, history.shapes)
        }}
        onBack={analysis.back}
        onCancel={analysis.cancel}
      />

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {pendingDiscard ? (
        <footer>
          <span>Descartar as marcações?</span>
          <div className="buttons">
            <button onClick={() => setPendingDiscard(null)}>Voltar</button>
            <button className="primary" disabled={sent} onClick={() => discard(pendingDiscard)}>
              Descartar
            </button>
          </div>
        </footer>
      ) : (
        <footer>
          <div className="buttons">
            <button disabled={cannotConfirm} onClick={() => confirm(true)}>
              Copiar
            </button>
            <button
              disabled={
                cannotConfirm ||
                !analysisAvailable ||
                analysis.state.step === 'asking' ||
                analysis.state.step === 'running'
              }
              onClick={analysis.ask}
            >
              Analisar
            </button>
            {!analysisAvailable && <small>Análise não configurada neste computador.</small>}
          </div>
          <div className="buttons">
            <button disabled={sent} onClick={() => askDiscard('cancel')}>
              Cancelar
            </button>
            <button disabled={sent} onClick={() => askDiscard('retake')}>
              Refazer
            </button>
            <button className="primary" disabled={cannotConfirm} onClick={() => confirm(false)}>
              Confirmar
            </button>
          </div>
        </footer>
      )}
    </main>
  )
}

export default Preview
