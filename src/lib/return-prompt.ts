import type { GamificationSummary } from './gamification-summary'

/**
 * The in-app "welcome back" line shown above the check-in card.
 *
 * The rules of this prompt are the product's, not decoration:
 *   - It never says "missed", "lost", "broke", "behind" or "catch up". A gap is
 *     not a failure and in a menopause app a bad week is often the reason she
 *     was away. Welcome, then make the next step small.
 *   - It never invents urgency. No countdown, no "streak ends tonight".
 *   - It is an in-app card only. It does not send anything to her phone; the
 *     existing opt-in push (cron/notifications) is untouched.
 *   - It states a true, small fact — "about a minute" is the check-in's real
 *     length — and what the step moves toward.
 *
 * Variants:
 *   day2  — her streak is exactly one day, from yesterday, and she hasn't done
 *           anything today: the single most important return of the whole
 *           product (day 1 → day 2).
 *   back  — she has history but nothing yesterday or today: any gap, no matter
 *           how long, gets the same unconditional welcome.
 * Neither shows once she has done something today.
 */
export type ReturnPromptKind = 'day2' | 'back'

export function returnPrompt(summary: GamificationSummary): ReturnPromptKind | null {
  const { streak } = summary
  if (streak.activeToday) return null

  // Alive from yesterday, and only one day long: this is her day 2.
  if (streak.current === 1 && streak.longest === 1) return 'day2'

  // Nothing alive, but she has been here before.
  if (streak.current === 0 && streak.longest >= 1) return 'back'

  return null
}
