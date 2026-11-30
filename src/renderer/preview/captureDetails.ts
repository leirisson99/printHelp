import type { CaptureInfo } from '../../shared/preview'

const MODES: Record<CaptureInfo['mode'], string> = {
  area: 'Área selecionada',
  window: 'Janela ativa',
  screen: 'Tela inteira'
}

const SOURCES: Record<CaptureInfo['sessionType'], string> = {
  wayland: 'Portal GNOME (Wayland)',
  x11: 'Captura de tela (X11)',
  windows: 'Captura de tela (Windows)'
}

export interface Detail {
  label: string
  value: string
  /** True when the system does not provide the information. */
  missing?: boolean
}

/** Rows of the "Detalhes" panel. */
export function captureDetails(
  info: CaptureInfo,
  size: { width: number; height: number }
): Detail[] {
  const date = new Date(info.capturedAt)
  const when = `${date.toLocaleDateString('pt-BR')} ${date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  })}`
  const unavailable = info.sessionType === 'wayland' ? 'Não disponível no Wayland' : 'Não se aplica'

  return [
    { label: 'Modo', value: MODES[info.mode] },
    { label: 'Resolução', value: `${size.width} × ${size.height}` },
    { label: 'Capturado em', value: when },
    { label: 'Origem', value: SOURCES[info.sessionType] },
    {
      label: 'Janela',
      value: info.windowTitle ?? unavailable,
      missing: info.windowTitle === null
    }
  ]
}
