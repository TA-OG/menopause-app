import type { SupabaseClient } from '@supabase/supabase-js'
import { applyTierGating } from '@/lib/wellness-engine'
import { getGeoAccess } from '@/lib/geo'
import type { XpCategory } from '@/lib/gamification'
import type { WellnessPlan, WellnessRecommendation } from '@/types/database'

export type TickablePlan = Record<XpCategory, WellnessRecommendation[]>

/**
 * The plan cards a woman may tick off today: exactly the ones she can SEE.
 *
 * Same gates as the plan page and dashboard, deliberately:
 *   - jurisdiction: in 'info_only' regions no personalised card may surface, so
 *     none may be tickable either;
 *   - tier: a free plan shows only its top three non-supplement cards, so a
 *     hidden premium card cannot be ticked for XP by posting its id;
 *   - supplements are never included. They earn nothing (see gamification.ts).
 *
 * Both the tracker UI and the plan-tick API call this, so what is offered and
 * what is accepted can never disagree.
 *
 * Returns null when there is nothing to tick (no active plan, or a region that
 * does not allow personalisation).
 */
export async function loadTickablePlan(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  userId: string,
  tier: 'free' | 'premium'
): Promise<TickablePlan | null> {
  const geo = await getGeoAccess(admin, userId)
  if (!geo.personalisedAllowed) return null

  const { data: plan } = await supabase
    .from('wellness_plans')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle()
  if (!plan) return null

  const gated = applyTierGating(plan as unknown as WellnessPlan, tier)
  return {
    diet: gated.diet_adjustments ?? [],
    lifestyle: gated.lifestyle_adjustments ?? [],
    mindset: gated.mindset_recommendations ?? [],
  }
}
