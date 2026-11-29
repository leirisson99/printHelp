import { useCallback, useRef } from 'react'

/** Keeps the end of a conversation in view while it grows, unless the user scrolled up. */
export function useFollowEnd(): {
  end: React.RefObject<HTMLDivElement | null>
  onScroll: (event: React.UIEvent<HTMLElement>) => void
  follow: () => void
  stick: () => void
} {
  const end = useRef<HTMLDivElement>(null)
  const following = useRef(true)

  const onScroll = useCallback((event: React.UIEvent<HTMLElement>): void => {
    const box = event.currentTarget
    following.current = box.scrollHeight - box.scrollTop - box.clientHeight < 40
  }, [])
  const follow = useCallback((): void => {
    if (following.current) end.current?.scrollIntoView({ block: 'end' })
  }, [])
  // A new message of the user goes back to following
  const stick = useCallback((): void => {
    following.current = true
  }, [])

  return { end, onScroll, follow, stick }
}
