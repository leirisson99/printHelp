import { useCallback, useEffect, useRef, useState } from 'react'
import { API_MAX_QUERY_CHARS, MAX_MESSAGE_CHARS } from '../../shared/chat'
import type { CaptureInfo, PreviewAction } from '../../shared/preview'
import AnalysisPanel from './AnalysisPanel'
import AnnotationCanvas from './AnnotationCanvas'
import {
  addShape,
  COLORS,
  DEFAULT_THICKNESS,
  emptyHistory,
  redo,
  removeShape,
  replaceShape,
  undo,
  type Shape,
  type Size,
  type Tool
} from './annotations'
import TitleBar from '../shared/TitleBar'
import HelpView from './HelpView'
import { exportAnnotatedPng } from './exportImage'
import { Icon } from './icons'
import ReviewStep from './ReviewStep'
import SidePanel from './SidePanel'
import TextEditor, { type TextEdit } from './TextEditor'
import { fontSize } from './textLayout'
import { useAnalysis } from './useAnalysis'

const TOOLS: { id: Tool; label: string; key: string }[] = [
  { id: 'select', label: 'Selecionar', key: 'v' },
  { id: 'arrow', label: 'Seta', key: 'a' },
  { id: 'rect', label: 'Retângulo', key: 'r' },
  { id: 'ellipse', label: 'Círculo', key: 'c' },
  { id: 'text', label: 'Texto', key: 't' },
  { id: 'step', label: 'Número de passo', key: 'n' },
  { id: 'pixelate', label: 'Pixelar', key: 'b' }
]

type Discard = Extract<PreviewAction, 'cancel' | 'retake'>

