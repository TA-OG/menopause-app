// A dummy key so importing the module graph (complimentary-premium constructs
// a Stripe client at module scope) doesn't throw.
process.env.STRIPE_SECRET_KEY ??= 'sk_test_dummy'
process.env.STRIPE_PRICE_GBP_MONTHLY ??= 'price_test_gbp_monthly'

import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { User } from '@supabase/supabase-js'

vi.mock('stripe', () => ({
  default: class {
    subscriptions = { create: vi.fn(), retrieve: vi.fn() }
    customers = { create: vi.fn(), retrieve: vi.fn() }
  },
}))

const activate = vi.hoisted(() => vi.fn())
const claim = vi.hoisted(() => vi.fn())

vi.mock('@/lib/complimentary-premium', () => ({
  activatePendingComplimentaryPremium: activate,
}))
vi.mock('@/lib/referral-rewards', () => ({
  claimReferral: claim,
}))

import { completeSignIn, safeNext } from './post-sign-in'

function fakeSupabase(profile: Record<string, unknown> | null) {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: profile, error: null }) }),
      }),
    }),
  } as unknown as Parameters<typeof completeSignIn>[0]
}

const admin = {} as Parameters<typeof completeSignIn>[1]

function fakeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    email: 'her@example.com',
    user_metadata: {},
    app_metadata: {},
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  } as User
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('safeNext', () => {
  it('allows a plain in-app path', () => {
    expect(safeNext('/my-plan')).toBe('/my-plan')
  })

  it('falls back when there is no next', () => {
    expect(safeNext(null)).toBe('/dashboard')
    expect(safeNext(undefined)).toBe('/dashboard')
    expect(safeNext('')).toBe('/dashboard')
  })

  it('refuses to send a freshly signed-in user off-site', () => {
    // An invite link reshaped into an open redirect would drop a woman who has
    // just authenticated onto a look-alike site.
    expect(safeNext('https://evil.example')).toBe('/dashboard')
    expect(safeNext('//evil.example')).toBe('/dashboard')
    expect(safeNext('/\\evil.example')).toBe('/dashboard')
    expect(safeNext('javascript:alert(1)')).toBe('/dashboard')
  })
})

describe('completeSignIn', () => {
  it('starts a pending complimentary grant on sign-in', async () => {
    const supabase = fakeSupabase({ onboarding_complete: true })

    const destination = await completeSignIn(supabase, admin, fakeUser(), {
      next: '/my-plan',
    })

    expect(activate).toHaveBeenCalledWith(admin, 'user-1', 'her@example.com')
    expect(destination).toBe('/my-plan')
  })

  it('sends a user who has not finished onboarding to /onboarding', async () => {
    const supabase = fakeSupabase({ onboarding_complete: false })

    const destination = await completeSignIn(supabase, admin, fakeUser(), {
      next: '/my-plan',
    })

    expect(destination).toBe('/onboarding')
  })

  it('claims a referral passed in the query string', async () => {
    const supabase = fakeSupabase({ onboarding_complete: true })

    await completeSignIn(supabase, admin, fakeUser(), { refCode: 'FRIEND123' })

    expect(claim).toHaveBeenCalledWith(admin, 'user-1', 'FRIEND123')
  })

  it('falls back to the referral code carried in user metadata', async () => {
    const supabase = fakeSupabase({ onboarding_complete: true })
    const user = fakeUser({ user_metadata: { referral_code: 'FROM_META' } })

    await completeSignIn(supabase, admin, user)

    expect(claim).toHaveBeenCalledWith(admin, 'user-1', 'FROM_META')
  })

  it('does not claim a referral when there is none', async () => {
    const supabase = fakeSupabase({ onboarding_complete: true })

    await completeSignIn(supabase, admin, fakeUser())

    expect(claim).not.toHaveBeenCalled()
  })

  it('skips activation for a user with no email rather than crashing', async () => {
    const supabase = fakeSupabase({ onboarding_complete: true })

    const destination = await completeSignIn(
      supabase,
      admin,
      fakeUser({ email: undefined }),
    )

    expect(activate).not.toHaveBeenCalled()
    expect(destination).toBe('/dashboard')
  })

  describe('sign-up consent', () => {
    const upsert = vi.fn(async () => ({ error: null }))
    const consentAdmin = { from: vi.fn(() => ({ upsert })) } as unknown as Parameters<typeof completeSignIn>[1]
    const metaConsent = {
      consent_terms: true,
      consent_data: true,
      consent_marketing: false,
      consent_version: '2026-12-17',
    }

    it('records the consent an email sign-up carried in metadata', async () => {
      await completeSignIn(fakeSupabase({ onboarding_complete: true }), consentAdmin, fakeUser({ user_metadata: metaConsent }))

      const rows = (upsert.mock.calls[0] as unknown as [Array<{ source: string; consent_type: string }>])[0]
      expect(rows).toHaveLength(3)
      expect(rows.every((r) => r.source === 'sign_up_email')).toBe(true)
    })

    it('prefers the Google cookie evidence when it is supplied', async () => {
      await completeSignIn(fakeSupabase({ onboarding_complete: true }), consentAdmin, fakeUser(), {
        consent: { terms: true, data: true, marketing: true, version: '2026-12-17', source: 'sign_up_google' },
      })

      const rows = (upsert.mock.calls[0] as unknown as [Array<{ source: string }>])[0]
      expect(rows.every((r) => r.source === 'sign_up_google')).toBe(true)
    })

    it('records nothing on an ordinary sign-in', async () => {
      await completeSignIn(fakeSupabase({ onboarding_complete: true }), consentAdmin, fakeUser())
      expect(upsert).not.toHaveBeenCalled()
    })

    it('still lets her in when recording fails', async () => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})
      upsert.mockRejectedValueOnce(new Error('db down'))

      const destination = await completeSignIn(
        fakeSupabase({ onboarding_complete: true }),
        consentAdmin,
        fakeUser({ user_metadata: metaConsent }),
      )

      expect(destination).toBe('/dashboard')
      log.mockRestore()
    })
  })

  it('never returns an off-site destination', async () => {
    const supabase = fakeSupabase({ onboarding_complete: true })

    const destination = await completeSignIn(supabase, admin, fakeUser(), {
      next: 'https://evil.example/steal',
    })

    expect(destination).toBe('/dashboard')
  })
})
