import { useTranslations } from 'next-intl'
import { returnPrompt } from '@/lib/return-prompt'
import { nextLevelNudge } from '@/lib/first-days'
import type { GamificationSummary } from '@/lib/gamification-summary'

/**
 * A single warm note above the check-in card on a return visit — her day 2, or
 * her first time back after any gap. Rules live in return-prompt.ts (no
 * "missed", no countdowns, in-app only); this only renders them.
 *
 * Set as a margin note: a short rule, a serif line, plain text. Not a card, not
 * an alert, and no emoji.
 */
export default function ReturnPrompt({ progress }: { progress: GamificationSummary }) {
  const t = useTranslations('Gamification.returnPrompt')
  const kind = returnPrompt(progress)
  if (!kind) return null
  const { nextLevel } = nextLevelNudge(progress)

  return (
    <div role="note" className="border-l-2 border-brand-400 py-0.5 pl-4">
      <p className="font-display text-xl font-medium leading-snug text-brand-900">
        {t(`${kind}.title`)}
      </p>
      <p className="mt-1 text-base leading-relaxed text-brand-800">
        {t(`${kind}.body`, { level: nextLevel })}
      </p>
    </div>
  )
}
