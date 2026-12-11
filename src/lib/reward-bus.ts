'use client'

import type { ActivityResult } from '@/lib/gamification-server'

/**
 * Hands a reward from wherever it was earned to the toaster in the app layout.
 *
 * Two routes, because some saves end in a full page navigation (the check-in
 * does one deliberately — see symptom-checkin/page.tsx) which would destroy a
 * toast shown in place. The reward is parked in sessionStorage so the next page
 * shows it; a live event covers the case where there is no navigation.
 *
 * All storage access is wrapped: private windows and blocked storage must never
 * break the save that earned the reward.
 */

export const REWARD_EVENT = 'am:reward'
const KEY = 'am:pending-reward'

export type RewardPayload = Pick<
  ActivityResult,
  'gained' | 'events' | 'level' | 'leveledUp' | 'newBadges' | 'completedChallenges' | 'milestones' | 'restDayUsed'
>

export function hasReward(r: RewardPayload | null | undefined): r is RewardPayload {
  return Boolean(
    r &&
      (r.gained > 0 ||
        r.leveledUp ||
        r.restDayUsed ||
        r.newBadges.length > 0 ||
        r.completedChallenges.length > 0 ||
        r.milestones.length > 0)
  )
}

export function announceReward(reward: RewardPayload | null | undefined): void {
  if (typeof window === 'undefined' || !hasReward(reward)) return
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(reward))
  } catch {
    // Storage unavailable: the live event below still covers this page.
  }
  window.dispatchEvent(new CustomEvent<RewardPayload>(REWARD_EVENT, { detail: reward }))
}

/** Read and clear a reward parked by a previous page. */
export function takePendingReward(): RewardPayload | null {
  try {
    const raw = window.sessionStorage.getItem(KEY)
    if (!raw) return null
    window.sessionStorage.removeItem(KEY)
    const parsed = JSON.parse(raw) as RewardPayload
    return hasReward(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** Remove the parked copy once the live event has handled it. */
export function clearPendingReward(): void {
  try {
    window.sessionStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}
