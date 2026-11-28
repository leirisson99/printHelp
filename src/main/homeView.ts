import type { HomeState } from '../shared/home'
import type { CaptureMode, CaptureResult } from './capture/types'
import { captureMenuItems, formatWhen } from './trayMenu'

const MODE_NAMES: Record<CaptureMode, string> = {
  area: 'Área',
  window: 'Janela',
  screen: 'Tela inteira'
}

export const MAX_RECENT = 60

/** Texts of a recent capture card. */
export function describeCapture(
  capture: CaptureResult,
  screenName: string | null,
  now: Date
): { id: string; title: string; meta: string } {
  const { mode, capturedAt, width, height } = capture.metadata
  return {
    id: capture.id,
    title: screenName?.trim() || 'Captura sem análise',
    meta: [formatWhen(capturedAt, now), MODE_NAMES[mode], `${width}×${height}`].join(' · ')
  }
}

export function captureButtons(isWayland: boolean): HomeState['modes'] {
  const labels: Record<CaptureMode, string> = {
    area: isWayland ? 'Área ou janela' : 'Área selecionada',
    window: 'Janela ativa',
    screen: 'Tela inteira'
  }
  return captureMenuItems(isWayland).map(({ mode, hasShortcut }) => ({
    mode,
    hasShortcut,
    label: labels[mode]
  }))
}
