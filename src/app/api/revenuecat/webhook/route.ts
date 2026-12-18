import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  DEFAULT_ENTITLEMENT_ID,
  decideRevenueCatAction,
  isAuthorizedWebhook,
  resolveRevenueCatUserId,
  type RevenueCatEvent,
} from '@/lib/revenuecat'

export const dynamic = 'force-dynamic'

/**
 * RevenueCat → profiles.subscription_tier/status.
 *
 * Mirrors the Stripe webhook's guarantees: authenticated, idempotent per
 * event id (payment_events, same table, id prefixed `rc_`), and a failed
 * attempt is retried by RevenueCat because we return non-2xx.
 *
 * Stripe stays the source of truth for anyone with a Stripe subscription:
 * if profiles.stripe_subscription_id is set, RevenueCat events are logged
 * and ignored so an expiring store subscription can never downgrade a user
 * who is still paying (or complimentary) through Stripe.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.REVENUECAT_WEBHOOK_AUTH
  if (!secret) {
    // Fail closed: never accept unauthenticated entitlement changes.
    console.error('REVENUECAT_WEBHOOK_AUTH is not set')
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 })
  }
  if (!isAuthorizedWebhook(request.headers.get('authorization'), secret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let event: RevenueCatEvent
  try {
    const body = await request.json()
    event = body?.event
    if (!event || typeof event.id !== 'string' || typeof event.type !== 'string') {
      return NextResponse.json({ error: 'Malformed event' }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const admin = createAdminClient()
  const eventKey = `rc_${event.id}`

  const { error: insertError } = await admin.from('payment_events').insert({
    stripe_event_id: eventKey,
    event_type: `revenuecat.${event.type}`,
    data: event as unknown as Record<string, unknown>,
    status: 'processing',
  })

  if (insertError) {
    if (insertError.code === '23505') {
      const { data: existing } = await admin
        .from('payment_events')
        .select('status')
        .eq('stripe_event_id', eventKey)
        .single()
      if (existing?.status === 'completed') {
        return NextResponse.json({ received: true, duplicate: true })
      }
      console.warn(`Retrying previously "${existing?.status ?? 'unknown'}" RevenueCat event ${event.id}`)
    } else {
      console.error('Failed to log RevenueCat event:', insertError)
    }
  }

  try {
    const decision = decideRevenueCatAction(event, {
      entitlementId: process.env.REVENUECAT_ENTITLEMENT_ID || DEFAULT_ENTITLEMENT_ID,
      acceptSandbox: process.env.REVENUECAT_ACCEPT_SANDBOX === 'true',
    })

    let resolvedUserId: string | null = null
    let note: string | null = null

    if (decision.kind === 'ignore') {
      note = decision.reason
    } else {
      const userId = resolveRevenueCatUserId(event)
      if (!userId) {
        // Anonymous purchase: retrying cannot fix it, so ack and record why.
        note = 'no Supabase user id on event (app must call Purchases.logIn(userId))'
      } else {
        const { data: profile, error: profileError } = await admin
          .from('profiles')
          .select('id, stripe_subscription_id')
          .eq('id', userId)
          .maybeSingle()
        if (profileError) throw profileError
        // Throw (→ 500 → RevenueCat retries) rather than drop a real purchase.
        if (!profile) throw new Error(`no profile for user ${userId}`)

        resolvedUserId = userId

        if (profile.stripe_subscription_id) {
          note = 'user has a Stripe subscription; Stripe is the source of truth'
        } else {
          const update =
            decision.kind === 'grant'
              ? { subscription_tier: 'premium', subscription_status: decision.status }
              : decision.kind === 'past_due'
                ? { subscription_status: 'past_due' }
                : { subscription_tier: 'free', subscription_status: 'cancelled' }

          const { error } = await admin.from('profiles').update(update).eq('id', userId)
          if (error) throw error
        }
      }
    }

    await admin
      .from('payment_events')
      .update({ status: 'completed', user_id: resolvedUserId, error: note })
      .eq('stripe_event_id', eventKey)

    return NextResponse.json({ received: true, ...(note ? { ignored: note } : {}) })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`RevenueCat webhook failed for ${event.type} (${event.id}):`, message)
    await admin
      .from('payment_events')
      .update({ status: 'failed', error: message })
      .eq('stripe_event_id', eventKey)
    return NextResponse.json({ error: 'Processing error' }, { status: 500 })
  }
}
