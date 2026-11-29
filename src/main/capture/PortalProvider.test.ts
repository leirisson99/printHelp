import { access, mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { pathToFileURL } from 'url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PortalProvider } from './PortalProvider'
import { requestScreenshot } from './portalRequest'

vi.mock('./portalRequest', () => ({
  requestScreenshot: vi.fn(),
  isScreenshotPortalAvailable: vi.fn()
}))

// Header of a 300x200 PNG
const PNG = Buffer.from('89504e470d0a1a0a0000000d494844520000012c000000c8', 'hex')

describe('PortalProvider', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'printhelp-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('moves the portal file to the temporary folder and fills the metadata', async () => {
    const source = join(dir, 'portal shot.png')
    await writeFile(source, PNG)
    vi.mocked(requestScreenshot).mockResolvedValue(pathToFileURL(source).href)

    const result = await new PortalProvider(join(dir, 'tmp')).captureArea()

    expect(requestScreenshot).toHaveBeenCalledWith(true)
    expect(result?.path).toBe(join(dir, 'tmp', `${result?.id}.png`))
    expect(result?.metadata).toMatchObject({
      mode: 'area',
      platform: 'linux',
      sessionType: 'wayland',
      provider: 'portal',
      width: 300,
      height: 200,
      scaleFactor: null,
      displayId: null,
      windowTitle: null,
      processName: null
    })
    await expect(access(source)).rejects.toThrow()
  })

  it.each([
    ['captureArea', 'area', true],
    ['captureWindow', 'window', true],
    ['captureScreen', 'screen', false]
  ] as const)('%s records mode %s with interactive=%s', async (method, mode, interactive) => {
    const source = join(dir, 'shot.png')
    await writeFile(source, PNG)
    vi.mocked(requestScreenshot).mockResolvedValue(pathToFileURL(source).href)

    const result = await new PortalProvider(join(dir, 'tmp'))[method]()

    expect(requestScreenshot).toHaveBeenLastCalledWith(interactive)
    expect(result?.metadata).toMatchObject({ mode, windowTitle: null, processName: null })
  })

  it('returns null when the user cancels', async () => {
    vi.mocked(requestScreenshot).mockResolvedValue(null)

    expect(await new PortalProvider(dir).captureArea()).toBeNull()
  })

  it('propagates portal failures', async () => {
    vi.mocked(requestScreenshot).mockRejectedValue(new Error('response 2'))

    await expect(new PortalProvider(dir).captureArea()).rejects.toThrow('response 2')
  })

  it('opens the GNOME UI when the direct screen capture is refused', async () => {
    const source = join(dir, 'shot.png')
    await writeFile(source, PNG)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.mocked(requestScreenshot)
      .mockReset()
      .mockRejectedValueOnce(new Error('response 2'))
      .mockResolvedValueOnce(pathToFileURL(source).href)

    const result = await new PortalProvider(join(dir, 'tmp')).captureScreen()

    expect(vi.mocked(requestScreenshot).mock.calls).toEqual([[false], [true]])
    expect(result?.metadata.mode).toBe('screen')
  })

  it('treats cancelling in that UI as a cancel, not an error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.mocked(requestScreenshot)
      .mockReset()
      .mockRejectedValueOnce(new Error('response 2'))
      .mockResolvedValueOnce(null)

    expect(await new PortalProvider(dir).captureScreen()).toBeNull()
  })
})
