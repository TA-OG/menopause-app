/**
 * Gamification rules — pure functions and constants, no I/O.
 *
 * Everything a woman earns is derived from one ledger (xp_events, migration
 * 040): total XP, streaks, badge tiers and challenge progress are all computed
 * from it, so none of them can drift out of step with another.
 *
 * Safety rules baked in here (do not "simplify" them away):
 *   - Supplements earn NOTHING. Points for taking a supplement would reward
 *     unsafe cumulative dosing. XP_CATEGORIES excludes 'supplement' and the
 *     plan-tick route refuses it.
 *   - Logging is rewarded, never the content. A check-in earns the same XP on a
 *     terrible day as on a good one, so nobody is nudged to under-report.
 *   - Streaks forgive. A missed day can be covered by an earned rest day, and
 *     there is no shaming copy anywhere.
 *   - Every award has a daily or lifetime cap so the system cannot be ground.
 */

// ─── Categories (colour-coded to match the four plan tabs) ──────────────────

/** Plan categories that can earn XP. 'supplement' is deliberately absent. */
export const XP_CATEGORIES = ['diet', 'lifestyle', 'mindset'] as const
export type XpCategory = (typeof XP_CATEGORIES)[number]

export function isXpCategory(value: unknown): value is XpCategory {
  return typeof value === 'string' && (XP_CATEGORIES as readonly string[]).includes(value)
}

/**
 * Tailwind classes per category. Full class names so Tailwind's scanner sees
 * them. Supplements are shown on the plan tab but never here.
 */
export const CATEGORY_STYLES: Record<
  XpCategory,
  { emoji: string; chip: string; ring: string; bar: string; soft: string; text: string }
> = {
  diet: {
    emoji: '🥗',
    chip: 'bg-emerald-100 text-emerald-900',
    ring: 'border-emerald-300',
    bar: 'bg-emerald-500',
    soft: 'bg-emerald-50',
    text: 'text-emerald-800',
  },
  lifestyle: {
    emoji: '🌿',
    chip: 'bg-sky-100 text-sky-900',
    ring: 'border-sky-300',
    bar: 'bg-sky-500',
    soft: 'bg-sky-50',
    text: 'text-sky-800',
  },
  mindset: {
    emoji: '🧘',
    chip: 'bg-violet-100 text-violet-900',
    ring: 'border-violet-300',
    bar: 'bg-violet-500',
    soft: 'bg-violet-50',
    text: 'text-violet-800',
  },
}

// ─── XP table ───────────────────────────────────────────────────────────────

export type XpAction =
  | 'daily_open'
  | 'checkin'
  | 'plan_tick'
  | 'full_circle'
  | 'journal'
  | 'article_complete'
  | 'challenge_complete'
  | 'streak_milestone'
  | 'freeze_used'
  | 'referral_joined'
  | 'referral_subscribed'

export const XP = {
  daily_open: 5,
  checkin: 15,
  plan_tick: 5,
  full_circle: 10,
  journal: 10,
  article_complete: 20,
  referral_joined: 25,
  referral_subscribed: 150,
} as const

/** Max XP a woman can earn from ticking plan cards in one category per day. */
export const PLAN_TICK_DAILY_CAP_XP = 25

/** Lifetime ceilings on referral XP (the free-month cap lives in referral-rewards). */
export const REFERRAL_JOINED_LIFETIME_CAP = 10
export const REFERRAL_SUBSCRIBED_LIFETIME_CAP = 50

// ─── Levels ─────────────────────────────────────────────────────────────────

const XP_PER_LEVEL_UNIT = 40

/** level n starts at 40·(n−1)² XP: 0, 40, 160, 360, 640, 1000 … */
export function xpForLevel(level: number): number {
  const n = Math.max(1, Math.floor(level))
  return XP_PER_LEVEL_UNIT * (n - 1) * (n - 1)
}

export function levelForXp(totalXp: number): number {
  const xp = Math.max(0, Math.floor(totalXp))
  return Math.floor(Math.sqrt(xp / XP_PER_LEVEL_UNIT)) + 1
}

export interface LevelProgress {
  level: number
  title: LevelTitle
  xpIntoLevel: number
  xpForNext: number
  /** 0–1 */
  fraction: number
}

export type LevelTitle = 'sprout' | 'bloom' | 'radiant' | 'luminary'

export function titleForLevel(level: number): LevelTitle {
  if (level >= 10) return 'luminary'
  if (level >= 6) return 'radiant'
  if (level >= 3) return 'bloom'
  return 'sprout'
}

