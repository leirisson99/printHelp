export interface TextEdit {
  /** Where the text goes, in image pixels. */
  at: { x: number; y: number }
  /** Where the field appears, in window pixels, with the on-screen font size. */
  screen: { x: number; y: number; fontSize: number }
  color: string
  value: string
}

interface Props {
  edit: TextEdit
  onChange: (value: string) => void
  onCommit: () => void
  onCancel: () => void
}

const FIELD_WIDTH = 260

function TextEditor({ edit, onChange, onCommit, onCancel }: Props): React.JSX.Element {
  return (
    <textarea
      className="text-editor"
      aria-label="Texto da marcação"
      autoFocus
      rows={Math.max(1, edit.value.split('\n').length)}
      value={edit.value}
      style={{
        left: Math.max(0, Math.min(edit.screen.x, window.innerWidth - FIELD_WIDTH)),
        top: edit.screen.y,
        width: FIELD_WIDTH,
        fontSize: edit.screen.fontSize,
        color: edit.color
      }}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onCommit}
      onKeyDown={(event) => {
        // Keys typed here never reach the preview shortcuts
        event.stopPropagation()
        // Enter that only finishes an accent or IME composition is not a commit
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Escape') onCancel()
        else if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault()
          onCommit()
        }
      }}
    />
  )
}

export default TextEditor
