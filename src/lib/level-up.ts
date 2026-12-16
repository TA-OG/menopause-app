import { titleForLevel, type LevelTitle } from './gamification'

/**
 * What the level-up moment should say. Pure, so the rule for "is this a big
 * one?" is tested rather than buried in a component.
 *
 * Every level gets the moment (levels are quadratic — 40·(n−1)² XP — so they
 * get rarer on their own and never need throttling). The ones that change her
 * TITLE (sprout → bloom at 3, → radiant at 6, → luminary at 10) are the ones
 * that get the bigger flourish and the title announced.
 */
export interface LevelUpMoment {
  level: number
  title: LevelTitle
  /** She has just earned a new title, not only a new number. */
  titleChanged: boolean
}

export function levelUpMoment(newLevel: number): LevelUpMoment {
  const level = Math.max(2, Math.floor(newLevel))
  const title = titleForLevel(level)
  return { level, title, titleChanged: title !== titleForLevel(level - 1) }
}