export function levelProgress(totalXp: number): LevelProgress {
  const level = levelForXp(totalXp)
  const floor = xpForLevel(level)
  const ceiling = xpForLevel(level + 1)
  const span = ceiling - floor
  const into = Math.max(0, Math.floor(totalXp) - floor)
  return {
    level,
    title: titleForLevel(level),
    xpIntoLevel: into,
    xpForNext: span,
    fraction: span > 0 ? Math.min(1, into / span) : 0,
  }
}

// ─── Dates ──────────────────────────────────────────────────────────────────

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

function parseUtc(date: string): Date | null {
  const m = DATE_RE.exec(date)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const parsed = new Date(Date.UTC(y, mo - 1, d))
  if (
    parsed.getUTCFullYear() !== y ||
    parsed.getUTCMonth() !== mo - 1 ||
    parsed.getUTCDate() !== d
  ) {
    return null
  }
  return parsed
}

function formatUtc(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && parseUtc(value) !== null
}

/** Calendar arithmetic on YYYY-MM-DD strings, immune to timezone and DST. */
export function addDays(date: string, days: number): string {
  const parsed = parseUtc(date)
  if (!parsed) throw new Error(`Invalid date: ${date}`)
  parsed.setUTCDate(parsed.getUTCDate() + days)
  return formatUtc(parsed)
}

/** The Monday on or before `date` — leaderboards and challenges run Mon–Sun. */
export function weekStart(date: string): string {
  const parsed = parseUtc(date)
  if (!parsed) throw new Error(`Invalid date: ${date}`)
  const sinceMonday = (parsed.getUTCDay() + 6) % 7
  return addDays(date, -sinceMonday)
}

/**
 * Is a client-supplied "local date" believable? Local time is up to ±14h from
 * UTC, so the true local date is always within one day of the UTC date. This
 * stops back-dating a year of check-ins for XP and streaks, while still
 * respecting the principle that a daily record uses the woman's own calendar.
 */
export function isPlausibleLocalDate(date: unknown, now: Date = new Date()): date is string {
  if (!isValidDateString(date)) return false
  const utcToday = formatUtc(now)
  return date >= addDays(utcToday, -1) && date <= addDays(utcToday, 1)
}

// ─── Streaks ────────────────────────────────────────────────────────────────

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365] as const

/** Bonus XP when a streak first reaches a milestone. */
export function streakMilestoneXp(days: number): number {
  return Math.min(200, days * 2)
}

/** Milestones that also grant a rest day. */
export const FREEZE_MILESTONES: readonly number[] = [7, 30, 100]
export const MAX_FREEZES_HELD = 2

export interface StreakState {
  current: number
  longest: number
  /** She has already done something today. */
  activeToday: boolean
  /** The streak is alive but ends tonight unless she does something. */
  atRisk: boolean
}

/**
 * Streak from the set of days with any activity (rest-day dates count as
 * active). Anchored on today when she has been active today, otherwise on
 * yesterday, so a streak is not "broken" merely because today is not over.
 */
export function computeStreak(
  activeDates: readonly string[],
  freezeDates: readonly string[],
  today: string
): StreakState {
  const days = new Set<string>([...activeDates, ...freezeDates])
  const activeToday = days.has(today)

  let current = 0
  let cursor = activeToday ? today : addDays(today, -1)
  while (days.has(cursor)) {
    current += 1
    cursor = addDays(cursor, -1)
  }

  const sorted = Array.from(days).filter(isValidDateString).sort()
  let longest = 0
  let run = 0
  let previous: string | null = null
  for (const day of sorted) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = day
  }

  return {
    current,
    longest: Math.max(longest, current),
    activeToday,
    atRisk: current > 0 && !activeToday,
  }
}

/**
 * Should a rest day be spent right now? Only for a gap of exactly ONE missed
 * day (yesterday), with a streak worth protecting, and a rest day in hand.
 * Returns the date to cover, or null.
 */
export function restDayToSpend(
  activeDates: readonly string[],
  freezeDates: readonly string[],
  today: string,
  freezesAvailable: number
): string | null {
  if (freezesAvailable <= 0) return null
  const days = new Set<string>([...activeDates, ...freezeDates])
  const yesterday = addDays(today, -1)
  if (days.has(yesterday)) return null
  if (!days.has(addDays(today, -2))) return null
  return yesterday
}

