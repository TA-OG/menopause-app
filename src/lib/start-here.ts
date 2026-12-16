import { selectFocus, type PlanCategories } from './wellness-engine'
import type { deriveUserSignals } from './user-signals'
import type { WellnessRecommendation } from '@/types/database'

type UserSignals = ReturnType<typeof deriveUserSignals>

/**
 * The dashboard's "Start here" list: the first few things she should DO.
 *
 * Supplements are excluded on purpose, and this is a safety rule, not a
 * layout preference:
 *   - They are premium-only, so a free user could be sent to a tab she cannot
 *     open.
 *   - Every one needs a GP check; "Start here" is the one place on the home
 *     page where a card is presented as the first step, which is the wrong
 *     framing for a capsule.
 *   - Supplements earn no XP by design (see gamification.ts), so putting one at
 *     the top of the path would also put the least rewarded action first.
 * They remain fully reachable through "All N" and the plan's Supplements tab,
 * with their disclaimers untouched.
 */
export function selectStartHere(
  plan: PlanCategories,
  signals: UserSignals,
  limit: number
): WellnessRecommendation[] {
  return selectFocus({ ...plan, supplement_suggestions: [] }, signals, limit)
}
