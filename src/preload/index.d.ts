import type { PreviewApi } from '../shared/preview'

declare global {
  interface Window {
    api: { preview: PreviewApi }
  }
}
