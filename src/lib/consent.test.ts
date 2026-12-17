import { describe, it, expect, vi } from 'vitest'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import fs from 'node:fs'
import path from 'node:path'
import {
  LEGAL_VERSION,
  consentFromMetadata,
  consentRows,
  hasCurrentConsent,
  parseConsentCookie,
  recordConsent,
  serializeConsentCookie,
  type ConsentEvidence,
} from './consent'

const evidence = (o: Partial<ConsentEvidence> = {}): ConsentEvidence => ({
  terms: true,
  data: true,
  marketing: false,
  version: '2026-12-17',
  source: 'sign_up_google',
  ...o,
})

describe('LEGAL_VERSION', () => {
  it('matches the "Last updated" date of the binding English Terms and Privacy Policy', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/content/legal/en.ts'), 'utf8')
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December']
    const section = (name: string) => {
      const start = src.indexOf(`const ${name} = \``)
      const m = /Last updated: (\d{1,2}) (\w+) (\d{4})/.exec(src.slice(start))
      expect(m, `no "Last updated" in ${name}`).not.toBeNull()
      const [, d, mon, y] = m!
      return `${y}-${String(months.indexOf(mon) + 1).padStart(2, '0')}-${d.padStart(2, '0')}`
    }
    expect(section('privacy')).toBe(LEGAL_VERSION)
    expect(section('terms')).toBe(LEGAL_VERSION)
  })
})

describe('parseConsentCookie', () => {
  it('round-trips what the sign-up page writes', () => {
    const raw = serializeConsentCookie({ terms: true, data: true, marketing: true })
    expect(parseConsentCookie(raw)).toEqual(evidence({ marketing: true, version: LEGAL_VERSION }))
  })

  it.each([undefined, null, '', 'not-json', encodeURIComponent('{"terms":true}'), encodeURIComponent('"x"'), encodeURIComponent('null')])(
    'treats %s as no evidence',
    (raw) => expect(parseConsentCookie(raw as string | null | undefined)).toBeNull(),
  )

  it('rejects a version that is not a date', () => {
    const raw = encodeURIComponent(JSON.stringify({ terms: true, data: true, marketing: false, version: "x'; drop" }))
    expect(parseConsentCookie(raw)).toBeNull()
  })

  it('only counts literal true as consent', () => {
    const raw = encodeURIComponent(JSON.stringify({ terms: 'true', data: 1, marketing: true, version: '2026-12-17' }))
    expect(parseConsentCookie(raw)).toMatchObject({ terms: false, data: false, marketing: true })
  })
})

describe('consentFromMetadata', () => {
  const user = (m: Record<string, unknown>) => ({ user_metadata: m }) as Pick<User, 'user_metadata'>

  it('reads the flags an email sign-up carried', () => {
    expect(
      consentFromMetadata(
        user({ consent_terms: true, consent_data: true, consent_marketing: true, consent_version: '2026-12-17' }),
      ),
    ).toEqual(evidence({ marketing: true, source: 'sign_up_email' }))
  })

  it('is no evidence without a version (old accounts, ordinary sign-in)', () => {
    expect(consentFromMetadata(user({ consent_terms: true, consent_data: true }))).toBeNull()
    expect(consentFromMetadata(user({}))).toBeNull()
  })
})

describe('consentRows', () => {
  it('writes the three consents, marketing as given', () => {
    const rows = consentRows('u1', evidence({ marketing: false }))
    expect(rows.map((r) => [r.consent_type, r.granted])).toEqual([
      ['terms_and_privacy', true],
      ['health_data_processing', true],
      ['marketing_email', false],
    ])
    expect(rows.every((r) => r.user_id === 'u1' && r.document_version === '2026-12-17' && r.source === 'sign_up_google')).toBe(true)
  })

  it('writes nothing unless both required consents are ticked', () => {
    expect(consentRows('u1', evidence({ terms: false }))).toEqual([])
    expect(consentRows('u1', evidence({ data: false }))).toEqual([])
  })
})

describe('recordConsent', () => {
  function fakeAdmin(result: { error: { message: string } | null } | Error) {
    const upsert = vi.fn(async () => {
      if (result instanceof Error) throw result
      return result
    })
    const from = vi.fn(() => ({ upsert }))
    return { admin: { from } as unknown as SupabaseClient, from, upsert }
  }

  it('does nothing without evidence', async () => {
    const { admin, from } = fakeAdmin({ error: null })
    await recordConsent(admin, 'u1', null)
    expect(from).not.toHaveBeenCalled()
  })

  it('upserts ignoring duplicates so a repeat sign-in cannot overwrite the record', async () => {
    const { admin, from, upsert } = fakeAdmin({ error: null })
    await recordConsent(admin, 'u1', evidence())
    expect(from).toHaveBeenCalledWith('user_consents')
    expect(upsert).toHaveBeenCalledWith(expect.any(Array), {
      onConflict: 'user_id,consent_type,document_version',
      ignoreDuplicates: true,
    })
  })

  it('never throws, and logs, when the write fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(recordConsent(fakeAdmin({ error: { message: 'boom' } }).admin, 'u1', evidence())).resolves.toBeUndefined()
    await expect(recordConsent(fakeAdmin(new Error('down')).admin, 'u1', evidence())).resolves.toBeUndefined()
    expect(log).toHaveBeenCalledTimes(2)
    log.mockRestore()
  })
})

describe('banner evidence', () => {
  it('writes no marketing row when marketing was not asked', () => {
    const rows = consentRows('u1', evidence({ marketing: null, source: 'in_app_banner' }))
    expect(rows.map((r) => r.consent_type)).toEqual(['terms_and_privacy', 'health_data_processing'])
  })
})

describe('hasCurrentConsent', () => {
  function lookup(result: { data: unknown[] | null; error: { message: string } | null }) {
    const chain: Record<string, unknown> = {}
    const eq = vi.fn(() => chain)
    Object.assign(chain, { eq, select: () => chain, limit: async () => result })
    return { client: { from: () => chain } as unknown as SupabaseClient, eq }
  }

  it('is true when a granted row exists for the current version', async () => {
    const { client, eq } = lookup({ data: [{ id: 'x' }], error: null })
    expect(await hasCurrentConsent(client, 'u1')).toBe(true)
    expect(eq).toHaveBeenCalledWith('document_version', LEGAL_VERSION)
    expect(eq).toHaveBeenCalledWith('granted', true)
  })

  it('is false when she has not agreed to this version', async () => {
    expect(await hasCurrentConsent(lookup({ data: [], error: null }).client, 'u1')).toBe(false)
  })

  it('fails open when the lookup errors, so a broken table cannot banner everyone', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await hasCurrentConsent(lookup({ data: null, error: { message: 'no table' } }).client, 'u1')).toBe(true)
    log.mockRestore()
  })
})
