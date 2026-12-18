import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getUserAccess } from '@/lib/access'
import { rateLimit } from '@/lib/rate-limit'
import { sanitizeError } from '@/lib/sanitize-error'
import { withMonitoring, recordEvent } from '@/lib/monitoring'
import { isPlausibleLocalDate } from '@/lib/gamification'
import { recordActivity, type Activity } from '@/lib/gamification-server'

export const dynamic = 'force-dynamic'

/**
 * Client-reported activities that have no server route of their own: opening
 * the app for the day, and finishing a Learn article. (Check-ins, journal
 * entries and referrals award from inside their own routes, where the server
 * itself saw the action happen.)
 *
 * An article only pays if it is a real, published article this woman is
 * entitled to read — a premium article cannot be "completed" from a free
 * account by posting its slug.
 */

const Body = z.discriminatedUnion('type', [
  z.object({ type: z.literal('daily_open'), localDate: z.string() }),
  z.object({
    type: z.literal('article_complete'),
    localDate: z.string(),
    slug: z.string().min(1).max(200),
  }),
])

async function postHandler(request: NextRequest) {
  const { success } = await rateLimit(request, { limit: 30, windowMs: 60_000 })
  if (!success) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success || !isPlausibleLocalDate(parsed.data.localDate)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
  const body = parsed.data

  try {
    let activity: Activity
    if (body.type === 'daily_open') {
      activity = { kind: 'daily_open' }
    } else {
      const { isPremium } = await getUserAccess(supabase, user.id)
      // RLS already limits this to published rows; tier is checked below.
      const { data: article } = await supabase
        .from('content_modules')
        .select('slug, tier')
        .eq('slug', body.slug)
        .not('published_at', 'is', null)
        .lte('published_at', new Date().toISOString())
        .limit(1)
        .maybeSingle()
      if (!article) return NextResponse.json({ error: 'Article not found' }, { status: 404 })
      if (article.tier === 'premium' && !isPremium) {
        return NextResponse.json({ error: 'Article not available' }, { status: 403 })
      }
      activity = { kind: 'article_complete', slug: article.slug }
    }

    const reward = await recordActivity(createAdminClient(), user.id, activity, body.localDate)
    return NextResponse.json({ data: { reward } })
  } catch (err) {
    await recordEvent({
      type: 'error', route: '/api/gamification/activity', method: 'POST', status: 500,
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack ?? null : null,
      userId: user.id,
    })
    return NextResponse.json({ error: sanitizeError(err) }, { status: 500 })
  }
}

export const POST = withMonitoring('/api/gamification/activity', postHandler)
