import { describe, it, expect } from 'vitest'
import {
  decideRevenueCatAction,
  isAuthorizedWebhook,
  resolveRevenueCatUserId,
  type RevenueCatEvent,
} from './revenuecat'

const NOW = 1_800_000_000_000
const DAY = 86_400_000
const USER = '3f2b8c1e-5d4a-4c7b-9e1f-0a2b3c4d5e6f'

function ev(over: Partial<RevenueCatEvent>): RevenueCatEvent {
  return {
    id: 'evt_1',
    type: 'INITIAL_PURCHASE',
    app_user_id: USER,
    entitlement_ids: ['auntymel_pro'],
    expiration_at_ms: NOW + 30 * DAY,
    environment: 'PRODUCTION',
    ...over,
  }
}
const decide = (e: RevenueCatEvent, o = {}) => decideRevenueCatAction(e, { now: NOW, ...o })

describe('isAuthorizedWebhook', () => {
  it('accepts only the exact secret', () => {
    expect(isAuthorizedWebhook('s3cret', 's3cret')).toBe(true)
    expect(isAuthorizedWebhook('s3creT', 's3cret')).toBe(false)
    expect(isAuthorizedWebhook('s3cret-longer', 's3cret')).toBe(false)
  })
  it('fails closed when header or secret is missing', () => {
    expect(isAuthorizedWebhook(null, 's3cret')).toBe(false)
    expect(isAuthorizedWebhook('x', undefined)).toBe(false)
    expect(isAuthorizedWebhook('', '')).toBe(false)
  })
})

describe('resolveRevenueCatUserId', () => {
  it('uses app_user_id when it is a uuid', () => {
    expect(resolveRevenueCatUserId(ev({}))).toBe(USER)
  })
  it('finds the uuid in aliases when app_user_id is anonymous', () => {
    expect(
      resolveRevenueCatUserId(ev({ app_user_id: '$RCAnonymousID:abc', aliases: ['$RCAnonymousID:abc', USER] }))
    ).toBe(USER)
  })
  it('returns null when only anonymous ids exist', () => {
    expect(resolveRevenueCatUserId(ev({ app_user_id: '$RCAnonymousID:abc', aliases: [] }))).toBeNull()
  })
})

describe('decideRevenueCatAction', () => {
  it.each(['INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'NON_RENEWING_PURCHASE'])(
    'grants premium on %s',
    (type) => {
      expect(decide(ev({ type }))).toEqual({ kind: 'grant', status: 'active' })
    }
  )

  it('marks free-trial purchases as trialing', () => {
    expect(decide(ev({ period_type: 'TRIAL' }))).toEqual({ kind: 'grant', status: 'trialing' })
  })

  it('grants a lifetime purchase with no expiry', () => {
    expect(decide(ev({ type: 'NON_RENEWING_PURCHASE', expiration_at_ms: null }))).toEqual({
      kind: 'grant',
      status: 'active',
    })
  })

  it('ignores a stale grant that already expired', () => {
    expect(decide(ev({ type: 'RENEWAL', expiration_at_ms: NOW - DAY })).kind).toBe('ignore')
  })

  it('revokes on EXPIRATION once expiry has passed', () => {
    expect(decide(ev({ type: 'EXPIRATION', expiration_at_ms: NOW - 1 }))).toEqual({ kind: 'revoke' })
  })

  it('ignores an EXPIRATION overtaken by a renewal (expiry in future)', () => {
    expect(decide(ev({ type: 'EXPIRATION', expiration_at_ms: NOW + DAY })).kind).toBe('ignore')
  })

  it('keeps access when auto-renew is switched off', () => {
    expect(decide(ev({ type: 'CANCELLATION', cancel_reason: 'UNSUBSCRIBE' })).kind).toBe('ignore')
  })

  it('revokes immediately on a refund', () => {
    expect(decide(ev({ type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT' }))).toEqual({ kind: 'revoke' })
  })

  it('marks billing issues past_due while still inside the paid period', () => {
    expect(decide(ev({ type: 'BILLING_ISSUE' }))).toEqual({ kind: 'past_due' })
  })

  it('ignores other entitlements', () => {
    expect(decide(ev({ entitlement_ids: ['some_other'] })).kind).toBe('ignore')
  })

  it('honours a configured entitlement id', () => {
    expect(decide(ev({ entitlement_ids: ['vip'] }), { entitlementId: 'vip' }).kind).toBe('grant')
  })

  it('ignores sandbox events unless explicitly accepted', () => {
    expect(decide(ev({ environment: 'SANDBOX' })).kind).toBe('ignore')
    expect(decide(ev({ environment: 'SANDBOX' }), { acceptSandbox: true }).kind).toBe('grant')
  })

  it('ignores TEST and unknown types', () => {
    expect(decide(ev({ type: 'TEST' })).kind).toBe('ignore')
    expect(decide(ev({ type: 'TRANSFER' })).kind).toBe('ignore')
  })
})
