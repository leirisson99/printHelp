import { mkdtemp, readdir, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CaptureResult } from './capture/types'
import {
  discardCapture,
  getAnalysis,
  getCapture,
  keepCapture,
  listCaptures,
  saveAnalysis,
  saveCapture
} from './storage'

const userData = vi.hoisted(() => ({ path: '' }))
vi.mock('electron', () => ({ app: { getPath: () => userData.path } }))

async function temporaryCapture(id: string, capturedAt: string): Promise<CaptureResult> {
  const path = join(userData.path, `${id}.tmp.png`)
  await writeFile(path, 'png')
  return {
    id,
    path,
    metadata: {
      capturedAt,
      mode: 'area',
      platform: 'linux',
      sessionType: 'wayland',
      provider: 'portal',
      width: 10,
      height: 20,
      scaleFactor: null,
      displayId: null,
      windowTitle: null,
      processName: null
    }
  }
}

const FIRST = '11111111-1111-4111-8111-111111111111'
const SECOND = '22222222-2222-4222-8222-222222222222'

describe('storage', () => {
  beforeEach(async () => {
    userData.path = await mkdtemp(join(tmpdir(), 'printhelp-'))
  })

  afterEach(async () => {
    await rm(userData.path, { recursive: true, force: true })
  })

  it('moves the PNG to captures/ and writes the metadata JSON', async () => {
    const capture = await temporaryCapture(FIRST, '2026-01-01T00:00:00.000Z')
    const saved = await saveCapture(capture)

    expect(saved.path).toBe(join(userData.path, 'captures', `${FIRST}.png`))
    expect((await readdir(join(userData.path, 'captures'))).sort()).toEqual([
      `${FIRST}.json`,
      `${FIRST}.png`
    ])
    const json = await readFile(join(userData.path, 'captures', `${FIRST}.json`), 'utf8')
    expect(JSON.parse(json)).toEqual(capture.metadata)
    await expect(readFile(capture.path)).rejects.toThrow()
    expect(await getCapture(FIRST)).toEqual(saved)
  })

  it('lists captures oldest first', async () => {
    await saveCapture(await temporaryCapture(FIRST, '2026-02-01T00:00:00.000Z'))
    await saveCapture(await temporaryCapture(SECOND, '2026-01-01T00:00:00.000Z'))

    expect((await listCaptures()).map((c) => c.id)).toEqual([SECOND, FIRST])
  })

  it('returns empty results for unknown or invalid ids', async () => {
    expect(await listCaptures()).toEqual([])
    expect(await getCapture(FIRST)).toBeNull()
    expect(await getCapture('../../etc/passwd')).toBeNull()
  })

  it('keeps the analysis beside the capture without changing the captures', async () => {
    const saved = await saveCapture(await temporaryCapture(FIRST, '2026-01-01T00:00:00.000Z'))
    const stored = {
      analysis: { tela: 't', erro: null, contexto: 'c' },
      model: 'm',
      analyzedAt: '2026-01-01T00:00:01.000Z'
    }
    expect(await getAnalysis(FIRST)).toBeNull()

    await saveAnalysis(FIRST, stored)

    expect(await getAnalysis(FIRST)).toEqual(stored)
    expect(await listCaptures()).toEqual([saved])
    expect(await getCapture(FIRST)).toEqual(saved)
    expect(await readdir(join(userData.path, 'captures'))).toContain(`${FIRST}.analysis.json`)
  })

  it('has no analysis for corrupted files or invalid ids', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await saveCapture(await temporaryCapture(FIRST, '2026-01-01T00:00:00.000Z'))
    await writeFile(join(userData.path, 'captures', `${FIRST}.analysis.json`), '{')

    expect(await getAnalysis(FIRST)).toBeNull()
    expect(await getAnalysis('../../x')).toBeNull()
    await expect(saveAnalysis('../../x', {} as never)).rejects.toThrow()
  })

  it('discards a temporary capture without creating captures/', async () => {
    await discardCapture(await temporaryCapture(FIRST, '2026-01-01T00:00:00.000Z'))

    expect(await readdir(userData.path)).toEqual([])
  })

  it('keeps the sent image, which discarding and confirming do not lose', async () => {
    const capture = await temporaryCapture(FIRST, '2026-01-01T00:00:00.000Z')

    await keepCapture(capture, Buffer.from('enviada'))
    await discardCapture(capture)

    const kept = await getCapture(FIRST)
    expect(await readFile(kept!.path, 'utf8')).toBe('enviada')
    expect(await listCaptures()).toHaveLength(1)

    const again = await temporaryCapture(FIRST, '2026-01-01T00:00:00.000Z')
    await saveCapture(again)
    expect(await readFile(kept!.path, 'utf8')).toBe('png')
    expect(await listCaptures()).toHaveLength(1)
  })
})
