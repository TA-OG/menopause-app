import { useTranslations } from 'next-intl'
import { firstDays } from '@/lib/first-days'
import type { GamificationSummary } from '@/lib/gamification-summary'

/**
 * "Your first days" — four steps, one already ticked.
 *
 * It answers "what do I do first?" (the exact question the lost user had) and
 * it is the same list for everyone, in the same order: check in, try one thing,
 * read one thing. Each step shows what it is worth. It retires itself (see
 * showFirstDays), so it is scaffolding for week one and not a permanent chore
 * list. No supplement step exists and none may be added.
 */
export default function FirstDaysStrip({ progress }: { progress: GamificationSummary }) {
  const t = useTranslations('Gamification.firstDays')
  const f = firstDays(progress)

  return (
    <section
      aria-labelledby="first-days-heading"
      className="rounded-2xl border border-brand-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="first-days-heading" className="font-bold text-brand-900">
          {t('title')}
        </h2>
        <span className="text-sm font-medium text-brand-700">
          {t('progress', { done: f.doneCount, total: f.total })}
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={f.total}
        aria-valuenow={f.doneCount}
        aria-label={t('title')}
        className="mb-4 h-2 overflow-hidden rounded-full bg-brand-100"
      >
        <div
          className="h-full rounded-full bg-brand-600 transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${f.fraction * 100}%` }}
        />
      </div>

      <ol className="flex flex-col gap-2">
        {f.steps.map((step) => {
          const isNext = f.next?.id === step.id
          const body = (
            <>
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  step.done
                    ? 'bg-brand-600 text-white'
                    : isNext
                      ? 'border-2 border-brand-600 text-brand-700'
                      : 'border-2 border-gray-300 text-gray-400'
                }`}
              >
                {step.done ? '✓' : ''}
              </span>
              <span
                className={`flex-1 text-base ${
                  step.done ? 'text-gray-500' : 'font-medium text-gray-900'
                }`}
              >
                {t(`steps.${step.id}`)}
                {step.done && <span className="sr-only"> — {t('done')}</span>}
              </span>
              {!step.done && step.xp !== null && (
                <span className="flex-shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-sm font-semibold text-amber-900">
                  {t('xp', { xp: step.xp })}
                </span>
              )}
            </>
          )
          const row = 'flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5'
          return (
            <li key={step.id}>
              {step.href && !step.done ? (
                <a
                  href={step.href}
                  aria-current={isNext ? 'step' : undefined}
                  className={`${row} ${isNext ? 'bg-brand-50' : ''} transition-colors hover:bg-brand-50`}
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
