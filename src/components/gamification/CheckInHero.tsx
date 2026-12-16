import { useTranslations } from 'next-intl'
import type { GamificationSummary } from '@/lib/gamification-summary'
import { nextLevelNudge } from '@/lib/first-days'
import { XP } from '@/lib/gamification'
import Bloom from './Bloom'

/**
 * The first thing under the greeting: "How are you feeling today?" now has an
 * answer one tap away.
 *
 * Kept deliberately plain around one drawn thing, the flower:
 *   - Progress to the next level is the flower filling in, petal by petal. It
 *     breathes only while today's check-in is still to do, and gets a tick in
 *     its centre once it is done: an invitation, then rest.
 *   - What one tap is worth is a line of amber text, not a pill. It rewards
 *     LOGGING (15 on a bad day as on a good one), so it cannot nudge anyone to
 *     under-report how she feels.
 *   - No urgency colour, no countdown, no loss language.
 *   - Server component: nothing to hydrate, nothing to flash.
 */
export default function CheckInHero({ progress }: { progress: GamificationSummary }) {
  const t = useTranslations('Gamification')
  const d = useTranslations('Dashboard')
  const { streak, level } = progress
  const { xpToNext, nextLevel } = nextLevelNudge(progress)
  const percent = Math.round(level.fraction * 100)
  const done = streak.activeToday

  const streakLine = done
    ? t('streakSafe')
    : streak.atRisk
      ? t('streakAtRisk')
      : t('streakNone')

  return (
    <a
      href="/symptom-checkin"
      className="block rounded-3xl bg-brand-900 px-6 pb-4 pt-6 text-white transition-colors hover:bg-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2"
    >
      <span className="flex items-center gap-5">
        <Bloom
          fraction={level.fraction}
          size={84}
          mark={done ? 'check' : 'none'}
          className={`flex-shrink-0 ${done ? '' : 'am-ring-breathe'}`}
        />
        <span className="flex min-w-0 flex-col gap-1.5">
          <span className="font-display text-[26px] font-medium leading-[1.15]">
            {d('logSymptoms')}
          </span>
          <span className="text-[15px] leading-snug text-brand-200">{streakLine}</span>
        </span>
      </span>

      <span className="mt-5 flex items-baseline justify-between gap-4 border-t border-white/15 pt-3 text-sm">
        <span className="font-semibold text-amber-200">
          {done ? '' : t('hero.xpChip', { xp: XP.checkin })}
        </span>
        <span className="text-brand-200">
          {t('hero.toLevel', { xp: xpToNext, level: nextLevel })}
        </span>
      </span>

      <span className="sr-only">
        {t('hero.ringLabel', { level: level.level, percent, next: nextLevel })}
      </span>
    </a>
  )
}
