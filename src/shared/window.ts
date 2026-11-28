// Controls of the windows, which have their own title bar

export interface WindowApi {
  minimize: () => void
  close: () => void
}

export const WINDOW_MINIMIZE_CHANNEL = 'window:minimize'
export const WINDOW_CLOSE_CHANNEL = 'window:close'
