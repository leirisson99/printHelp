import { randomUUID } from 'crypto'
import type { Message, MessageBus } from 'dbus-next'

const PORTAL_NAME = 'org.freedesktop.portal.Desktop'
const PORTAL_PATH = '/org/freedesktop/portal/desktop'
const SCREENSHOT_INTERFACE = 'org.freedesktop.portal.Screenshot'
const REQUEST_INTERFACE = 'org.freedesktop.portal.Request'
const RESPONSE_SUCCESS = 0
const RESPONSE_CANCELLED = 1

// dbus-next is Linux only, so it is loaded on demand
async function loadDbus(): Promise<typeof import('dbus-next')> {
  const module = await import('dbus-next')
  return (module as unknown as { default?: typeof module }).default ?? module
}

/**
 * Calls the Screenshot portal and waits for its Response signal.
 * Resolves with the screenshot URI, or null when the user cancels.
 */
export async function requestScreenshot(interactive: boolean): Promise<string | null> {
  const dbus = await loadDbus()
  const bus: MessageBus = dbus.sessionBus()

  try {
    return await new Promise<string | null>((resolve, reject) => {
      const token = `printhelp_${randomUUID().replaceAll('-', '')}`
      let requestPath = ''

      bus.on('error', reject)
      bus.on('message', (message: Message) => {
        if (
          message.interface !== REQUEST_INTERFACE ||
          message.member !== 'Response' ||
          message.path !== requestPath
        ) {
          return
        }
        const [response, results] = message.body
        if (response === RESPONSE_CANCELLED) resolve(null)
        else if (response !== RESPONSE_SUCCESS) {
          reject(new Error(`Screenshot portal failed with response ${response}`))
        } else if (typeof results?.uri?.value !== 'string') {
          reject(new Error('Screenshot portal returned no file'))
        } else resolve(results.uri.value)
      })

      const send = async (): Promise<void> => {
        // Subscribe before calling the portal so the response cannot be missed
        await bus.call(
          new dbus.Message({
            destination: 'org.freedesktop.DBus',
            path: '/org/freedesktop/DBus',
            interface: 'org.freedesktop.DBus',
            member: 'AddMatch',
            signature: 's',
            body: [`type='signal',interface='${REQUEST_INTERFACE}',member='Response'`]
          })
        )
        // The bus name is known after the first reply
        // `name` exists at runtime but is missing from the typings
        const sender = (bus as MessageBus & { name: string }).name.slice(1).replaceAll('.', '_')
        requestPath = `${PORTAL_PATH}/request/${sender}/${token}`

        await bus.call(
          new dbus.Message({
            destination: PORTAL_NAME,
            path: PORTAL_PATH,
            interface: SCREENSHOT_INTERFACE,
            member: 'Screenshot',
            signature: 'sa{sv}',
            body: [
              '',
              {
                handle_token: new dbus.Variant('s', token),
                interactive: new dbus.Variant('b', interactive)
              }
            ]
          })
        )
      }
      send().catch(reject)
    })
  } finally {
    bus.disconnect()
  }
}

export async function isScreenshotPortalAvailable(): Promise<boolean> {
  try {
    const dbus = await loadDbus()
    const bus = dbus.sessionBus()
    try {
      await new Promise((resolve, reject) => {
        bus.on('error', reject)
        bus
          .call(
            new dbus.Message({
              destination: PORTAL_NAME,
              path: PORTAL_PATH,
              interface: 'org.freedesktop.DBus.Properties',
              member: 'Get',
              signature: 'ss',
              body: [SCREENSHOT_INTERFACE, 'version']
            })
          )
          .then(resolve, reject)
      })
      return true
    } finally {
      bus.disconnect()
    }
  } catch (error) {
    console.error('[capture] Screenshot portal is not available', error)
    return false
  }
}
