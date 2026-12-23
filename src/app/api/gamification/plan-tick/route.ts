import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getUserAccess } from '@/lib/access'
import { rateLimit } from '@/lib/rate-limit'
import { sanitizeError } from '@/lib/sanitize-error'
import { withMonitoring, recordEvent } from '@/lib/monitoring'
import { isPlausibleLocalDate, XP_CATEGORIES } from '@/lib/gamification'
import { recordActivity } from '@/lib/gamification-server'
import { loadTickablePlan } from '@/lib/plan-checklist'

export const dynamic = 'force-dynamic'

/**
 * "I did this plan card today" — the daily plan / diet tracker.
 *
 * Supplements are refused here, not merely hidden in the UI: the category enum
 * does not contain them, and the card id must belong to the caller's own
 * visible plan. Un-ticking removes the log but never claws back XP, and the
 * award is keyed on (card, day), so tick → untick → tick cannot pay twice.
 */

const Body = z.object({
  recId: z.string().min(1).max(200),
  category: z.enum(XP_CATEGORIES),
  localDate: z.string(),
  done: z.boolean(),
})

async function postHandler(request: NextRequest) {
  const { success } = await rateLimit(request, { limit: 60, windowMs: 60_000 })
  if (!success) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success || !isPlausibleLocalDate(parsed.data.localDate)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
  const { recId, category, localDate, done } = parsed.data

  try {
    const admin = createAdminClient()
    const { tier } = await getUserAccess(supabase, user.id)
    const plan = await loadTickablePlan(supabase, admin, user.id, tier)

    // The card must be in HER plan, in the category she says, and visible to
    // her. Anything else is a forged or stale request.
    if (!plan || !plan[category].some((rec) => rec.id === recId)) {
      return NextResponse.json({ error: 'Not in your plan' }, { status: 404 })
    }

    if (!done) {
      const { error } = await admin
        .from('plan_item_logs')
        .delete()
        .eq('user_id', user.id)
        .eq('rec_id', recId)
        .eq('log_date', localDate)
      if (error) throw error
      return NextResponse.json({ data: { done: false, reward: null } })
    }

    const { error } = await admin
      .from('plan_item_logs')
      .upsert(
        { user_id: user.id, rec_id: recId, category, log_date: localDate },
        { onConflict: 'user_id,rec_id,log_date', ignoreDuplicates: true }
      )
    if (error) throw error

    // The tick is saved either way; a failure to award must not lose it.
    let reward = null
    try {
      reward = await recordActivity(
        admin, user.id, { kind: 'plan_tick', category, recId }, localDate
      )
    } catch (err) {
      await recordEvent({
        type: 'error', level: 'warning', route: '/api/gamification/plan-tick', method: 'POST',
        message: `gamification: ${err instanceof Error ? err.message : String(err)}`,
        userId: user.id,
      })
    }
    return NextResponse.json({ data: { done: true, reward } })
  } catch (err) {
    await recordEvent({
      type: 'error', route: '/api/gamification/plan-tick', method: 'POST', status: 500,
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack ?? null : null,
      userId: user.id,
    })
    return NextResponse.json({ error: sanitizeError(err) }, { status: 500 })
  }
}

export const POST = withMonitoring('/api/gamification/plan-tick', postHandler)
