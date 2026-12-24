import Link from 'next/link'
import { getLocale, getTranslations } from 'next-intl/server'
import Logo from '@/components/ui/Logo'
import LanguageSwitcher from './LanguageSwitcher'
import NavLinks from './NavLinks'
import { isSupportedLocale, type Locale } from '@/lib/locale-geo-map'

export default async function NavBar() {
  const t = await getTranslations('NavBar')
  const rawLocale = await getLocale()
  const locale: Locale = isSupportedLocale(rawLocale) ? rawLocale : 'en'

  const NAV_ITEMS = [
    { href: '/dashboard', label: t('home'), icon: '🏠' },
    { href: '/my-plan', label: t('myPlan'), icon: '✨' },
    { href: '/symptom-checkin', label: t('checkIn'), icon: '📊' },
    { href: '/journal', label: t('journal'), icon: '📓' },
    { href: '/learn', label: t('learn'), icon: '📚' },
    { href: '/progress', label: t('progress'), icon: '🏆' },
  ]

  return (
    <>
      {/* Top bar with logo + profile/account access (incl. sign out) */}
      <header className="fixed top-0 left-0 right-0 bg-white border-b border-gray-100 z-50">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center max-w-lg mx-auto px-4 py-2">
          <Link
            href="/refer"
            aria-label={t('inviteAria')}
            className="justify-self-start flex h-11 w-11 items-center justify-center text-xl leading-none rounded-full hover:bg-brand-50 transition-colors"
          >
            <span aria-hidden="true">🎁</span>
          </Link>
          <Logo size="sm" />
          <div className="justify-self-end flex items-center gap-1">
            <LanguageSwitcher currentLocale={locale} />
            <Link
              href="/profile"
              aria-label={t('profileAria')}
              className="flex h-11 w-11 items-center justify-center text-xl leading-none rounded-full hover:bg-brand-50 transition-colors"
            >
              <span aria-hidden="true">👤</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 safe-bottom z-50">
        <div className="flex items-center justify-around max-w-lg mx-auto px-2 py-2">
          <NavLinks items={NAV_ITEMS} />
        </div>
      </nav>
    </>
  )
}
