import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { rateLimit } from '@/lib/rate-limit'
import { sanitizeError } from '@/lib/sanitize-error'
import { withMonitoring, recordEvent } from '@/lib/monitoring'
import { avatarStrictSchema } from '@/lib/avatar'
import { saveAvatar } from '@/lib/gamification-server'

export const dynamic = 'force-dynamic'

/**
 * Save her avatar's look. Strict on purpose: every field must be one of the
 * known options, so nothing but a closed set of values is ever stored. How much
 * the avatar sparkles is never accepted from the client; it is computed from
 * her level and badges at render time.
 */
async function putHandler(request: NextRequest) {
  const { success } = await rateLimit(request, { limit: 20, windowMs: 60_000 })
  if (!success) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = avatarStrictSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid avatar' }, { status: 400 })

  try {
    await saveAvatar(createAdminClient(), user.id, parsed.data)
    return NextResponse.json({ data: parsed.data })
  } catch (err) {
    await recordEvent({
      type: 'error', route: '/api/gamification/avatar', method: 'PUT', status: 500,
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack ?? null : null,
      userId: user.id,
    })
    return NextResponse.json({ error: sanitizeError(err) }, { status: 500 })
  }
}

export const PUT = withMonitoring('/api/gamification/avatar', putHandler)
