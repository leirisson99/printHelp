import { mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { desktopCapturer } from 'electron'
import { DesktopCapturerProvider } from './DesktopCapturerProvider'

const display = { id: 7, size: { width: 1280, height: 720 }, scaleFactor: 1.5 }

vi.mock('electron', () => ({
  BrowserWindow: { getAllWindows: () => [] },
  desktopCapturer: { getSources: vi.fn() },
  screen: {
    getCursorScreenPoint: () => ({ x: 0, y: 0 }),
    getDisplayNearestPoint: () => display,
    getDisplayMatching: () => display,
    screenToDipRect: (_: unknown, rect: object) => rect
  }
}))

// Header of a 1920x1080 PNG
const PNG = Buffer.from('89504e470d0a1a0a0000000d494844520000078000000438', 'hex')
const thumbnail = { isEmpty: () => false, toPNG: () => PNG }

const editor = {
  id: 42,
  title: 'Editor',
  owner: { name: 'editor.exe', processId: 2 },
  bounds: { x: 0, y: 0, width: 800, height: 600 }
}

function sources(...items: object[]): void {
  vi.mocked(desktopCapturer.getSources).mockResolvedValue(items as never)
}

describe('DesktopCapturerProvider', () => {
  let dir: string

  beforeEach(async () => {
    vi.clearAllMocks()
    dir = await mkdtemp(join(tmpdir(), 'printhelp-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  const provider = (active: typeof editor | null = editor): DesktopCapturerProvider =>
    new DesktopCapturerProvider(dir, 'win32', {
      activeWindow: async () => active ?? undefined,
      openWindows: async () => []
    })

  it('captures the screen under the cursor at physical resolution', async () => {
    sources({ display_id: '1', thumbnail: { isEmpty: () => true } }, { display_id: '7', thumbnail })

    const result = await provider().captureScreen()

    expect(desktopCapturer.getSources).toHaveBeenCalledWith({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 }
    })
    expect(result?.metadata).toMatchObject({
      mode: 'screen',
      platform: 'win32',
      sessionType: 'windows',
      provider: 'desktop-capturer',
      width: 1920,
      height: 1080,
      scaleFactor: 1.5,
      displayId: '7',
      windowTitle: null,
      processName: null
    })
  })

  it('captures the active window with its title and process', async () => {
    sources({ id: 'window:9:0', thumbnail }, { id: 'window:42:0', thumbnail })

    const result = await provider().captureWindow()

    expect(result?.metadata).toMatchObject({
      mode: 'window',
      windowTitle: 'Editor',
      processName: 'editor.exe'
    })
  })

  it('fails with a user message when there is no active window', async () => {
    await expect(provider(null).captureWindow()).rejects.toThrow(
      'Nenhuma janela ativa foi encontrada'
    )
  })
})
