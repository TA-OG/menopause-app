import type { SupabaseClient, User } from '@supabase/supabase-js'

/**
 * Recording what someone agreed to at sign-up (table: user_consents, 039).
 *
 * The sign-up page can only collect tick-boxes in the browser. Two routes carry
 * them to the server:
 *
 *   email   the flags ride along as Supabase user metadata (`consent_*`) on the
 *           magic-link request, and are read back from the signed-in user.
 *   google  the OAuth round trip carries no custom data, so the page sets a
 *           short-lived cookie (CONSENT_COOKIE) before leaving and the auth
 *           callback reads it on return.
 *
 * Either way the evidence is only ever recorded by the server, against the
 * signed-in user, after authentication succeeds. This is a record of what the
 * person asserted in the browser, which is what a tick-box is.
 */

/**
 * "Last updated" date shared by the Terms and the Privacy Policy
 * (src/content/legal/en.ts). Bump together with the documents; consent.test.ts
 * fails if they drift apart.
 */
export const LEGAL_VERSION = '2026-12-17'

export const CONSENT_COOKIE = 'signup_consent'
export const CONSENT_COOKIE_MAX_AGE_SECONDS = 10 * 60

export type ConsentSource = 'sign_up_email' | 'sign_up_google' | 'in_app_banner'

export interface ConsentEvidence {
  terms: boolean
  data: boolean
  /** null = not asked (the update banner), so no marketing row is written. */
  marketing: boolean | null
  /** Version of the documents the person was shown. */
  version: string
  source: ConsentSource
}

const VERSION_RE = /^\d{4}-\d{2}-\d{2}$/

function isVersion(v: unknown): v is string {
  return typeof v === 'string' && VERSION_RE.test(v)
}

/** Value written to the cookie by the sign-up page before Google OAuth. */
export function serializeConsentCookie(c: { terms: boolean; data: boolean; marketing: boolean }): string {
  return encodeURIComponent(
    JSON.stringify({ terms: c.terms, data: c.data, marketing: c.marketing, version: LEGAL_VERSION }),
  )
}

/** Parse the cookie set by the sign-up page. Anything malformed is "no evidence". */
export function parseConsentCookie(raw: string | null | undefined): ConsentEvidence | null {
  if (!raw) return null
  try {
    const v = JSON.parse(decodeURIComponent(raw))
    if (!v || typeof v !== 'object' || !isVersion(v.version)) return null
    return {
      terms: v.terms === true,
      data: v.data === true,
      marketing: v.marketing === true,
      version: v.version,
      source: 'sign_up_google',
    }
  } catch {
    return null
  }
}

/** Read the flags the sign-up page attached to the email sign-up request. */
export function consentFromMetadata(user: Pick<User, 'user_metadata'>): ConsentEvidence | null {
  const m = user.user_metadata ?? {}
  if (!isVersion(m.consent_version)) return null
  return {
    terms: m.consent_terms === true,
    data: m.consent_data === true,
    marketing: m.consent_marketing === true,
    version: m.consent_version,
    source: 'sign_up_email',
  }
}

/**
 * The rows to write, or none. Both required consents must be ticked: anything
 * less is not a sign-up the page would have let through, so nothing is
 * recorded rather than a half-record.
 */
export function consentRows(userId: string, e: ConsentEvidence) {
  if (!e.terms || !e.data) return []
  const base = { user_id: userId, document_version: e.version, source: e.source }
  return [
    { ...base, consent_type: 'terms_and_privacy', granted: true },
    { ...base, consent_type: 'health_data_processing', granted: true },
    ...(e.marketing === null
      ? []
      : [{ ...base, consent_type: 'marketing_email', granted: e.marketing }]),
  ]
}

/**
 * Record the evidence. Idempotent: the unique key (user, type, version) makes a
 * repeat sign-in a no-op, so the earliest record of a given version stands.
 * Never throws — a failure here must not lock someone out of the app — but is
 * logged so a gap in the record can be found.
 *
 * `admin` must be a service-role client.
 */
export async function recordConsent(
  admin: SupabaseClient,
  userId: string,
  evidence: ConsentEvidence | null,
): Promise<void> {
  if (!evidence) return
  const rows = consentRows(userId, evidence)
  if (rows.length === 0) return

  try {
    const { error } = await admin
      .from('user_consents')
      .upsert(rows, { onConflict: 'user_id,consent_type,document_version', ignoreDuplicates: true })
    if (error) console.error('recordConsent: insert failed', error.message)
  } catch (err) {
    console.error('recordConsent: unexpected failure', err)
  }
}

/**
 * Has this person agreed to the *current* Terms and Privacy Policy?
 *
 * Existing accounts predate the record, and a new document version needs a
 * fresh agreement, so the app shows an update banner until this is true.
 * Fails open (true) if the lookup errors, e.g. the table is not migrated yet,
 * so a broken lookup never puts a banner in front of everyone.
 */
export async function hasCurrentConsent(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('user_consents')
    .select('id')
    .eq('user_id', userId)
    .eq('consent_type', 'terms_and_privacy')
    .eq('document_version', LEGAL_VERSION)
    .eq('granted', true)
    .limit(1)
  if (error) {
    console.error('hasCurrentConsent: lookup failed', error.message)
    return true
  }
  return (data?.length ?? 0) > 0
}
