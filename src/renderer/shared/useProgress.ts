import { useEffect, useState } from 'react'

export interface Progress {
  stage: string | null
  /** The summary written so far. */
  text: string
}

const NOTHING: Progress = { stage: null, text: '' }

/** What the own API sent so far while `waiting`; empty without that API. */
export function useProgress(waiting: boolean): Progress {
  const [progress, setProgress] = useState(NOTHING)
  useEffect(() => {
    const stopStage = window.api.chat.onStage((stage) =>
      setProgress((current) => ({ ...current, stage }))
    )
    const stopText = window.api.chat.onPartial((text) =>
      setProgress((current) => ({ ...current, text }))
    )
    return () => {
      stopStage()
      stopText()
    }
  }, [])
  // What was left of a previous question must not show up in the next one
  if (!waiting && progress !== NOTHING) setProgress(NOTHING)
  return progress
}
