import { describe, expect, it, vi } from 'vitest'
import { requestScreenshot } from './portalRequest'

const fake = vi.hoisted(() => ({ response: 0, connectionError: false }))

vi.mock('dbus-next', async () => {
  const { EventEmitter } = await import('events')
  class Message {
    constructor(fields: object) {
      Object.assign(this, fields)
    }
  }
  class Variant {
    constructor(
      readonly signature: string,
      readonly value: unknown
    ) {}
  }
  class Bus extends EventEmitter {
    name = ':1.42'
    disconnect = vi.fn()
    async call(message: {
      member: string
      body: [string, { handle_token: Variant }]
    }): Promise<void> {
      if (fake.connectionError) throw new Error('no bus')
      if (message.member !== 'Screenshot') return
      const token = message.body[1].handle_token.value
      this.emit('message', {
        interface: 'org.freedesktop.portal.Request',
        member: 'Response',
        path: `/org/freedesktop/portal/desktop/request/1_42/${token}`,
        body: [fake.response, { uri: new Variant('s', 'file:///shot.png') }]
      })
    }
  }
  return { default: { sessionBus: () => new Bus(), Message, Variant } }
})

describe('requestScreenshot', () => {
  it.each([
    [0, 'file:///shot.png'],
    [1, null]
  ])('handles response %i', async (response, expected) => {
    Object.assign(fake, { response, connectionError: false })

    expect(await requestScreenshot(true)).toBe(expected)
  })

  it('rejects on response 2', async () => {
    Object.assign(fake, { response: 2, connectionError: false })

    await expect(requestScreenshot(true)).rejects.toThrow('response 2')
  })

  it('rejects when the bus is unreachable', async () => {
    fake.connectionError = true

    await expect(requestScreenshot(true)).rejects.toThrow('no bus')
  })
})
