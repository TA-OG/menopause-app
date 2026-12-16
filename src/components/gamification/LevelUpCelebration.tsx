'use client'

import { useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { levelUpMoment } from '@/lib/level-up'
import Bloom from './Bloom'

/**
 * The level-up moment: the flower opens, petal by petal, on a full screen of
 * brand colour. One calm screen she dismisses herself.
 *
 * Decisions worth keeping:
 *   - No confetti and no emoji. The celebration is the thing she has been
 *     growing: a flower that fills in as she earns petals, now fully open.
 *   - It is a real dialog (role, aria-modal, focus moved in and returned,
 *     Escape closes), because it is the one reward worth stopping for, and
 *     levels are rare by construction (40·(n−1)² points).
 *   - No timer. It never disappears under her; she chooses "Keep going".
 *   - The unfurl is removed under prefers-reduced-motion; the flower is simply
 *     there. The words are identical either way.
 *   - It restates that a check-in pays the same on a hard day: the reward is for
 *     showing up, and she should never feel the number rewards feeling well.
 */
export default function LevelUpCelebration({
  level,
  onClose,
}: {
  level: number
  onClose: () => void
}) {
  const t = useTranslations('Gamification')
  const moment = levelUpMoment(level)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    buttonRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="levelup-title"
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-brand-900 px-8 text-center"
    >
      <Bloom fraction={1} size={208} unfurl className="mb-8" />

      <h2
        id="levelup-title"
        className="font-display text-[34px] font-medium leading-tight text-white"
      >
        {t('levelUp.heading', { level: moment.level })}
      </h2>
      <p className="mt-3 max-w-xs text-lg text-brand-100">
        {moment.titleChanged
          ? t('levelUp.newTitle', { title: t(`titles.${moment.title}`) })
          : t('levelUp.body')}
      </p>
      <p className="mt-4 max-w-xs text-sm text-brand-200">{t('howFeelings')}</p>

      <button
        ref={buttonRef}
        type="button"
        onClick={onClose}
        className="mt-10 min-h-12 w-full max-w-xs rounded-full bg-cream px-6 py-3 text-base font-semibold text-brand-900 transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-900"
      >
        {t('levelUp.cta')}
      </button>
    </div>
  )
}
