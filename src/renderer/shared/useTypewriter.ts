import { useEffect, useState } from 'react'

/** Time between two characters of an answer. */
export const CHAR_MS = 30
/** Time between two parts of an answer after its text: a step, a video, a FAQ. */
export const BLOCK_MS = 450

const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * How many of `total` units are on screen, adding one at a time. The first `characters` units
 * are fast and the rest slower. Someone who asked for less motion sees everything at once.
 */
export function useTypewriter(total: number, characters: number, from = 0): number {
  const [count, setCount] = useState(() => (reducedMotion() ? total : from))
  // The text may shrink or start over, as the partial answer of a new question does
  if (count > total) setCount(total)

  useEffect(() => {
    if (count >= total) return
    const delay = count < characters ? CHAR_MS : BLOCK_MS
    const timer = setTimeout(() => setCount(reducedMotion() ? total : count + 1), delay)
    return () => clearTimeout(timer)
  }, [count, total, characters])

  return Math.min(count, total)
}
