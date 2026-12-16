import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getUserAccess } from '@/lib/access'
import { getLocalToday } from '@/lib/local-today'
import { loadTickablePlan } from '@/lib/plan-checklist'
import { loadOverlay, loadEnglishIndex, localizeRecs } from '@/lib/plan-content-i18n'
import {
  loadLeaderboard,
  loadLeaderboardSettings,
  loadSummary,
  loadTicksForDate,
  type LeaderboardRow,
} from '@/lib/gamification-server'
import {
  CATEGORY_STYLES,
  PLAN_TICK_DAILY_CAP_XP,
  TIERS,
  XP,
  XP_CATEGORIES,
  type BadgeDef,
  type Tier,
  type XpCategory,
} from '@/lib/gamification'
import { EMPTY_SNAPSHOT, summarise } from '@/lib/gamification-summary'
import PlanTracker, { type TrackerItem } from '@/components/gamification/PlanTracker'
import LeaderboardSettings from '@/components/gamification/LeaderboardSettings'

export const dynamic = 'force-dynamic'

const TIER_STYLES: Record<Tier, string> = {
  bronze: 'border-amber-300 bg-amber-50 text-amber-900',
  silver: 'border-gray-300 bg-gray-100 text-gray-800',
  gold: 'border-yellow-400 bg-yellow-50 text-yellow-900',
  platinum: 'border-indigo-300 bg-indigo-50 text-indigo-900',
}

const GROUP_STYLES = (group: BadgeDef['group']) =>
  group === 'general' ? 'border-gray-200' : CATEGORY_STYLES[group as XpCategory].ring

