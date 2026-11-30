import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from 'electron'
import { setupLifecycle } from './lifecycle'

vi.mock('electron', () => ({
  app: {
    requestSingleInstanceLock: vi.fn(),
    quit: vi.fn(),
    on: vi.fn(),
    whenReady: vi.fn(() => Promise.resolve())
  }
}))

describe('setupLifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('quits without starting when another instance holds the lock', async () => {
    vi.mocked(app.requestSingleInstanceLock).mockReturnValue(false)
    const onReady = vi.fn()

    setupLifecycle(onReady, vi.fn())
    await Promise.resolve()

    expect(app.quit).toHaveBeenCalledOnce()
    expect(onReady).not.toHaveBeenCalled()
  })

  it('starts the primary instance and stays alive without windows', async () => {
    vi.mocked(app.requestSingleInstanceLock).mockReturnValue(true)
    const onReady = vi.fn()

    setupLifecycle(onReady, vi.fn())
    await Promise.resolve()

    expect(onReady).toHaveBeenCalledOnce()
    expect(app.on).toHaveBeenCalledWith('window-all-closed', expect.any(Function))
    expect(app.quit).not.toHaveBeenCalled()
  })

  it('delivers the command line of later launches only after being ready', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.mocked(app.requestSingleInstanceLock).mockReturnValue(true)
    const calls: string[] = []

    setupLifecycle(
      () => calls.push('ready'),
      (argv) => calls.push(argv[0])
    )
    const secondInstance = vi
      .mocked(app.on)
      .mock.calls.find(([event]) => (event as string) === 'second-instance')?.[1] as unknown as (
      event: unknown,
      argv: string[]
    ) => void

    secondInstance({}, ['early'])
    await Promise.resolve()
    secondInstance({}, ['late'])

    expect(calls).toEqual(['ready', 'early', 'late'])
  })
})
