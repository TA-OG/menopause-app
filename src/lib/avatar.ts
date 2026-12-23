/**
 * Avatar options and the rules that make her avatar grow.
 *
 * The look (skin, hair, outfit, accessory) is chosen by her from a CLOSED set,
 * so what is stored and later rendered is never free text. How much it sparkles
 * is not chosen at all — it is earned:
 *
 *   - shimmer (glow, sheen) rises with LEVEL;
 *   - sparkles rise with level and total XP;
 *   - the accessory (tiara or belt) gathers a STAR for every badge tier earned.
 *
 * Pure: no I/O. The SVG lives in components/gamification/Avatar.tsx.
 */

import { z } from 'zod'

export const SKIN_TONES = ['tone1', 'tone2', 'tone3', 'tone4', 'tone5', 'tone6', 'tone7', 'tone8'] as const
export const HAIR_STYLES = ['short', 'bob', 'long', 'curly', 'bun', 'wrap'] as const
export const HAIR_COLORS = ['black', 'brown', 'auburn', 'blonde', 'grey', 'silver', 'plum'] as const
/** Named for the Aunty Mel logo: its pink-to-yellow "aunty" and orchid "Mel". */
export const OUTFITS = ['pink', 'coral', 'peach', 'sun', 'orchid', 'plum'] as const
export const ACCESSORIES = ['tiara', 'belt'] as const

export type SkinTone = (typeof SKIN_TONES)[number]
export type HairStyle = (typeof HAIR_STYLES)[number]
export type HairColor = (typeof HAIR_COLORS)[number]
export type Outfit = (typeof OUTFITS)[number]
export type Accessory = (typeof ACCESSORIES)[number]

export interface AvatarConfig {
  skin: SkinTone
  hairStyle: HairStyle
  hairColor: HairColor
  outfit: Outfit
  accessory: Accessory
}

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: 'tone3',
  hairStyle: 'bob',
  hairColor: 'brown',
  outfit: 'pink',
  accessory: 'tiara',
}

export const SKIN_HEX: Record<SkinTone, string> = {
  tone1: '#FBE3D0', tone2: '#F3CDA9', tone3: '#E5B58A', tone4: '#CF9A6E',
  tone5: '#B07A52', tone6: '#8D5A3A', tone7: '#6B4129', tone8: '#4A2B1B',
}

export const HAIR_HEX: Record<HairColor, string> = {
  black: '#1F1A1A', brown: '#4A2F22', auburn: '#8A3B22', blonde: '#D9B66B',
  grey: '#A3A3A8', silver: '#D9DCE3', plum: '#6B2B5E',
}

/**
 * Sampled from the logo (public/logo.png): hot pink, peach and sunshine from
 * "aunty", orchid from "Mel", plus the brand's deep plum and coral (tailwind
 * `blush-500`) for contrast against light skin and light backgrounds.
 */
export const OUTFIT_HEX: Record<Outfit, string> = {
  pink: '#FF66C4', coral: '#EC5473', peach: '#FFA86B',
  sun: '#FFD25A', orchid: '#C86BE8', plum: '#6B204F',
}

/**
 * Validates anything stored or submitted. Each field falls back to its default
 * on its own, so one retired or corrupt value never costs her the rest of her
 * avatar and never reaches the renderer.
 */
export const avatarSchema = z.object({
  skin: z.enum(SKIN_TONES).catch(DEFAULT_AVATAR.skin),
  hairStyle: z.enum(HAIR_STYLES).catch(DEFAULT_AVATAR.hairStyle),
  hairColor: z.enum(HAIR_COLORS).catch(DEFAULT_AVATAR.hairColor),
  outfit: z.enum(OUTFITS).catch(DEFAULT_AVATAR.outfit),
  accessory: z.enum(ACCESSORIES).catch(DEFAULT_AVATAR.accessory),
})

/** For the API: reject unknown values instead of quietly defaulting them. */
export const avatarStrictSchema = z.object({
  skin: z.enum(SKIN_TONES),
  hairStyle: z.enum(HAIR_STYLES),
  hairColor: z.enum(HAIR_COLORS),
  outfit: z.enum(OUTFITS),
  accessory: z.enum(ACCESSORIES),
})

export function parseAvatar(raw: unknown): AvatarConfig {
  const parsed = avatarSchema.safeParse(raw && typeof raw === 'object' ? raw : {})
  return parsed.success ? parsed.data : DEFAULT_AVATAR
}

// ─── How it grows ───────────────────────────────────────────────────────────

/** Star slots on the accessory. */
export const ACCESSORY_SLOTS = 9
export const MAX_SPARKLES = 14

/** 0 = none, 4 = full radiance. Bands chosen so early levels feel quick. */
export type ShimmerTier = 0 | 1 | 2 | 3 | 4

export function shimmerTier(level: number): ShimmerTier {
  if (level >= 15) return 4
  if (level >= 10) return 3
  if (level >= 6) return 2
  if (level >= 3) return 1
  return 0
}

export function sparkleCount(level: number, totalXp: number): number {
  const fromLevel = [0, 3, 6, 9, 12][shimmerTier(level)]
  const fromXp = Math.min(2, Math.floor(Math.max(0, totalXp) / 400))
  return Math.min(MAX_SPARKLES, fromLevel + fromXp)
}

/** Stars shown on the accessory: one per badge tier earned, capped at the slots. */
export function starsShown(starsEarned: number): number {
  return Math.max(0, Math.min(ACCESSORY_SLOTS, Math.floor(starsEarned)))
}

export interface AvatarEffects {
  tier: ShimmerTier
  sparkles: number
  stars: number
}

export function avatarEffects(level: number, totalXp: number, starsEarned: number): AvatarEffects {
  return {
    tier: shimmerTier(level),
    sparkles: sparkleCount(level, totalXp),
    stars: starsShown(starsEarned),
  }
}
