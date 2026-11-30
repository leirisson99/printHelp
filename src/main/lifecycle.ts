import { app } from 'electron'

/**
 * Enforces a single instance and keeps the app alive in the background.
 * `onReady` runs only in the primary instance; `onSecondInstance` receives the
 * command line of later launches, always after `onReady`.
 */
export function setupLifecycle(
  onReady: () => void,
  onSecondInstance: (argv: string[]) => void
): void {
  if (!app.requestSingleInstanceLock()) {
    app.quit()
    return
  }

  let ready = false
  const queued: string[][] = []

  app.on('second-instance', (_, argv) => {
    console.info('[app] Second instance blocked; PrintHelp is already running')
    if (ready) onSecondInstance(argv)
    else queued.push(argv)
  })

  // Listening to this event overrides the default behaviour of quitting the app
  app.on('window-all-closed', () => {})

  app
    .whenReady()
    .then(() => {
      onReady()
      ready = true
      queued.forEach(onSecondInstance)
    })
    .catch((error) => {
      console.error('[app] Failed to start', error)
      app.quit()
    })
}
