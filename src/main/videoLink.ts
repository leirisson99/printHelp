const HOSTS: readonly string[] = ['youtube.com', 'www.youtube.com', 'youtu.be']

/** The address to open in the system browser, or null when it is not a YouTube HTTPS one. */
export function videoUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !URL.canParse(value)) return null
  const url = new URL(value)
  const safe =
    url.protocol === 'https:' &&
    HOSTS.includes(url.hostname) &&
    !url.port &&
    !url.username &&
    !url.password
  return safe ? url.href : null
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/

/** The player of a YouTube video starting at `start`, or null when the address has no video id. */
export function videoEmbed(value: unknown, start: number): string | null {
  const safe = videoUrl(value)
  if (!safe) return null
  const url = new URL(safe)
  const id =
    url.hostname === 'youtu.be'
      ? url.pathname.slice(1)
      : url.pathname === '/watch'
        ? url.searchParams.get('v')
        : /^\/(?:embed|shorts)\/([^/]+)$/.exec(url.pathname)?.[1]
  if (!id || !VIDEO_ID.test(id)) return null
  // Built from the id only: nothing else of the received address reaches the player
  return `https://www.youtube-nocookie.com/embed/${id}?start=${Math.floor(start)}&autoplay=1&rel=0`
}
