import type { Analysis } from '../../shared/preview'

/** Saved as `<capture id>.analysis.json`, next to the capture. Consumed by the next stages. */
export interface StoredAnalysis {
  analysis: Analysis
  model: string
  analyzedAt: string // ISO 8601
}
