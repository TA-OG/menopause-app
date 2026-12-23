/**
 * The "first days" path — pure, no I/O, derived from the same ledger summary
 * everything else in gamification reads, so it cannot drift from it.
 *
 * Design rules (do not "optimise" these away):
 *   - ENDOWED PROGRESS: the first step (her intake) is already done — and that
 *     is TRUE, because the (app) layout redirects to /onboarding until
 *     onboarding_complete. She starts at 1 of 4, not 0 of 4.
 *   - NO SUPPLEMENTS anywhere in this path. Plan ticking here means diet,
 *     lifestyle or mindset only (XP_CATEGORIES), matching the plan-tick route.
 *   - Every step is a thing she does for HERSELF (log, try, read). Nothing here
 *     rewards report content, so nobody is nudged to under-report symptoms.
 *   - It retires itself: once all steps are done, or she has reached level 3,
 *     it disappears. It is scaffolding, not a permanent nag.
 */

import type { GamificationSummary } from './gamification-summary'

export type FirstDaysStepId = 'intake' | 'checkin' | 'try' | 'read'

export interface FirstDaysStep {
  id: FirstDaysStepId
  done: boolean
  /** Where tapping the step goes. null for the pre-ticked intake step. */
  href: string | null
  /** XP the step pays, shown as the reason to do it. null = no XP attached. */
  xp: number | null
}

export interface FirstDays {
  steps: FirstDaysStep[]
  doneCount: number
  total: number
  /** 0–1, for the progress ring. */
  fraction: number
  /** The first step she has not done yet; the one the UI should lead with. */
  next: FirstDaysStep | null
  complete: boolean
}

/** Past this level she has the habit (or not); the scaffold gets out of the way. */
export const FIRST_DAYS_RETIRES_AT_LEVEL = 3

export function firstDays(summary: GamificationSummary): FirstDays {
  const triedSomething =
    summary.points.diet + summary.points.lifestyle + summary.points.mindset > 0

  const steps: FirstDaysStep[] = [
    { id: 'intake', done: true, href: null, xp: null },
    { id: 'checkin', done: summary.stats.checkins >= 1, href: '/symptom-checkin', xp: 15 },
    { id: 'try', done: triedSomething, href: '/progress', xp: 5 },
    { id: 'read', done: summary.stats.articles >= 1, href: '/learn', xp: 20 },
  ]

  const doneCount = steps.filter((s) => s.done).length
  return {
    steps,
    doneCount,
    total: steps.length,
    fraction: doneCount / steps.length,
    next: steps.find((s) => !s.done) ?? null,
    complete: doneCount === steps.length,
  }
}

/** Show the strip only while it is still useful. */
export function showFirstDays(summary: GamificationSummary): boolean {
  return (
    !firstDays(summary).complete &&
    summary.level.level < FIRST_DAYS_RETIRES_AT_LEVEL
  )
}

/**
 * "X XP to level N" — the smallest honest goal. Levels are 40·(n−1)² XP, so
 * level 2 is 40 XP away: about three check-ins. Telling her that is the whole
 * hook; there is nothing to invent.
 */
export function nextLevelNudge(summary: GamificationSummary): {
  xpToNext: number
  nextLevel: number
} {
  const { level, xpIntoLevel, xpForNext } = summary.level
  return { xpToNext: Math.max(0, xpForNext - xpIntoLevel), nextLevel: level + 1 }
}
