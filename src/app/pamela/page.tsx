import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { CREDENTIAL_GROUPS } from '@/lib/pamela-credentials'

export async function generateMetadata() {
  const t = await getTranslations('Pamela')
  return { title: t('title'), description: t('headline') }
}

export default async function PamelaPage() {
  const t = await getTranslations('Pamela')
  const tLegal = await getTranslations('Legal')

  return (
    <main className="min-h-screen bg-cream">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Link href="/" className="text-brand-600 text-sm font-medium hover:underline">
          {tLegal('back')}
        </Link>
        <h1 className="text-3xl font-bold text-brand-900 mt-4 mb-2">{t('title')}</h1>
        <p className="text-gray-600 mb-10">{t('headline')}</p>

        <h2 className="text-xl font-bold text-brand-900 mb-4">{t('educationTitle')}</h2>
        <div className="space-y-4">
          {CREDENTIAL_GROUPS.map((group) => (
            <section key={group.key} className="bg-white rounded-2xl p-6 border border-brand-100">
              <h3 className="font-bold text-brand-900 mb-4">{t(`groups.${group.key}`)}</h3>
              {/* Credential names are English proper names in every locale. */}
              <ul className="space-y-4" lang="en">
                {group.items.map((item) => (
                  <li key={item.title}>
                    <p className="text-sm font-medium text-gray-900">{item.title}</p>
                    <p className="text-xs text-gray-500">
                      {item.body} · {item.date}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
