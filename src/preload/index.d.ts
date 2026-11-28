import type { AttachApi } from '../shared/attach'
import type { ChatApi } from '../shared/chat'
import type { HomeApi } from '../shared/home'
import type { WindowApi } from '../shared/window'
import type { PreviewApi } from '../shared/preview'

declare global {
  interface Window {
    api: { preview: PreviewApi; chat: ChatApi; attach: AttachApi; home: HomeApi; window: WindowApi }
  }
}