/** A question asked before closing the window loses something. */
interface Pending {
  message: string
  label: string
  proceed: () => void
}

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
  const [apiAddress, setApiAddress] = useState<string | null>(null)
  const [ownKey, setOwnKey] = useState(false)
  // The capture is checked first, then marked
  const [step, setStep] = useState<'review' | 'edit'>('review')
  const [info, setInfo] = useState<CaptureInfo | null>(null)
  const [copyOnSave, setCopyOnSave] = useState(false)
  const analysis = useAnalysis()
  const [tool, setTool] = useState<Tool>('rect')
  const [thickness, setThickness] = useState(DEFAULT_THICKNESS)
  const [selected, setSelected] = useState<number | null>(null)
  const [scale, setScale] = useState(1)
  const [question, setQuestion] = useState('')
  // True after "Pedir ajuda", until the answer arrives
  const [wantsHelp, setWantsHelp] = useState(false)
  const [color, setColor] = useState<string>(COLORS[0].value)
  const [history, setHistory] = useState(emptyHistory)
  const [dragging, setDragging] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)
  // `loaded` keeps the conversation mounted after the sidebar is closed
  const [chat, setChat] = useState({ open: false, loaded: false, started: false })
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedPath, setSavedPath] = useState<string | null>(null)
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
  const cannotConfirm = sent || !capture || dragging
  const outdated = analysis.isOutdated(history.shapes)
  const analyzed = analysis.state.step === 'done' && !outdated
  const showScale = useCallback((value: number) => setScale(value), [])

  // With the own API, opening the chat means a question was already answered
  const openChat = (): void =>
    setChat((current) => ({
      open: true,
      loaded: true,
      started: current.started || apiAddress !== null
    }))

  // The chat opens by itself once the analysis asked by "Pedir ajuda" arrives
  if (wantsHelp && analyzed) {
    setWantsHelp(false)
    openChat()
  }

  // A failed or cancelled first request goes back to the editor, which shows what happened
  if (wantsHelp && (analysis.state.step === 'failed' || analysis.state.step === 'idle')) {
    setWantsHelp(false)
    setChat((current) => ({ ...current, open: false, loaded: current.started }))
  }

  // Sends at once and waits in the chat
  const askHelp = (): void => {
    if (analyzed) openChat()
    else if (capture) {
      setWantsHelp(true)
      setChat((current) => ({ ...current, open: true, loaded: true }))
      void analysis.send(capture.image, capture.size, history.shapes, question)
    }
  }

  const changeHistory = (action: typeof undo): void => {
    setSelected(null)
    setHistory(action)
  }

  const remove = (index: number): void => {
    setSelected(null)
    setHistory((current) => removeShape(current, index))
  }

  useEffect(() => {
    window.api.preview.getData().then((data) => {
      setAnalysisAvailable(data.analysisAvailable)
      setApiAddress(data.apiAddress)
      setOwnKey(data.ownKey)
      setInfo(data.info)
      const image = new Image()
      image.onload = () => setCapture({ image, size: { width: data.width, height: data.height } })
      image.src = data.imageDataUrl
    })
  }, [])

  const discard = (action: Discard): void => {
    setSent(true)
    window.api.preview.respond(action, false)
  }

  // Annotations and the conversation are lost with the window, so ask before
  const askDiscard = (action: Discard): void => {
    const lost = [annotated && 'as marcações', chat.started && 'a conversa'].filter(Boolean)
    if (lost.length === 0) discard(action)
    else {
      setPending({
        message: `Descartar ${lost.join(' e ')}?`,
        label: 'Descartar',
        proceed: () => discard(action)
      })
    }
  }

  /** The flattened image on screen, or undefined without annotations. */
  const currentPng = async (): Promise<Uint8Array | undefined> => {
    if (!capture) return undefined
    // Includes the text still being typed
    const pending = textShape(textEditRef.current)
    const shapes = pending ? [...history.shapes, pending] : history.shapes
    return shapes.length > 0
      ? await exportAnnotatedPng(capture.image, capture.size, shapes)
      : undefined
  }

  const saveImage = async (): Promise<void> => {
    setSaving(true)
    setError(null)
    setSavedPath(null)
    try {
      const result = await window.api.preview.saveImage(await currentPng())
      if (result.status === 'saved') setSavedPath(result.path)
      else if (result.status === 'error') setError(result.message)
    } catch (failure) {
      console.error(failure)
      setError('Não foi possível salvar a imagem.')
    } finally {
      setSaving(false)
    }
  }

  const save = async (copy: boolean): Promise<void> => {
    if (!capture) return
    setSent(true)
    setError(null)
    try {
      const png = await currentPng()
      window.api.preview.respond('confirm', copy, png)
    } catch (failure) {
      console.error(failure)
      setError('Não foi possível gerar a imagem marcada. Nada foi salvo.')
      setSent(false)
    }
  }

  const confirm = (copyNow: boolean): void => {
    const copy = copyNow || copyOnSave
    if (!chat.started) void save(copy)
    else {
      setPending({
        message: 'A conversa não é salva junto com a captura. Continuar?',
        label: 'Continuar',
        proceed: () => {
          setPending(null)
          void save(copy)
        }
      })
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      // The text field handles its own keys
      if (sent || textEditRef.current) return
      // In the help view only Esc applies: the editor is not on screen
      if (chat.open) {
        if (event.key === 'Escape') {
          if (pending) setPending(null)
          else setChat((current) => ({ ...current, open: false }))
        }
        return
      }
      if (step === 'review') {
        if (event.key === 'Escape') {
          if (pending) setPending(null)
          else askDiscard('cancel')
        }
        return
      }
      // Typing in the chat must not close the preview or undo annotations
      if (event.target instanceof HTMLTextAreaElement) return
      if (event.target instanceof HTMLInputElement && event.target.type === 'text') return
      if (event.key === 'Escape') {
        if (pending) setPending(null)
        else if (selected !== null) setSelected(null)
        else askDiscard('cancel')
      } else if (event.ctrlKey && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        changeHistory(event.shiftKey ? redo : undo)
      } else if (event.key === 'Delete' && selected !== null) {
        remove(selected)
      } else if (!event.ctrlKey && !event.altKey && !event.metaKey) {
        const shortcut = TOOLS.find((item) => item.key === event.key.toLowerCase())
        if (shortcut) setTool(shortcut.id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <div className="window">
      <TitleBar
        title={
          step === 'review'
            ? 'Captura concluída'
            : chat.open
              ? 'PrintHelp · Ajuda'
              : 'Anotar captura'
        }
        onClose={() => !sent && askDiscard('cancel')}
        onHome={() => window.api.window.openHome()}
        back={
          step === 'review'
            ? undefined
            : chat.open
              ? {
                  label: 'Voltar ao editor',
                  onClick: () => setChat((current) => ({ ...current, open: false }))
                }
              : {
                  label: 'Voltar',
                  onClick: () => {
                    setPending(null)
                    setSelected(null)
                    setStep('review')
                  }
                }
        }
      />
      {step === 'review' && (
        <ReviewStep
          image={capture?.image ?? null}
          size={capture?.size ?? null}
          info={info}
          copy={copyOnSave}
          disabled={sent}
          onCopy={setCopyOnSave}
          onCancel={() => askDiscard('cancel')}
          onRetake={() => askDiscard('retake')}
          onConfirm={() => setStep('edit')}
        />
      )}
      {step === 'edit' && !chat.open && (
        <main>
          <div className="editor">
            <div className="toolbar" role="toolbar" aria-label="Ferramentas de anotação">
              <div className="group">
                {TOOLS.map(({ id, label, key }) => (
                  <button
                    key={id}
                    className="tool"
                    aria-label={label}
                    title={`${label} (${key.toUpperCase()})`}
                    aria-pressed={tool === id}
                    onClick={() => {
                      setTool(id)
                      if (id !== 'select') setSelected(null)
                    }}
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
                  onClick={() => changeHistory(undo)}
                >
                  <Icon name="undo" />
                </button>
                <button
                  className="tool"
                  aria-label="Refazer marcação"
                  title="Refazer marcação (Ctrl+Shift+Z)"
                  disabled={history.future.length === 0}
                  onClick={() => changeHistory(redo)}
                >
                  <Icon name="redo" />
                </button>
              </div>

              <span className="zoom" title="Tamanho exibido da imagem">
                {Math.round(scale * 100)}%
              </span>

              <div className="buttons">
                <button className="ghost" disabled={sent} onClick={() => askDiscard('cancel')}>
                  Cancelar
                </button>
                <button disabled={sent} onClick={() => askDiscard('retake')}>
                  Refazer
                </button>
                <button disabled={cannotConfirm} onClick={() => confirm(true)}>
                  Copiar
                </button>
                <button disabled={cannotConfirm} onClick={() => confirm(false)}>
                  Confirmar
                </button>
              </div>
            </div>

            <div className="image">
              {capture && (
                <AnnotationCanvas
                  image={capture.image}
                  size={capture.size}
                  shapes={history.shapes}
                  tool={tool}
                  color={color}
                  thickness={thickness}
                  selected={selected}
                  onBusy={setDragging}
                  onAdd={(shape) => setHistory((current) => addShape(current, shape))}
                  onSelect={setSelected}
                  onMove={(index, shape) =>
                    setHistory((current) => replaceShape(current, index, shape))
                  }
                  onScale={showScale}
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
              outdated={outdated}
              onCancel={() => {
                setWantsHelp(false)
                analysis.cancel()
              }}
              onOpenChat={openChat}
              chatOpen={chat.open}
              apiAddress={apiAddress}
            />

            {savedPath && (
              <p className="saved" role="status">
                Imagem salva em {savedPath}
              </p>
            )}

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            {pending ? (
              <footer>
                <span>{pending.message}</span>
                <div className="buttons">
                  <button onClick={() => setPending(null)}>Voltar</button>
                  <button className="primary" disabled={sent} onClick={pending.proceed}>
                    {pending.label}
                  </button>
                </div>
              </footer>
            ) : (
              <footer>
                <input
                  type="text"
                  className="question"
                  aria-label="Descreva sua dúvida"
                  placeholder="O que você estava tentando fazer? (opcional)"
                  maxLength={apiAddress ? API_MAX_QUERY_CHARS : MAX_MESSAGE_CHARS}
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                />
                {!analysisAvailable && <small>Ajuda não configurada neste computador.</small>}
                <button disabled={cannotConfirm || saving} onClick={saveImage}>
                  Salvar só a imagem
                </button>
                <button
                  className="primary help"
                  disabled={
                    cannotConfirm || !analysisAvailable || analysis.state.step === 'running'
                  }
                  title={
                    apiAddress
                      ? `Envia a imagem e o texto para ${apiAddress}`
                      : ownKey
                        ? 'Envia a imagem ao OpenRouter, com a sua chave'
                        : 'Envia a imagem ao servidor da empresa e ao provedor do modelo'
                  }
                  onClick={askHelp}
                >
                  Pedir ajuda
                  <Icon name="send" />
                </button>
              </footer>
            )}
          </div>

          <SidePanel
            color={color}
            thickness={thickness}
            shapes={history.shapes}
            selected={selected}
            onColor={(value) => {
              setColor(value)
              // Also recolors what is selected
              const shape = selected === null ? undefined : history.shapes[selected]
              if (shape && selected !== null) {
                setHistory((current) => replaceShape(current, selected, { ...shape, color: value }))
              }
            }}
            onThickness={setThickness}
            onSelect={(index) => {
              setTool('select')
              setSelected(index)
            }}
            onRemove={remove}
          />
        </main>
      )}

      {chat.loaded && capture && (
        <HelpView
          open={chat.open}
          // The own API already received it with the image
          initialText={apiAddress ? '' : question}
          apiAddress={apiAddress}
          waiting={analysis.state.step === 'running' ? { question: question.trim() } : null}
          onCancelWaiting={analysis.cancel}
          image={capture.image}
          size={capture.size}
          shapes={history.shapes}
          onStarted={() => setChat((current) => ({ ...current, started: true }))}
        />
      )}

      {/* Outside the editor there is no footer of its own for this question */}
      {(chat.open || step === 'review') && pending && (
        <footer>
          <span>{pending.message}</span>
          <div className="buttons">
            <button onClick={() => setPending(null)}>Voltar</button>
            <button className="primary" disabled={sent} onClick={pending.proceed}>
              {pending.label}
            </button>
          </div>
        </footer>
      )}
    </div>
  )
}

export default Preview
