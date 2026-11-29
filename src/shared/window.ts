// Controls of the windows, which have their own title bar

export interface WindowApi {
  minimize: () => void
  close: () => void
  /** Brings up the main window, keeping the current one open. */
  openHome: () => void
}

export const WINDOW_MINIMIZE_CHANNEL = 'window:minimize'
export const WINDOW_CLOSE_CHANNEL = 'window:close'
export const WINDOW_HOME_CHANNEL = 'window:home'
