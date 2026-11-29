import type { Session } from 'electron'

// YouTube refuses to play (error 153) in an app that does not identify itself
const APP_REFERRER = 'https://com.printhelp.app/'

/** Lets the YouTube player work in the chat, without giving pages any permission. */
export function allowVideoPlayer(session: Session): void {
  session.webRequest.onBeforeSendHeaders(
    { urls: ['https://www.youtube-nocookie.com/embed/*'] },
    (details, callback) => {
      callback({ requestHeaders: { ...details.requestHeaders, Referer: APP_REFERRER } })
    }
  )
  session.setPermissionRequestHandler((_, __, callback) => callback(false))
}
