import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Avatar from './Avatar'
import {
  ACCESSORIES, ACCESSORY_SLOTS, DEFAULT_AVATAR, HAIR_COLORS, HAIR_STYLES, OUTFITS, SKIN_TONES,
  type AvatarConfig,
} from '@/lib/avatar'

const render = (config: AvatarConfig, level = 1, xp = 0, stars = 0, animate = true) =>
  renderToStaticMarkup(
    createElement(Avatar, { config, level, totalXp: xp, starsEarned: stars, label: 'Her avatar', animate })
  )

describe('Avatar', () => {
  it('renders every combination of look without throwing', () => {
    for (const skin of SKIN_TONES) for (const hairStyle of HAIR_STYLES)
      for (const accessory of ACCESSORIES) for (const outfit of OUTFITS.slice(0, 2))
        for (const hairColor of HAIR_COLORS.slice(0, 2)) {
          const html = render({ skin, hairStyle, hairColor, outfit, accessory }, 12, 900, 5)
          expect(html).toContain('<svg')
        }
  })

  it('is announced as an image with her label', () => {
    const html = render(DEFAULT_AVATAR)
    expect(html).toContain('role="img"')
    expect(html).toContain('aria-label="Her avatar"')
  })

  it('gathers one gold star per badge tier and outlines the rest', () => {
    for (const accessory of ACCESSORIES) {
      const html = render({ ...DEFAULT_AVATAR, accessory }, 1, 0, 4)
      expect(html.match(/data-star="earned"/g)).toHaveLength(4)
      expect(html.match(/data-star="empty"/g)).toHaveLength(ACCESSORY_SLOTS - 4)
    }
  })

  it('never shows more stars than slots', () => {
    expect(render(DEFAULT_AVATAR, 1, 0, 999).match(/data-star="earned"/g)).toHaveLength(ACCESSORY_SLOTS)
  })

  it('sparkles more at a higher level than at level 1', () => {
    const count = (html: string) => (html.match(/data-sparkle/g) ?? []).length
    expect(count(render(DEFAULT_AVATAR, 1, 0))).toBe(0)
    expect(count(render(DEFAULT_AVATAR, 7, 0))).toBeGreaterThan(count(render(DEFAULT_AVATAR, 3, 0)))
    expect(count(render(DEFAULT_AVATAR, 20, 5000))).toBeGreaterThan(count(render(DEFAULT_AVATAR, 7, 0)))
  })

  it('can switch twinkling off', () => {
    expect(render(DEFAULT_AVATAR, 20, 5000, 9, false)).not.toContain('am-twinkle')
    expect(render(DEFAULT_AVATAR, 20, 5000, 9, true)).toContain('am-twinkle')
  })

  it('keeps gradient ids unique per instance so two avatars on a page do not clash', () => {
    const both = renderToStaticMarkup(
      createElement('div', null,
        createElement(Avatar, { config: DEFAULT_AVATAR, level: 1, totalXp: 0, starsEarned: 0, label: 'a' }),
        createElement(Avatar, { config: DEFAULT_AVATAR, level: 1, totalXp: 0, starsEarned: 0, label: 'b' }))
    )
    const found = Array.from(both.matchAll(/id="([^"]+-bg)"/g)).map((m) => m[1])
    expect(found).toHaveLength(2)
    expect(new Set(found).size).toBe(2)
  })
})
