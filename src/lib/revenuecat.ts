import { timingSafeEqual } from 'crypto'
import type { DbSubscriptionStatus } from '@/lib/stripe-status'

/**
 * RevenueCat webhook logic. Pure functions only (no I/O) so every decision is
 * unit-tested; the route in api/revenuecat/webhook does the database work.
 *
 * Contract: the RevenueCat `app_user_id` is the Supabase auth user id. The
 * mobile SDK must call `Purchases.logIn(<supabase user id>)` before any
 * purchase, otherwise the purchase is attached to an anonymous id and we
 * cannot map it to a profile (see resolveRevenueCatUserId).
 */

/** Entitlement id configured in the RevenueCat dashboard. */
export const DEFAULT_ENTITLEMENT_ID = 'auntymel_pro'

export interface RevenueCatEvent {
  id: string
  type: string
  app_user_id?: string | null
  original_app_user_id?: string | null
  aliases?: string[] | null
  entitlement_id?: string | null
  entitlement_ids?: string[] | null
  /** ms since epoch; null for lifetime / non-expiring grants. */
  expiration_at_ms?: number | null
  event_timestamp_ms?: number | null
  period_type?: string | null
  environment?: 'PRODUCTION' | 'SANDBOX' | string | null
  cancel_reason?: string | null
  store?: string | null
  product_id?: string | null
}

export type RevenueCatDecision =
  | { kind: 'grant'; status: Extract<DbSubscriptionStatus, 'active' | 'trialing'> }
  | { kind: 'past_due' }
  | { kind: 'revoke' }
  | { kind: 'ignore'; reason: string }

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Constant-time compare of the Authorization header against the shared secret. */
export function isAuthorizedWebhook(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false
  const a = Buffer.from(header)
  const b = Buffer.from(secret)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

/**
 * Pick the Supabase user id out of an event. RevenueCat may report an
 * anonymous id (`$RCAnonymousID:...`) as `app_user_id` if the purchase
 * happened before logIn, but lists every known id in `aliases`, so scan them
 * all and take the first that is a UUID.
 */
export function resolveRevenueCatUserId(event: RevenueCatEvent): string | null {
  const candidates = [
    event.app_user_id,
    event.original_app_user_id,
    ...(event.aliases ?? []),
  ]
  for (const c of candidates) {
    if (typeof c === 'string' && UUID_RE.test(c)) return c.toLowerCase()
  }
  return null
}

function eventTouchesEntitlement(event: RevenueCatEvent, entitlementId: string): boolean {
  const ids = [...(event.entitlement_ids ?? []), ...(event.entitlement_id ? [event.entitlement_id] : [])]
  // Older payloads can omit both fields; treat that as "applies" rather than
  // silently dropping a real purchase. A present list that lacks ours is a
  // different product's entitlement and must not grant premium.
  if (ids.length === 0) return true
  return ids.includes(entitlementId)
}

/**
 * Decide what an event means for the user's tier.
 *
 * Events can arrive out of order or be retried, so every decision is checked
 * against `expiration_at_ms` rather than trusting arrival order: a grant whose
 * expiry is already past is ignored, and an EXPIRATION whose expiry is still
 * in the future (a stale event overtaken by a renewal) is ignored.
 */
export function decideRevenueCatAction(
  event: RevenueCatEvent,
  opts: { now?: number; entitlementId?: string; acceptSandbox?: boolean } = {}
): RevenueCatDecision {
  const now = opts.now ?? Date.now()
  const entitlementId = opts.entitlementId ?? DEFAULT_ENTITLEMENT_ID

  if (event.environment === 'SANDBOX' && !opts.acceptSandbox) {
    return { kind: 'ignore', reason: 'sandbox event' }
  }
  if (!eventTouchesEntitlement(event, entitlementId)) {
    return { kind: 'ignore', reason: `entitlement is not ${entitlementId}` }
  }

  const expiresAt = event.expiration_at_ms ?? null
  const stillValid = expiresAt === null || expiresAt > now

  switch (event.type) {
    case 'INITIAL_PURCHASE':
    case 'RENEWAL':
    case 'PRODUCT_CHANGE':
    case 'UNCANCELLATION':
    case 'NON_RENEWING_PURCHASE':
      if (!stillValid) return { kind: 'ignore', reason: 'grant already expired (stale event)' }
      return { kind: 'grant', status: event.period_type === 'TRIAL' ? 'trialing' : 'active' }

    case 'BILLING_ISSUE':
      // Store is retrying the charge; access continues during the grace period.
      return stillValid ? { kind: 'past_due' } : { kind: 'ignore', reason: 'billing issue after expiry' }

    case 'CANCELLATION':
      // Auto-renew switched off: still paid up until expiry, EXPIRATION will
      // follow. A refund (CUSTOMER_SUPPORT) revokes access immediately.
      if (event.cancel_reason === 'CUSTOMER_SUPPORT') return { kind: 'revoke' }
      return { kind: 'ignore', reason: 'auto-renew off; access continues until EXPIRATION' }

    case 'EXPIRATION':
      if (stillValid) return { kind: 'ignore', reason: 'expiration is in the future (stale event)' }
      return { kind: 'revoke' }

    default:
      // TEST, TRANSFER, SUBSCRIPTION_PAUSED, SUBSCRIBER_ALIAS, ...
      return { kind: 'ignore', reason: `unhandled event type ${event.type}` }
  }
}
