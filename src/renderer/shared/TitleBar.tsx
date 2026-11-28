interface Props {
  title: string
  /** Replaces the plain close, for windows that have to ask first. */
  onClose?: () => void
}

/** Title bar of the layout. The system one does not show these buttons on Wayland. */
function TitleBar({ title, onClose }: Props): React.JSX.Element {
  return (
    <div className="titlebar">
      <span className="titlebar-name">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        {title}
      </span>
      <span className="titlebar-buttons">
        <button
          aria-label="Minimizar"
          title="Minimizar"
          onClick={() => window.api.window.minimize()}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
          </svg>
        </button>
        <button
          className="close"
          aria-label="Fechar"
          title="Fechar"
          onClick={onClose ?? (() => window.api.window.close())}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </span>
    </div>
  )
}

export default TitleBar