export default async function ProgressPage({
  searchParams,
}: {
  searchParams: { scope?: string }
}) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/sign-in')

  const admin = createAdminClient()
  const t = await getTranslations('Gamification')
  const locale = await getLocale()
  const today = getLocalToday()
  const scope = searchParams.scope === 'all' ? 'all' : 'week'

  const { tier } = await getUserAccess(supabase, user.id)

  // A failure to load progress must not take the page down: the rest of the
  // app (plan, check-in) is unaffected, so show empty progress instead. (The
  // plan and settings reads below are ordinary user-scoped queries.)
  const [summary, plan, ticks, settings, board] = await Promise.all([
    loadSummary(admin, user.id, today).catch(() => summarise(EMPTY_SNAPSHOT, today)),
    loadTickablePlan(supabase, admin, user.id, tier),
    loadTicksForDate(supabase, user.id, today),
    loadLeaderboardSettings(supabase, user.id),
    loadLeaderboard(supabase, scope, today).catch((): LeaderboardRow[] => []),
  ])

  // Chosen on the English copy, shown in her language — same as the dashboard.
  const overlay = loadOverlay(locale)
  const englishIndex = loadEnglishIndex()
  const groups = Object.fromEntries(
    XP_CATEGORIES.map((category) => [
      category,
      localizeRecs(plan?.[category] ?? [], overlay, englishIndex, locale).map(
        (rec): TrackerItem => ({ id: rec.id, title: rec.title })
      ),
    ])
  ) as Record<XpCategory, TrackerItem[]>

  const { level, streak } = summary

  return (
    <div className="space-y-6 py-4">
      <h1 className="text-2xl font-bold text-brand-900">{t('title')}</h1>

      {/* Level */}
      <section className="rounded-2xl bg-brand-900 p-5 text-white">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-lg font-bold">
            {t('level', { level: level.level })} · {t(`titles.${level.title}`)}
          </p>
          <p className="text-sm text-brand-200">{t('xpTotal', { xp: summary.totalXp })}</p>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={level.xpForNext}
          aria-valuenow={level.xpIntoLevel}
          aria-label={t('xpToNext', { xp: level.xpForNext - level.xpIntoLevel, level: level.level + 1 })}
          className="mt-3 h-3 overflow-hidden rounded-full bg-brand-800"
        >
          <div className="h-full rounded-full bg-blush-400" style={{ width: `${Math.round(level.fraction * 100)}%` }} />
        </div>
        <p className="mt-2 text-sm text-brand-200">
          {t('xpToNext', { xp: level.xpForNext - level.xpIntoLevel, level: level.level + 1 })}
          {' · '}
          {t('xpWeek', { xp: summary.weekXp })}
        </p>
      </section>

      {/* Three point currencies, one per plan category */}
      <section aria-labelledby="points-heading" className="space-y-2">
        <h2 id="points-heading" className="sr-only">{t('pointsHeading')}</h2>
        <ul className="grid grid-cols-3 gap-2">
          {XP_CATEGORIES.map((category) => {
            const style = CATEGORY_STYLES[category]
            return (
              <li
                key={category}
                className={`rounded-2xl border p-3 text-center ${style.ring} ${style.soft}`}
              >
                <p aria-hidden="true" className="text-2xl">{style.emoji}</p>
                <p className={`text-xl font-bold tabular-nums ${style.text}`}>{summary.points[category]}</p>
                <p className={`text-xs font-semibold ${style.text}`}>{t(`points.${category}`)}</p>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Streak */}
      <section aria-labelledby="streak-heading" className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
        <h2 id="streak-heading" className="sr-only">{t('streakHeading')}</h2>
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="text-4xl">🔥</span>
          <div>
            <p className="text-2xl font-bold text-orange-900">{t('streakDays', { count: streak.current })}</p>
            <p className="text-sm text-orange-900">
              {streak.current === 0
                ? t('streakNone')
                : streak.activeToday
                  ? t('streakSafe')
                  : t('streakAtRisk')}
            </p>
          </div>
        </div>
        <p className="mt-3 text-sm text-orange-900">
          {t('streakBest', { count: streak.longest })}
          {' · '}
          {t('restDays', { count: summary.restDays })}
        </p>
        <p className="mt-1 text-xs text-orange-800">{t('restDaysHelp')}</p>
      </section>

      {/* Daily plan / diet tracker */}
      <PlanTracker
        today={today}
        groups={groups}
        initialDone={Array.from(ticks)}
        points={summary.points}
      />

      {/* Weekly challenges */}
      <section aria-labelledby="challenges-heading" className="space-y-3">
        <div>
          <h2 id="challenges-heading" className="font-bold text-brand-900">{t('challengesTitle')}</h2>
          <p className="text-sm text-gray-600">{t('challengesResets')}</p>
        </div>
        <ul className="space-y-3">
          {summary.challenges.map(({ def, progress, done }) => {
            const shown = Math.min(progress, def.target)
            const style = def.category ? CATEGORY_STYLES[def.category] : null
            return (
              <li
                key={def.id}
                className={`rounded-2xl border bg-white p-4 ${style ? style.ring : 'border-gray-200'}`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-gray-900">
                    {style && <span aria-hidden="true">{style.emoji} </span>}
                    {t(`challenges.${def.id}.title`)}
                  </p>
                  <p className="whitespace-nowrap text-sm font-semibold text-brand-700">
                    {done ? `✓ ${t('challengeDone')}` : t('challengeReward', { xp: def.xp })}
                  </p>
                </div>
                <p className="mt-1 text-sm text-gray-600">{t(`challenges.${def.id}.description`)}</p>
                <div className="mt-3 flex items-center gap-3">
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={def.target}
                    aria-valuenow={shown}
                    aria-label={t(`challenges.${def.id}.title`)}
                    className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100"
                  >
                    <div
                      className={`h-full rounded-full ${style ? style.bar : 'bg-brand-500'}`}
                      style={{ width: `${Math.round((shown / def.target) * 100)}%` }}
                    />
                  </div>
                  <p className="text-sm tabular-nums text-gray-600">
                    {t('challengeProgress', { progress: shown, target: def.target })}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Badges */}
      <section aria-labelledby="badges-heading" className="space-y-3">
        <h2 id="badges-heading" className="font-bold text-brand-900">{t('badgesTitle')}</h2>
        <ul className="grid grid-cols-2 gap-3">
          {summary.badges.map(({ def, count, tier: earned, next }) => (
            <li
              key={def.key}
              className={`rounded-2xl border bg-white p-3 ${GROUP_STYLES(def.group)} ${earned ? '' : 'opacity-70'}`}
            >
              <p className="text-3xl" aria-hidden="true">{def.emoji}</p>
              <p className="mt-1 font-semibold text-gray-900">{t(`badgeNames.${def.key}`)}</p>
              {earned ? (
                <span
                  className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-xs font-semibold ${TIER_STYLES[earned]}`}
                >
                  {t(`tiers.${earned}`)}
                </span>
              ) : (
                <p className="mt-1 text-xs text-gray-600">{t('badgeLocked')}</p>
              )}
              <p className="mt-1 text-xs text-gray-600">
                {next
                  ? t('badgeNext', { count, needed: next.needed, tier: t(`tiers.${next.tier}`) })
                  : t('badgeMax')}
              </p>
              <div className="mt-2 flex gap-1" aria-hidden="true">
                {TIERS.map((tierName, i) => (
                  <span
                    key={tierName}
                    className={`h-1.5 flex-1 rounded-full ${
                      earned && TIERS.indexOf(earned) >= i ? 'bg-brand-500' : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Leaderboard */}
      <section aria-labelledby="lb-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="lb-heading" className="font-bold text-brand-900">{t('leaderboardTitle')}</h2>
          <nav className="flex gap-1 rounded-xl bg-white p-1 shadow-sm" aria-label={t('leaderboardTitle')}>
            {(['week', 'all'] as const).map((s) => (
              <a
                key={s}
                href={`/progress?scope=${s}`}
                aria-current={scope === s ? 'page' : undefined}
                className={`flex min-h-9 items-center rounded-lg px-3 text-sm font-semibold ${
                  scope === s ? 'bg-brand-900 text-white' : 'text-gray-600'
                }`}
              >
                {s === 'week' ? t('scopeWeek') : t('scopeAll')}
              </a>
            ))}
          </nav>
        </div>

        {board.length === 0 ? (
          <p className="rounded-2xl border border-gray-100 bg-white p-4 text-sm text-gray-600">{t('lbEmpty')}</p>
        ) : (
          <ol className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white">
            {board.map((row) => (
              <li
                key={`${row.rank}-${row.nickname}`}
                className={`flex items-center gap-3 px-4 py-3 ${row.isMe ? 'bg-brand-50' : ''}`}
              >
                <span className="w-8 text-sm font-bold tabular-nums text-gray-500">
                  {row.rank <= 3 ? ['🥇', '🥈', '🥉'][row.rank - 1] : `#${row.rank}`}
                </span>
                <span className="flex-1 truncate font-medium text-gray-900">
                  {row.nickname}
                  {row.isMe && <span className="ml-2 text-xs font-semibold text-brand-700">({t('lbYou')})</span>}
                </span>
                <span className="text-sm font-semibold tabular-nums text-brand-800">{t('xpTotal', { xp: row.xp })}</span>
              </li>
            ))}
          </ol>
        )}

        <LeaderboardSettings initialOptIn={settings.optIn} initialNickname={settings.nickname} />
      </section>

      {/* How XP works */}
      <section aria-labelledby="how-heading" className="space-y-2 rounded-2xl border border-gray-100 bg-white p-5">
        <h2 id="how-heading" className="font-bold text-brand-900">{t('howTitle')}</h2>
        <ul className="space-y-1 text-sm text-gray-700">
          <li>+{XP.daily_open} · {t('howOpen')}</li>
          <li>+{XP.checkin} · {t('howCheckin')}</li>
          <li>+{XP.plan_tick} · {t('howTick', { cap: PLAN_TICK_DAILY_CAP_XP })}</li>
          <li>+{XP.full_circle} · {t('howFullCircle')}</li>
          <li>+{XP.journal} · {t('howJournal')}</li>
          <li>+{XP.article_complete} · {t('howArticle')}</li>
          <li>★ · {t('howChallenge')}</li>
          <li>
            {t('howReferral', { joined: XP.referral_joined, subscribed: XP.referral_subscribed })}
          </li>
        </ul>
        <p className="text-sm font-medium text-gray-800">{t('howFeelings')}</p>
        <p className="text-sm text-gray-600">{t('referralNote')}</p>
        <p className="text-sm text-amber-900">💊 {t('supplementNote')}</p>
      </section>
    </div>
  )
}
