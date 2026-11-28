// Icons of the product layout, drawn inline: nothing is loaded from the network

const PATHS = {
  select: <path d="M5 3l14 8-6 2-2 6z" />,
  arrow: <path d="M5 19L19 5M9 5h10v10" />,
  rect: <rect x="4" y="6" width="16" height="12" rx="1" />,
  ellipse: <circle cx="12" cy="12" r="8" />,
  text: <path d="M5 6V4h14v2M12 4v16M9 20h6" />,
  step: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M11 9l2-1v8" />
    </>
  ),
  pixelate: (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 5.1A10 10 0 0 1 12 5c5 0 9 5 10 7a14 14 0 0 1-2.4 3.2M6.6 6.6C4.3 8 2.7 10.3 2 12c1 2 5 7 10 7 1.8 0 3.4-.6 4.8-1.4" />
    </>
  ),
  undo: <path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />,
  redo: <path d="M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3" />,
  send: <path d="M5 12h14M13 6l6 6-6 6" />,
  shield: <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" />,
  check: <path d="M5 12l5 5L20 7" />,
  retake: <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />,
  capture: (
    <>
      <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  headset: (
    <path d="M3 18v-6a9 9 0 0 1 18 0v6M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z" />
  ),
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
}

export type IconName = keyof typeof PATHS

export function Icon({ name }: { name: IconName }): React.JSX.Element {
  return (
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
      {PATHS[name]}
    </svg>
  )
}
