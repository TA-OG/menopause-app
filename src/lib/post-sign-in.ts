import type { SupabaseClient, User } from '@supabase/supabase-js'
import { claimReferral } from '@/lib/referral-rewards'
import { activatePendingComplimentaryPremium } from '@/lib/complimentary-premium'
import { safeNext } from '@/lib/safe-redirect'
import { consentFromMetadata, recordConsent, type ConsentEvidence } from '@/lib/consent'

/**
 * The work that must run every time someone completes a sign-in, whichever
 * route they arrived through.
 *
 * There is more than one such route, and that is the point of this module.
 * A magic link the user requested themselves comes back as `?code=`, but an
 * invite generated server-side by an admin has no PKCE verifier in the
 * invitee's browser, so Supabase returns the session another way — either
 * `?token_hash=` (when the email template points at us) or in the URL
 * fragment (the default template), which a server route can never see.
 * Before this existed only the `?code=` path ran the steps below, so an
 * invited woman could accept her invite and still never have her
 * complimentary premium started.
 */

// Defined in safe-redirect.ts so the browser and the edge middleware can use
// it without importing this module's Stripe dependency.
export { safeNext }

/**
 * Claim any referral, start any pending complimentary premium, and work out
 * where to send the user next.
 *
 * Both side effects are safe to run on every sign-in and are no-ops once there
 * is nothing outstanding — they are deliberately called on each login rather
 * than only on the first.
 *
 * Never throws: a billing or referral problem must not keep someone out of a
 * health app they have just authenticated into. Failures are logged by the
 * functions themselves and recorded on the invite row for follow-up.
 *
 * `admin` must be a service-role client.
 */
export async function completeSignIn(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  user: User,
  opts: { next?: string | null; refCode?: string | null; consent?: ConsentEvidence | null } = {},
): Promise<string> {
  // Sign-up consent: from the Google round-trip cookie if present, otherwise
  // from the metadata an email sign-up carried. No-op when neither exists
  // (an ordinary sign-in) and idempotent when it does.
  await recordConsent(admin, user.id, opts.consent ?? consentFromMetadata(user))

  const referralCodeUsed =
    opts.refCode ?? (user.user_metadata?.referral_code as string | undefined) ?? null

  if (referralCodeUsed) {
    await claimReferral(admin, user.id, referralCodeUsed)
  }

  if (user.email) {
    await activatePendingComplimentaryPremium(admin, user.id, user.email)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarding_complete')
    .eq('id', user.id)
    .maybeSingle()

  if (profile && !profile.onboarding_complete) return '/onboarding'

  return safeNext(opts.next)
}
