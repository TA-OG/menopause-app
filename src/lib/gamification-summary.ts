/**
 * Turns the raw ledger snapshot (gamification_snapshot(), migration 040) into
 * everything the UI shows. Pure — no I/O — so it is tested without a database.
 */

import {
  FREEZE_MILESTONES,
  challengeProgress,
  challengesForWeek,
  computeStreak,
  earnedBadgeTiers,
  freezesAvailable,
  isXpCategory,
  levelProgress,
  badgeStatuses,
  weekStart,
  type BadgeStats,
  type BadgeStatus,
  type ChallengeDef,
  type LevelProgress,
  type StreakState,
  type XpCategory,
  type WeekEvent,
} from './gamification'

export interface SnapshotCount {
  action: string
  category: string | null
  n: number
}

export interface SnapshotWeekEvent extends WeekEvent {
  dedupe_key: string
}

export interface Snapshot {
  total_xp: number
  week_xp: number
  /** XP from ticking plan cards, per category (diet/lifestyle/mindset). */
  category_xp: { category: string; xp: number }[]
  /** Every distinct local_date with any ledger row, rest days included. */
  dates: string[]
  counts: SnapshotCount[]
  milestone_keys: string[]
  week: SnapshotWeekEvent[]
}

export const EMPTY_SNAPSHOT: Snapshot = {
  total_xp: 0,
  week_xp: 0,
  category_xp: [],
  dates: [],
  counts: [],
  milestone_keys: [],
  week: [],
}

/** Defensive: the RPC returns JSON, and a missing key must not crash a page. */
export function normaliseSnapshot(raw: unknown): Snapshot {
  const r = (raw ?? {}) as Partial<Snapshot>
  return {
    total_xp: Number(r.total_xp ?? 0),
    week_xp: Number(r.week_xp ?? 0),
    category_xp: Array.isArray(r.category_xp)
      ? r.category_xp.map((c) => ({ category: c.category, xp: Number(c.xp) }))
      : [],
    dates: Array.isArray(r.dates) ? r.dates : [],
    counts: Array.isArray(r.counts)
      ? r.counts.map((c) => ({ ...c, n: Number(c.n) }))
      : [],
    milestone_keys: Array.isArray(r.milestone_keys) ? r.milestone_keys : [],
    week: Array.isArray(r.week) ? r.week : [],
  }
}

function countOf(counts: readonly SnapshotCount[], action: string, category?: string): number {
  return counts
    .filter((c) => c.action === action && (category === undefined || c.category === category))
    .reduce((sum, c) => sum + c.n, 0)
}

/** Rest days earned: one per freeze-granting milestone that has paid out. */
export function restDaysEarned(milestoneKeys: readonly string[]): number {
  return milestoneKeys.filter((key) => {
    const days = Number(key.split(':')[1])
    return FREEZE_MILESTONES.includes(days)
  }).length
}

export function badgeStatsFrom(snapshot: Snapshot, longestStreak: number): BadgeStats {
  const { counts } = snapshot
  return {
    longestStreak,
    checkins: countOf(counts, 'checkin'),
    diet: countOf(counts, 'plan_tick', 'diet'),
    lifestyle: countOf(counts, 'plan_tick', 'lifestyle'),
    mindset: countOf(counts, 'plan_tick', 'mindset'),
    fullCircleDays: countOf(counts, 'full_circle'),
    articles: countOf(counts, 'article_complete'),
    challenges: countOf(counts, 'challenge_complete'),
    referralsSubscribed: countOf(counts, 'referral_subscribed'),
  }
}

export interface ChallengeStatus {
  def: ChallengeDef
  progress: number
  done: boolean
}

export interface GamificationSummary {
  /** Nutras (diet), Vitality points (lifestyle), Aura points (mindset). */
  points: Record<XpCategory, number>
  /** Stars gathered on her avatar accessory: one per badge tier earned. */
  stars: number
  totalXp: number
  weekXp: number
  level: LevelProgress
  streak: StreakState
  restDays: number
  stats: BadgeStats
  badges: BadgeStatus[]
  weekStart: string
  challenges: ChallengeStatus[]
}

export function summarise(snapshot: Snapshot, today: string): GamificationSummary {
  const streak = computeStreak(snapshot.dates, [], today)
  const used = countOf(snapshot.counts, 'freeze_used')
  const stats = badgeStatsFrom(snapshot, streak.longest)
  const start = weekStart(today)

  const points: Record<XpCategory, number> = { diet: 0, lifestyle: 0, mindset: 0 }
  for (const row of snapshot.category_xp) {
    if (isXpCategory(row.category)) points[row.category] += row.xp
  }

  return {
    points,
    stars: earnedBadgeTiers(stats).length,
    totalXp: snapshot.total_xp,
    weekXp: snapshot.week_xp,
    level: levelProgress(snapshot.total_xp),
    streak,
    restDays: freezesAvailable(restDaysEarned(snapshot.milestone_keys), used),
    stats,
    badges: badgeStatuses(stats),
    weekStart: start,
    challenges: challengesForWeek(start).map((def) => {
      const progress = challengeProgress(def, snapshot.week)
      return { def, progress, done: progress >= def.target }
    }),
  }
}
