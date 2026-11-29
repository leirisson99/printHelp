import { describe, expect, it } from 'vitest'
import { videoEmbed, videoUrl } from './videoLink'

describe('videoUrl', () => {
  it.each([
    'https://youtube.com/watch?v=a&t=252s',
    'https://www.youtube.com/watch?v=a',
    'https://youtu.be/a?t=10'
  ])('accepts %s', (url) => {
    expect(videoUrl(url)).toBe(url)
  })

  it.each([
    'http://www.youtube.com/watch?v=a',
    'https://exemplo.com/watch?v=a',
    'https://youtube.com.exemplo.com/a',
    'https://youtube.com@exemplo.com/a',
    'https://usuario@youtube.com/a',
    'https://youtube.com:8443/a',
    'file:///etc/passwd',
    'javascript:alert(1)',
    'youtu.be/a',
    '',
    null,
    42
  ])('refuses %s', (url) => {
    expect(videoUrl(url)).toBeNull()
  })
})

describe('videoEmbed', () => {
  const player = 'https://www.youtube-nocookie.com/embed/azrjDYw48C4?start=252&autoplay=1&rel=0'

  it.each([
    'https://www.youtube.com/watch?v=azrjDYw48C4&t=9s',
    'https://youtu.be/azrjDYw48C4?t=9',
    'https://youtube.com/shorts/azrjDYw48C4',
    'https://www.youtube.com/embed/azrjDYw48C4?autoplay=0'
  ])('builds the player for %s', (url) => {
    expect(videoEmbed(url, 252.7)).toBe(player)
  })

  it.each([
    'https://www.youtube.com/watch?v=curto',
    'https://www.youtube.com/watch',
    'https://www.youtube.com/channel/azrjDYw48C4',
    'https://youtu.be/azrjDYw48C4/outro',
    'https://exemplo.com/watch?v=azrjDYw48C4'
  ])('gives no player for %s', (url) => {
    expect(videoEmbed(url, 0)).toBeNull()
  })
})
