import { describe, it, expect } from 'vitest'
import {
  ACCESSORY_SLOTS, ACCESSORIES, DEFAULT_AVATAR, HAIR_COLORS, HAIR_STYLES, MAX_SPARKLES, OUTFITS,
  SKIN_TONES, avatarEffects, avatarStrictSchema, parseAvatar, shimmerTier, sparkleCount, starsShown,
} from './avatar'

describe('shimmer and sparkle grow with level, never shrink', () => {
  it('shimmer tier is monotonic across levels 1..40', () => {
    let previous = 0
    for (let level = 1; level <= 40; level++) {
      const tier = shimmerTier(level)
      expect(tier).toBeGreaterThanOrEqual(previous)
      previous = tier
    }
    expect(shimmerTier(1)).toBe(0)
    expect(shimmerTier(15)).toBe(4)
  })

  it('sparkles are monotonic in level and in XP, and capped', () => {
    let previous = 0
    for (let level = 1; level <= 40; level++) {
      const n = sparkleCount(level, 0)
      expect(n).toBeGreaterThanOrEqual(previous)
      previous = n
    }
    expect(sparkleCount(5, 800)).toBeGreaterThan(sparkleCount(5, 0))
    expect(sparkleCount(99, 10_000_000)).toBe(MAX_SPARKLES)
    expect(sparkleCount(1, 0)).toBe(0)
  })

  it('stars follow badge tiers earned, bounded by the slots', () => {
    expect(starsShown(-3)).toBe(0)
    expect(starsShown(4)).toBe(4)
    expect(starsShown(4.9)).toBe(4)
    expect(starsShown(500)).toBe(ACCESSORY_SLOTS)
    expect(avatarEffects(7, 100, 3)).toEqual({ tier: 2, sparkles: 6, stars: 3 })
  })
})

describe('stored avatars', () => {
  it('falls back per field, keeping what is still valid', () => {
    expect(parseAvatar({ skin: 'tone7', hairStyle: 'retired-style', hairColor: 'silver' })).toEqual({
      ...DEFAULT_AVATAR, skin: 'tone7', hairColor: 'silver',
    })
  })

  it('survives null, strings, arrays and junk', () => {
    for (const junk of [null, undefined, 'x', 42, [], {}]) expect(parseAvatar(junk)).toEqual(DEFAULT_AVATAR)
  })

  it('the API schema rejects unknown values instead of defaulting them', () => {
    expect(avatarStrictSchema.safeParse(DEFAULT_AVATAR).success).toBe(true)
    expect(avatarStrictSchema.safeParse({ ...DEFAULT_AVATAR, skin: '#ff0000' }).success).toBe(false)
    expect(avatarStrictSchema.safeParse({ ...DEFAULT_AVATAR, accessory: '<script>' }).success).toBe(false)
    expect(avatarStrictSchema.safeParse({ skin: 'tone1' }).success).toBe(false)
  })

  it('every option list is non-empty and the default is a member of each', () => {
    expect(SKIN_TONES).toContain(DEFAULT_AVATAR.skin)
    expect(HAIR_STYLES).toContain(DEFAULT_AVATAR.hairStyle)
    expect(HAIR_COLORS).toContain(DEFAULT_AVATAR.hairColor)
    expect(OUTFITS).toContain(DEFAULT_AVATAR.outfit)
    expect(ACCESSORIES).toContain(DEFAULT_AVATAR.accessory)
  })
})
