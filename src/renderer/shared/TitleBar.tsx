interface Props {
  title: string
  /** Replaces the plain close, for windows that have to ask first. */
  onClose?: () => void
  /** Returns to the previous screen of the same window. */
  back?: { label: string; onClick: () => void }
  /** Brings up the main window. */
  onHome?: () => void
}

function Icon({ path, size = 14 }: { path: string; size?: number }): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  )
}

const LOGO =
  'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'

/** Title bar of the layout. The system one does not show these buttons on Wayland. */
function TitleBar({ title, onClose, back, onHome }: Props): React.JSX.Element {
  return (
    <div className="titlebar">
      <span className="titlebar-name">
        <Icon path={LOGO} size={18} />
        {title}
      </span>

      {(onHome || back) && (
        <span className="titlebar-nav">
          {onHome && (
            <button onClick={onHome}>
              <Icon path="M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6" />
              Início
            </button>
          )}
          {back && (
            <button onClick={back.onClick}>
              <Icon path="M19 12H5M11 6l-6 6 6 6" />
              {back.label}
            </button>
          )}
        </span>
      )}

      <span className="titlebar-buttons">
        <button
          aria-label="Minimizar"
          title="Minimizar"
          onClick={() => window.api.window.minimize()}
        >
          <Icon path="M5 12h14" />
        </button>
        <button
          className="close"
          aria-label="Fechar"
          title="Fechar"
          onClick={onClose ?? (() => window.api.window.close())}
        >
          <Icon path="M6 6l12 12M18 6L6 18" />
        </button>
      </span>
    </div>
  )
}

export default TitleBar
