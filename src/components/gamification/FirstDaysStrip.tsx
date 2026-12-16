import { useTranslations } from 'next-intl'
import { firstDays } from '@/lib/first-days'
import type { GamificationSummary } from '@/lib/gamification-summary'
import Bloom from './Bloom'

/**
 * "Your first days" — four steps, one already done.
 *
 * Set like a page in a book, not a settings panel: a rule, a serif heading,
 * numerals and hairlines. No card, no progress bar, no ticked circles. The
 * progress indicator is four small flowers that fill as steps complete.
 *
 * Same list for everyone, same order: check in, try one thing, read one thing.
 * It answers "what do I do first?" and retires itself (showFirstDays). No
 * supplement step exists and none may be added.
 */
export default function FirstDaysStrip({ progress }: { progress: GamificationSummary }) {
  const t = useTranslations('Gamification.firstDays')
  const f = firstDays(progress)

  return (
    <section aria-labelledby="first-days-heading">
      <div className="flex items-end justify-between gap-3 border-b border-brand-900/25 pb-2">
        <h2 id="first-days-heading" className="font-display text-2xl font-medium text-brand-900">
          {t('title')}
        </h2>
        <span className="flex items-center gap-2 pb-0.5">
          <span
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={f.total}
            aria-valuenow={f.doneCount}
            aria-label={t('title')}
            className="flex items-center gap-0.5"
          >
            {f.steps.map((s) => (
              <Bloom key={s.id} fraction={s.done ? 1 : 0} size={16} tone="onLight" />
            ))}
          </span>
          <span className="text-sm text-brand-800">
            {t('progress', { done: f.doneCount, total: f.total })}
          </span>
        </span>
      </div>

      <ol className="divide-y divide-brand-900/10">
        {f.steps.map((step, i) => {
          const isNext = f.next?.id === step.id
          const body = (
            <>
              <span
                aria-hidden="true"
                className={`w-7 flex-shrink-0 font-display text-[26px] leading-none ${
                  step.done ? 'text-brand-300' : isNext ? 'text-brand-700' : 'text-brand-400'
                }`}
              >
                {i + 1}
              </span>
              <span
                className={`flex-1 text-base ${
                  step.done
                    ? 'text-gray-500'
                    : isNext
                      ? 'font-semibold text-brand-900'
                      : 'text-gray-800'
                }`}
              >
                {t(`steps.${step.id}`)}
                {step.done && <span className="sr-only"> — {t('done')}</span>}
              </span>
              {step.done ? (
                <Bloom fraction={1} size={22} tone="onLight" mark="check" className="flex-shrink-0" />
              ) : (
                step.xp !== null && (
                  <span className="flex-shrink-0 text-sm font-medium text-amber-800">
                    {t('xp', { xp: step.xp })}
                  </span>
                )
              )}
            </>
          )
          const row = 'flex min-h-14 items-center gap-3 py-2'
          return (
            <li key={step.id}>
              {step.href && !step.done ? (
                <a
                  href={step.href}
                  aria-current={isNext ? 'step' : undefined}
                  className={`${row} transition-colors hover:text-brand-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300`}
                >
                  {body}
                </a>
              ) : (
                <div className={row}>{body}</div>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
