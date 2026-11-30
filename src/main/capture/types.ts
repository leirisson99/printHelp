export type CaptureMode = 'area' | 'screen' | 'window'
export type ProviderName = 'desktop-capturer' | 'portal'

/** Output contract consumed by the next stages. Do not break. */
export interface CaptureResult {
  id: string // uuid
  path: string // absolute path of the PNG
  metadata: CaptureMetadata
}

export interface CaptureMetadata {
  capturedAt: string // ISO 8601
  mode: CaptureMode
  platform: 'win32' | 'linux'
  sessionType: 'windows' | 'x11' | 'wayland'
  provider: ProviderName
  width: number
  height: number
  scaleFactor: number | null
  displayId: string | null
  windowTitle: string | null // null on Wayland
  processName: string | null // null on Wayland
}

/**
 * Capture methods resolve with a PNG in a temporary folder; `storage.saveCapture()`
 * moves it to its final location. `null` means the user cancelled.
 */
export interface CaptureProvider {
  readonly name: ProviderName
  isAvailable(): Promise<boolean>
  captureArea(): Promise<CaptureResult | null>
  captureScreen(): Promise<CaptureResult | null>
  captureWindow(): Promise<CaptureResult | null>
}
