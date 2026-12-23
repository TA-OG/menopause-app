import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { LEGAL_VERSION, consentRows } from '@/lib/consent'

export const dynamic = 'force-dynamic'

/**
 * POST /api/consent/accept
 *
 * An existing account agreeing to the current Terms, Privacy Policy and
 * health-data processing from the in-app update banner. The caller is the
 * signed-in session (verified with getUser); the version recorded is always the
 * server's LEGAL_VERSION, never one the client sends, so a stale tab cannot
 * claim agreement to a document it was not shown.
 *
 * Unlike the sign-up recorder this reports failure: the banner must not tell
 * someone she has agreed when nothing was saved.
 */
export async function POST(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const body = await request.json().catch(() => null)
  if (body?.terms !== true || body?.data !== true) {
    return NextResponse.json({ error: 'Both agreements are required' }, { status: 400 })
  }

  const rows = consentRows(user.id, {
    terms: true,
    data: true,
    marketing: null,
    version: LEGAL_VERSION,
    source: 'in_app_banner',
  })

  const { error } = await createAdminClient()
    .from('user_consents')
    .upsert(rows, { onConflict: 'user_id,consent_type,document_version', ignoreDuplicates: true })

  if (error) {
    console.error('consent/accept: insert failed', error.message)
    return NextResponse.json({ error: 'Could not save' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
