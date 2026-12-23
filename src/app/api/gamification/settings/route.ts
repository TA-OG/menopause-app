import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { rateLimit } from '@/lib/rate-limit'
import { sanitizeError } from '@/lib/sanitize-error'
import { withMonitoring, recordEvent } from '@/lib/monitoring'
import { saveLeaderboardSettings } from '@/lib/gamification-server'

export const dynamic = 'force-dynamic'

/**
 * Join or leave the leaderboard. Opt-in only: nothing is shown about anyone
 * who has not explicitly turned this on here, and what is shown is a chosen
 * nickname and XP — never a name, symptom, or anything else.
 */

const Body = z.object({
  optIn: z.boolean(),
  nickname: z.string().max(40).nullable(),
})

async function putHandler(request: NextRequest) {
  const { success } = await rateLimit(request, { limit: 10, windowMs: 60_000 })
  if (!success) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })

  try {
    const result = await saveLeaderboardSettings(createAdminClient(), user.id, parsed.data)
    if (!result.ok) {
      // A machine code, not prose: the page maps it to her language.
      return NextResponse.json({ error: result.error }, { status: result.error === 'taken' ? 409 : 400 })
    }
    return NextResponse.json({ data: result.settings })
  } catch (err) {
    await recordEvent({
      type: 'error', route: '/api/gamification/settings', method: 'PUT', status: 500,
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack ?? null : null,
      userId: user.id,
    })
    return NextResponse.json({ error: sanitizeError(err) }, { status: 500 })
  }
}

export const PUT = withMonitoring('/api/gamification/settings', putHandler)
