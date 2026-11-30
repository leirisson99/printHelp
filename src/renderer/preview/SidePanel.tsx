import { COLORS, MAX_THICKNESS, MIN_THICKNESS, shapeName, type Shape } from './annotations'
import { Icon } from './icons'

interface Props {
  color: string
  thickness: number
  shapes: Shape[]
  selected: number | null
  onColor: (color: string) => void
  onThickness: (thickness: number) => void
  onSelect: (index: number) => void
  onRemove: (index: number) => void
}

function SidePanel(props: Props): React.JSX.Element {
  const { color, thickness, shapes, selected } = props

  return (
    <aside className="panel">
      <section>
        <h2>Cor</h2>
        <div className="swatches">
          {COLORS.map(({ name, value }) => (
            <button
              key={value}
              className="color"
              style={{ backgroundColor: value }}
              aria-label={name}
              title={name}
              aria-pressed={color === value}
              onClick={() => props.onColor(value)}
            />
          ))}
        </div>
      </section>

      <section>
        <h2>
          <label htmlFor="thickness">Espessura</label>
        </h2>
        <input
          id="thickness"
          type="range"
          min={MIN_THICKNESS}
          max={MAX_THICKNESS}
          value={thickness}
          onChange={(event) => props.onThickness(Number(event.target.value))}
        />
      </section>

      <section className="layers">
        <h2>Marcações</h2>
        {shapes.length === 0 && <p>Nenhuma marcação ainda.</p>}
        <ul>
          {shapes.map((shape, index) => (
            <li key={index} className={selected === index ? 'selected' : undefined}>
              <button
                className="layer"
                aria-pressed={selected === index}
                onClick={() => props.onSelect(index)}
              >
                <span
                  className="dot"
                  style={{
                    background: shape.tool === 'pixelate' ? 'var(--muted)' : shape.color
                  }}
                />
                <span className="name">{shapeName(shapes, index)}</span>
              </button>
              <button
                className="remove"
                aria-label={`Apagar ${shapeName(shapes, index)}`}
                title="Apagar (Delete)"
                onClick={() => props.onRemove(index)}
              >
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <p className="privacy">
        <Icon name="shield" />
        <span>Áreas pixeladas são aplicadas na imagem antes de salvar ou enviar.</span>
      </p>
    </aside>
  )
}

export default SidePanel
