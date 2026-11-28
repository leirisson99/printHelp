/** Fixed one minute window per key, kept in memory (a single instance of the service). */
export function createRateLimiter(
  limit: number,
  now: () => number = Date.now
): (key: string) => boolean {
  const windows = new Map<string, { start: number; count: number }>()

  return (key) => {
    const time = now()
    const window = windows.get(key)
    if (!window || time - window.start >= 60_000) {
      windows.set(key, { start: time, count: 1 })
      return true
    }
    window.count += 1
    return window.count <= limit
  }
}
