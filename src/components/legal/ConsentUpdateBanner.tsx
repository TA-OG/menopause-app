'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

/**
 * Shown to signed-in people who have not agreed to the current Terms and
 * Privacy Policy. Not dismissable: it goes away only once agreement is saved.
 */
export default function ConsentUpdateBanner() {
  const t = useTranslations('ConsentBanner')
  const tSignUp = useTranslations('SignUp')
  const router = useRouter()
  const [terms, setTerms] = useState(false)
  const [data, setData] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function accept() {
    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/consent/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ terms, data }),
      })
      if (!res.ok) throw new Error(String(res.status))
      router.refresh()
    } catch {
      setError(t('failed'))
      setSaving(false)
    }
  }

  return (
    <section aria-label={t('title')} className="mb-4 rounded-2xl border border-brand-200 bg-white p-4 space-y-3">
      <h2 className="text-sm font-bold text-brand-900">{t('title')}</h2>
      <p className="text-sm text-gray-600">{t('body')}</p>

      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 accent-brand-700" />
        <span className="text-sm text-gray-700">
          {tSignUp.rich('agreeToTerms', {
            terms: (chunks) => <Link href="/terms" target="_blank" className="text-brand-700 underline">{chunks}</Link>,
            privacy: (chunks) => <Link href="/privacy" target="_blank" className="text-brand-700 underline">{chunks}</Link>,
          })}
        </span>
      </label>

      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" checked={data} onChange={(e) => setData(e.target.checked)} className="mt-0.5 accent-brand-700" />
        <span className="text-sm text-gray-700">{tSignUp('dataConsent')}</span>
      </label>

      {error && <p role="alert" className="text-red-600 text-sm bg-red-50 rounded-xl px-4 py-2">{error}</p>}

      <button
        onClick={accept}
        disabled={!terms || !data || saving}
        className="w-full bg-brand-900 text-white font-semibold py-2.5 rounded-2xl hover:bg-brand-800 transition-colors disabled:opacity-40"
      >
        {saving ? t('saving') : t('accept')}
      </button>
    </section>
  )
}
