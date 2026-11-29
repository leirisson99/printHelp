import { app } from 'electron'
import { rmSync } from 'fs'
import { access, mkdir, readdir, readFile, rename, rm, writeFile } from 'fs/promises'
import { join } from 'path'
import type { StoredAnalysis } from './analysis/types'
import type { CaptureMetadata, CaptureResult } from './capture/types'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const capturesDir = (): string => join(app.getPath('userData'), 'captures')
const ANALYSIS_SUFFIX = '.analysis.json'
const analysisPath = (id: string): string => join(capturesDir(), `${id}${ANALYSIS_SUFFIX}`)

/** Holds captures awaiting confirmation. Same volume as captures/, so rename works. */
export const temporaryDir = (): string => join(app.getPath('userData'), 'tmp')

export function clearTemporaryCaptures(): void {
  rmSync(temporaryDir(), { recursive: true, force: true })
}

export async function discardCapture(capture: CaptureResult): Promise<void> {
  await rm(capture.path, { force: true })
}

/** Moves a temporary capture to captures/ and writes its metadata JSON. */
export async function saveCapture(capture: CaptureResult): Promise<CaptureResult> {
  const dir = capturesDir()
  await mkdir(dir, { recursive: true })

  const path = join(dir, `${capture.id}.png`)
  await rename(capture.path, path)
  try {
    await writeFile(join(dir, `${capture.id}.json`), JSON.stringify(capture.metadata, null, 2))
  } catch (error) {
    await rm(path, { force: true })
    throw error
  }

  return { ...capture, path }
}

/**
 * Saves an image that was sent for help, leaving the temporary capture in place for the editor.
 * Confirming later replaces it; closing the window keeps it.
 */
export async function keepCapture(capture: CaptureResult, png: Buffer): Promise<void> {
  const dir = capturesDir()
  await mkdir(dir, { recursive: true })

  const path = join(dir, `${capture.id}.png`)
  try {
    // Written aside and renamed, so a failure never leaves half an image
    await writeFile(`${path}.tmp`, png)
    await rename(`${path}.tmp`, path)
    await writeFile(join(dir, `${capture.id}.json`), JSON.stringify(capture.metadata, null, 2))
  } catch (error) {
    await rm(`${path}.tmp`, { force: true })
    throw error
  }
}

export async function getCapture(id: string): Promise<CaptureResult | null> {
  // Also prevents path traversal
  if (!UUID.test(id)) return null

  const path = join(capturesDir(), `${id}.png`)
  try {
    await access(path)
    const json = await readFile(join(capturesDir(), `${id}.json`), 'utf8')
    return { id, path, metadata: JSON.parse(json) as CaptureMetadata }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error(`[storage] Could not read capture ${id}`, error)
    }
    return null
  }
}

export async function saveAnalysis(id: string, analysis: StoredAnalysis): Promise<void> {
  if (!UUID.test(id)) throw new Error('Invalid capture id')
  await writeFile(analysisPath(id), JSON.stringify(analysis, null, 2))
}

/** The analysis of a saved capture, or null when there is none. */
export async function getAnalysis(id: string): Promise<StoredAnalysis | null> {
  if (!UUID.test(id)) return null
  try {
    return JSON.parse(await readFile(analysisPath(id), 'utf8')) as StoredAnalysis
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      // The parser's message could quote what was read from the screen
      console.error(`[storage] Could not read the analysis of ${id}`)
    }
    return null
  }
}

/** Saved captures, oldest first. */
export async function listCaptures(): Promise<CaptureResult[]> {
  let files: string[]
  try {
    files = await readdir(capturesDir())
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }

  const ids = files
    .filter((file) => file.endsWith('.json') && !file.endsWith(ANALYSIS_SUFFIX))
    .map((file) => file.slice(0, -5))
  const captures = await Promise.all(ids.map(getCapture))

  return captures
    .filter((capture) => capture !== null)
    .sort((a, b) => a.metadata.capturedAt.localeCompare(b.metadata.capturedAt))
}