/** Rest days in hand: earned at FREEZE_MILESTONES, spent automatically. */
export function freezesAvailable(earned: number, used: number): number {
  return Math.max(0, Math.min(MAX_FREEZES_HELD, earned - used))
}

/** Milestones newly crossed going from `before` to `after` consecutive days. */
export function crossedMilestones(before: number, after: number): number[] {
  return STREAK_MILESTONES.filter((m) => m > before && m <= after)
}

// ─── Badges ─────────────────────────────────────────────────────────────────

export const TIERS = ['bronze', 'silver', 'gold', 'platinum'] as const
export type Tier = (typeof TIERS)[number]

export type BadgeKey =
  | 'streak'
  | 'checkins'
  | 'diet'
  | 'lifestyle'
  | 'mindset'
  | 'full_circle'
  | 'learner'
  | 'challenger'
  | 'ambassador'

/** Colour family per badge, matching the plan-tab colours where one exists. */
export interface BadgeDef {
  key: BadgeKey
  emoji: string
  /** Counts needed for bronze, silver, gold, platinum. */
  thresholds: readonly [number, number, number, number]
  group: XpCategory | 'general'
}

export const BADGES: readonly BadgeDef[] = [
  { key: 'streak', emoji: '🔥', thresholds: [3, 7, 30, 100], group: 'general' },
  { key: 'checkins', emoji: '📊', thresholds: [5, 25, 100, 365], group: 'general' },
  { key: 'diet', emoji: '🥗', thresholds: [10, 50, 200, 500], group: 'diet' },
  { key: 'lifestyle', emoji: '🌿', thresholds: [10, 50, 200, 500], group: 'lifestyle' },
  { key: 'mindset', emoji: '🧘', thresholds: [10, 50, 200, 500], group: 'mindset' },
  { key: 'full_circle', emoji: '🌸', thresholds: [3, 10, 30, 100], group: 'general' },
  { key: 'learner', emoji: '📚', thresholds: [1, 3, 5, 10], group: 'general' },
  { key: 'challenger', emoji: '🏅', thresholds: [1, 5, 15, 40], group: 'general' },
  { key: 'ambassador', emoji: '💌', thresholds: [1, 3, 6, 10], group: 'general' },
]

export interface BadgeStats {
  longestStreak: number
  checkins: number
  diet: number
  lifestyle: number
  mindset: number
  fullCircleDays: number
  articles: number
  challenges: number
  referralsSubscribed: number
}

export function statForBadge(key: BadgeKey, stats: BadgeStats): number {
  switch (key) {
    case 'streak': return stats.longestStreak
    case 'checkins': return stats.checkins
    case 'diet': return stats.diet
    case 'lifestyle': return stats.lifestyle
    case 'mindset': return stats.mindset
    case 'full_circle': return stats.fullCircleDays
    case 'learner': return stats.articles
    case 'challenger': return stats.challenges
    case 'ambassador': return stats.referralsSubscribed
  }
}

/** Highest tier reached for a count, or null below bronze. */
export function tierForCount(thresholds: BadgeDef['thresholds'], count: number): Tier | null {
  let reached: Tier | null = null
  thresholds.forEach((needed, i) => {
    if (count >= needed) reached = TIERS[i]
  })
  return reached
}

export interface BadgeStatus {
  def: BadgeDef
  count: number
  tier: Tier | null
  /** Next tier and the count it needs; null at platinum. */
  next: { tier: Tier; needed: number } | null
}

export function badgeStatuses(stats: BadgeStats): BadgeStatus[] {
  return BADGES.map((def) => {
    const count = statForBadge(def.key, stats)
    const tier = tierForCount(def.thresholds, count)
    const nextIndex = tier === null ? 0 : TIERS.indexOf(tier) + 1
    return {
      def,
      count,
      tier,
      next: nextIndex < TIERS.length
        ? { tier: TIERS[nextIndex], needed: def.thresholds[nextIndex] }
        : null,
    }
  })
}

/** Every (badge, tier) she has reached, including the lower tiers beneath her top one. */
export function earnedBadgeTiers(stats: BadgeStats): { key: BadgeKey; tier: Tier }[] {
  const out: { key: BadgeKey; tier: Tier }[] = []
  for (const status of badgeStatuses(stats)) {
    if (!status.tier) continue
    const top = TIERS.indexOf(status.tier)
    for (let i = 0; i <= top; i++) out.push({ key: status.def.key, tier: TIERS[i] })
  }
  return out
}

// ─── Weekly challenges ──────────────────────────────────────────────────────

export interface ChallengeDef {
  /** Also the i18n key: Gamification.challenges.<id>.{title,description}. */
  id: string
  action: XpAction
  category?: XpCategory
  /** Count distinct days with the action, rather than raw events. */
  distinctDays?: boolean
  target: number
  xp: number
}

/**
 * The pool. No supplement challenge exists and none may be added: see the
 * header comment. Targets are achievable in a rough week — these reward
 * showing up, not performing.
 */
export const CHALLENGE_POOL: readonly ChallengeDef[] = [
  { id: 'checkin_3', action: 'checkin', distinctDays: true, target: 3, xp: 30 },
  { id: 'checkin_5', action: 'checkin', distinctDays: true, target: 5, xp: 60 },
  { id: 'diet_10', action: 'plan_tick', category: 'diet', target: 10, xp: 50 },
  { id: 'diet_days_5', action: 'plan_tick', category: 'diet', distinctDays: true, target: 5, xp: 60 },
  { id: 'lifestyle_8', action: 'plan_tick', category: 'lifestyle', target: 8, xp: 50 },
  { id: 'mindset_6', action: 'plan_tick', category: 'mindset', target: 6, xp: 50 },
  { id: 'full_circle_3', action: 'full_circle', distinctDays: true, target: 3, xp: 80 },
  { id: 'read_1', action: 'article_complete', target: 1, xp: 30 },
  { id: 'journal_3', action: 'journal', distinctDays: true, target: 3, xp: 40 },
  { id: 'open_5', action: 'daily_open', distinctDays: true, target: 5, xp: 30 },
]

export const CHALLENGES_PER_WEEK = 3

function weekIndex(weekStartDate: string): number {
  const parsed = parseUtc(weekStartDate)
  if (!parsed) throw new Error(`Invalid date: ${weekStartDate}`)
  return Math.floor(parsed.getTime() / (7 * 24 * 60 * 60 * 1000))
}

/**
 * This week's challenges. Deterministic from the week, so every woman sees the
 * same set, nothing needs storing, and a reload never reshuffles them. The step
 * (3) walks the pool in a rotation that varies the mix week to week.
 */
export function challengesForWeek(
  weekStartDate: string,
  pool: readonly ChallengeDef[] = CHALLENGE_POOL
): ChallengeDef[] {
  const base = (weekIndex(weekStartDate) * CHALLENGES_PER_WEEK) % pool.length
  const count = Math.min(CHALLENGES_PER_WEEK, pool.length)
  return Array.from({ length: count }, (_, i) => pool[(base + i) % pool.length])
}

export interface WeekEvent {
  action: string
  category: string | null
  local_date: string
}

export function challengeProgress(def: ChallengeDef, weekEvents: readonly WeekEvent[]): number {
  const matching = weekEvents.filter(
    (e) => e.action === def.action && (def.category === undefined || e.category === def.category)
  )
  return def.distinctDays ? new Set(matching.map((e) => e.local_date)).size : matching.length
}

export function challengeDedupeKey(id: string, weekStartDate: string): string {
  return `challenge:${id}:${weekStartDate}`
}

// ─── Nicknames (leaderboard) ────────────────────────────────────────────────

/** Mirrors the CHECK constraint in migration 040. */
export const NICKNAME_RE = /^[A-Za-z0-9][A-Za-z0-9 _-]{1,18}[A-Za-z0-9]$/

/** Cannot be chosen: impersonation of the brand/expert, and the obvious abuse. */
const RESERVED_FRAGMENTS = [
  'admin', 'auntymel', 'aunty mel', 'aunty_mel', 'pamela', 'moderator', 'support', 'staff',
  'fuck', 'shit', 'cunt', 'bitch', 'nazi', 'rape', 'whore', 'slut', 'nigg', 'fagg',
]

export type NicknameProblem = 'format' | 'reserved'

export function checkNickname(raw: string): { ok: true; nickname: string } | { ok: false; problem: NicknameProblem } {
  const nickname = raw.trim().replace(/\s+/g, ' ')
  if (!NICKNAME_RE.test(nickname)) return { ok: false, problem: 'format' }
  const squashed = nickname.toLowerCase().replace(/[\s_-]+/g, '')
  const spaced = nickname.toLowerCase()
  if (RESERVED_FRAGMENTS.some((f) => squashed.includes(f.replace(/[\s_-]+/g, '')) || spaced.includes(f))) {
    return { ok: false, problem: 'reserved' }
  }
  return { ok: true, nickname }
}
