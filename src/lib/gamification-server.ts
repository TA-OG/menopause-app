/**
 * Gamification I/O — the only place XP is written.
 *
 * Every function takes a SERVICE-ROLE client (`admin`): xp_events has no
 * insert policy for users, so a browser can never mint XP. Callers (API routes)
 * are responsible for establishing that the action genuinely happened before
 * calling in — this module trusts nothing about the *user* but also cannot
 * verify the action itself.
 *
 * Nothing here may break the host action. A check-in that saved must report
 * success even if awarding XP failed; use safeRecordActivity() from existing
 * routes, which swallows and logs.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import {
  PLAN_TICK_DAILY_CAP_XP,
  REFERRAL_JOINED_LIFETIME_CAP,
  REFERRAL_SUBSCRIBED_LIFETIME_CAP,
  STREAK_MILESTONES,
  XP,
  XP_CATEGORIES,
  challengeDedupeKey,
  challengesForWeek,
  challengeProgress,
  checkNickname,
  computeStreak,
  earnedBadgeTiers,
  freezesAvailable,
  levelForXp,
  restDayToSpend,
  streakMilestoneXp,
  weekStart,
  type BadgeKey,
  type Tier,
  type XpAction,
  type XpCategory,
} from './gamification'
import {
  badgeStatsFrom,
  normaliseSnapshot,
  restDaysEarned,
  summarise,
  type GamificationSummary,
  type Snapshot,
} from './gamification-summary'
import { parseAvatar, type AvatarConfig } from './avatar'
import { recordEvent } from './monitoring'

// ─── Activities ─────────────────────────────────────────────────────────────

export type Activity =
  | { kind: 'daily_open' }
  | { kind: 'checkin' }
  | { kind: 'journal' }
  | { kind: 'article_complete'; slug: string }
  | { kind: 'plan_tick'; category: XpCategory; recId: string }
  | { kind: 'referral_joined'; referredId: string }
  | { kind: 'referral_subscribed'; referralId: string }

export interface AwardedEvent {
  action: XpAction
  category?: XpCategory | null
  xp: number
}

export interface ActivityResult {
  /** XP actually granted by this call (0 on a replay or a cap). */
  gained: number
  events: AwardedEvent[]
  totalXp: number
  level: number
  leveledUp: boolean
  streak: number
  restDayUsed: boolean
  newBadges: { key: BadgeKey; tier: Tier }[]
  completedChallenges: string[]
  milestones: number[]
}

// ─── Low-level ──────────────────────────────────────────────────────────────

interface AwardSpec {
  action: XpAction
  category?: XpCategory | null
  xp: number
  localDate: string
  dedupeKey: string
  dailyCap?: number
  lifetimeCap?: number
}

async function award(admin: SupabaseClient, userId: string, spec: AwardSpec): Promise<number> {
  const { data, error } = await admin.rpc('award_xp', {
    p_user: userId,
    p_action: spec.action,
    p_category: spec.category ?? null,
    p_xp: spec.xp,
    p_local_date: spec.localDate,
    p_dedupe_key: spec.dedupeKey,
    p_daily_cap: spec.dailyCap ?? null,
    p_lifetime_cap: spec.lifetimeCap ?? null,
  })
  if (error) throw new Error(`award_xp failed: ${error.message}`)
  return Number(data ?? 0)
}

export async function loadSnapshot(
  admin: SupabaseClient,
  userId: string,
  today: string
): Promise<Snapshot> {
  const { data, error } = await admin.rpc('gamification_snapshot', {
    p_user: userId,
    p_week_start: weekStart(today),
  })
  if (error) throw new Error(`gamification_snapshot failed: ${error.message}`)
  return normaliseSnapshot(data)
}

export async function loadSummary(
  admin: SupabaseClient,
  userId: string,
  today: string
): Promise<GamificationSummary> {
  return summarise(await loadSnapshot(admin, userId, today), today)
}

function primaryAward(activity: Activity, today: string): AwardSpec {
  switch (activity.kind) {
    case 'daily_open':
      return { action: 'daily_open', xp: XP.daily_open, localDate: today, dedupeKey: `open:${today}` }
    case 'checkin':
      return { action: 'checkin', xp: XP.checkin, localDate: today, dedupeKey: `checkin:${today}` }
    case 'journal':
      return { action: 'journal', xp: XP.journal, localDate: today, dedupeKey: `journal:${today}` }
    case 'article_complete':
      // Once per article for life — keyed on slug, which is shared by every
      // translation, so reading it in French and English cannot pay twice.
      return {
        action: 'article_complete',
        xp: XP.article_complete,
        localDate: today,
        dedupeKey: `article:${activity.slug}`,
      }
    case 'plan_tick':
      return {
        action: 'plan_tick',
        category: activity.category,
        xp: XP.plan_tick,
        localDate: today,
        // Un-ticking and re-ticking the same card the same day cannot pay twice.
        dedupeKey: `tick:${activity.recId}:${today}`,
        dailyCap: PLAN_TICK_DAILY_CAP_XP,
      }
    case 'referral_joined':
      return {
        action: 'referral_joined',
        xp: XP.referral_joined,
        localDate: today,
        dedupeKey: `refjoin:${activity.referredId}`,
        lifetimeCap: REFERRAL_JOINED_LIFETIME_CAP,
      }
    case 'referral_subscribed':
      return {
        action: 'referral_subscribed',
        xp: XP.referral_subscribed,
        localDate: today,
        dedupeKey: `refsub:${activity.referralId}`,
        lifetimeCap: REFERRAL_SUBSCRIBED_LIFETIME_CAP,
      }
  }
}

/** Does this activity count as "she showed up today" for the streak? */
function countsForStreak(activity: Activity): boolean {
  return activity.kind !== 'referral_joined' && activity.kind !== 'referral_subscribed'
}

// ─── Main entry point ───────────────────────────────────────────────────────

/**
 * Record one thing she did and apply every consequence: XP, the "Full Circle"
 * bonus, rest-day protection, streak milestones, weekly challenges, badges.
 * Idempotent end to end — replaying the same activity returns gained: 0.
 *
 * `today` is HER calendar day (see isPlausibleLocalDate); for server-side
 * events with no client (referrals) pass the UTC date.
 */
export async function recordActivity(
  admin: SupabaseClient,
  userId: string,
  activity: Activity,
  today: string
): Promise<ActivityResult> {
  const events: AwardedEvent[] = []
  const grant = async (spec: AwardSpec): Promise<number> => {
    const xp = await award(admin, userId, spec)
    if (xp > 0) events.push({ action: spec.action, category: spec.category ?? null, xp })
    return xp
  }

  const before = await loadSnapshot(admin, userId, today)
  const levelBefore = levelForXp(before.total_xp)
  let restDayUsed = false

  // A rest day covers a single missed day, and only when she is back today.
  if (countsForStreak(activity)) {
    const used = before.counts
      .filter((c) => c.action === 'freeze_used')
      .reduce((n, c) => n + c.n, 0)
    const available = freezesAvailable(restDaysEarned(before.milestone_keys), used)
    const cover = restDayToSpend(before.dates, [], today, available)
    if (cover) {
      // Worth 0 XP by design: the ledger row IS the rest day, and its
      // local_date joins the streak. Once written, yesterday is covered, so
      // restDayToSpend() cannot select it again.
      await award(admin, userId, {
        action: 'freeze_used',
        xp: 0,
        localDate: cover,
        dedupeKey: `freeze:${cover}`,
      })
      restDayUsed = true
    }
  }

  await grant(primaryAward(activity, today))

  // Full Circle: something ticked in every category today.
  if (activity.kind === 'plan_tick') {
    const { data: ticked } = await admin
      .from('plan_item_logs')
      .select('category')
      .eq('user_id', userId)
      .eq('log_date', today)
    const categories = new Set((ticked ?? []).map((r: { category: string }) => r.category))
    if (XP_CATEGORIES.every((c) => categories.has(c))) {
      await grant({
        action: 'full_circle',
        xp: XP.full_circle,
        localDate: today,
        dedupeKey: `full_circle:${today}`,
      })
    }
  }

  // Milestones and challenges are decided from the ledger AFTER the awards
  // above, so they see the activity that was just recorded.
  const mid = await loadSnapshot(admin, userId, today)
  const streakNow = computeStreak(mid.dates, [], today)
  const milestones: number[] = []

  if (countsForStreak(activity)) {
    for (const m of STREAK_MILESTONES) {
      if (m > streakNow.current) break
      if (mid.milestone_keys.includes(`streak:${m}`)) continue
      const xp = await grant({
        action: 'streak_milestone',
        xp: streakMilestoneXp(m),
        localDate: today,
        dedupeKey: `streak:${m}`,
      })
      if (xp > 0) milestones.push(m)
    }
  }

  const completedChallenges: string[] = []
  const weekFrom = weekStart(today)
  for (const def of challengesForWeek(weekFrom)) {
    const key = challengeDedupeKey(def.id, weekFrom)
    if (mid.week.some((e) => e.dedupe_key === key)) continue
    if (challengeProgress(def, mid.week) < def.target) continue
    const xp = await grant({
      action: 'challenge_complete',
      xp: def.xp,
      localDate: today,
      dedupeKey: key,
    })
    if (xp > 0) completedChallenges.push(def.id)
  }

  const after = await loadSnapshot(admin, userId, today)
  const afterStreak = computeStreak(after.dates, [], today)

  // Badges: recompute from the ledger, then record (and report) only the tiers
  // she did not already hold, so each one is celebrated exactly once.
  const wanted = earnedBadgeTiers(badgeStatsFrom(after, afterStreak.longest))
  const newBadges: { key: BadgeKey; tier: Tier }[] = []
  if (wanted.length > 0) {
    const { data: held } = await admin
      .from('user_badges')
      .select('badge_key, tier')
      .eq('user_id', userId)
    const heldSet = new Set(
      (held ?? []).map((b: { badge_key: string; tier: string }) => `${b.badge_key}:${b.tier}`)
    )
    const fresh = wanted.filter((b) => !heldSet.has(`${b.key}:${b.tier}`))
    if (fresh.length > 0) {
      const { data: inserted } = await admin
        .from('user_badges')
        .upsert(
          fresh.map((b) => ({ user_id: userId, badge_key: b.key, tier: b.tier })),
          { onConflict: 'user_id,badge_key,tier', ignoreDuplicates: true }
        )
        .select('badge_key, tier')
      // ignoreDuplicates returns only rows this call actually inserted, which
      // is what stops two concurrent requests both celebrating the same badge.
      for (const row of inserted ?? []) {
        newBadges.push({ key: row.badge_key as BadgeKey, tier: row.tier as Tier })
      }
    }
  }

  return {
    gained: events.reduce((n, e) => n + e.xp, 0),
    events,
    totalXp: after.total_xp,
    level: levelForXp(after.total_xp),
    leveledUp: levelForXp(after.total_xp) > levelBefore,
    streak: afterStreak.current,
    restDayUsed,
    newBadges,
    completedChallenges,
    milestones,
  }
}

/**
 * recordActivity for routes whose main job is something else (saving a
 * check-in, a journal entry, a referral). Never throws: a gamification failure
 * must not turn a successful save into an error. Returns null on failure.
 */
export async function safeRecordActivity(
  admin: SupabaseClient,
  userId: string,
  activity: Activity,
  today: string,
  route: string
): Promise<ActivityResult | null> {
  try {
    return await recordActivity(admin, userId, activity, today)
  } catch (err) {
    await recordEvent({
      type: 'error',
      level: 'warning',
      route,
      method: 'POST',
      message: `gamification: ${err instanceof Error ? err.message : String(err)}`,
      userId,
    })
    return null
  }
}

// ─── Plan tracker ───────────────────────────────────────────────────────────

export async function loadTicksForDate(
  supabase: SupabaseClient,
  userId: string,
  date: string
): Promise<Set<string>> {
  const { data } = await supabase
    .from('plan_item_logs')
    .select('rec_id')
    .eq('user_id', userId)
    .eq('log_date', date)
  return new Set((data ?? []).map((r: { rec_id: string }) => r.rec_id))
}

// ─── Leaderboard ────────────────────────────────────────────────────────────

export interface LeaderboardRow {
  rank: number
  nickname: string
  xp: number
  isMe: boolean
}

/** `supabase` must be the USER's client: the SQL function reads auth.uid(). */
export async function loadLeaderboard(
  supabase: SupabaseClient,
  scope: 'week' | 'all',
  today: string,
  limit = 20
): Promise<LeaderboardRow[]> {
  const { data, error } = await supabase.rpc('gamification_leaderboard', {
    p_scope: scope,
    p_week_start: weekStart(today),
    p_limit: limit,
  })
  if (error) throw new Error(`gamification_leaderboard failed: ${error.message}`)
  return (data ?? []).map(
    (r: { rank: number | string; nickname: string; xp: number | string; is_me: boolean }) => ({
      rank: Number(r.rank),
      nickname: r.nickname,
      xp: Number(r.xp),
      isMe: r.is_me,
    })
  )
}

export interface LeaderboardSettings {
  optIn: boolean
  nickname: string | null
}

export async function loadLeaderboardSettings(
  supabase: SupabaseClient,
  userId: string
): Promise<LeaderboardSettings> {
  const { data } = await supabase
    .from('gamification_profiles')
    .select('leaderboard_opt_in, nickname')
    .eq('user_id', userId)
    .maybeSingle()
  return { optIn: data?.leaderboard_opt_in ?? false, nickname: data?.nickname ?? null }
}

// ─── Avatar ─────────────────────────────────────────────────────────────────

/** Her saved avatar, or the default. Anything unrecognised falls back per field. */
export async function loadAvatar(
  supabase: SupabaseClient,
  userId: string
): Promise<AvatarConfig> {
  const { data } = await supabase
    .from('gamification_profiles')
    .select('avatar')
    .eq('user_id', userId)
    .maybeSingle()
  return parseAvatar(data?.avatar)
}

export async function saveAvatar(
  admin: SupabaseClient,
  userId: string,
  avatar: AvatarConfig
): Promise<void> {
  // Only user_id and avatar are written, so an upsert never disturbs her
  // nickname or leaderboard choice.
  const { error } = await admin
    .from('gamification_profiles')
    .upsert({ user_id: userId, avatar }, { onConflict: 'user_id' })
  if (error) throw new Error(`saveAvatar failed: ${error.message}`)
}

export type SaveSettingsResult =
  | { ok: true; settings: LeaderboardSettings }
  | { ok: false; error: 'format' | 'reserved' | 'taken' | 'nickname_required' }

export async function saveLeaderboardSettings(
  admin: SupabaseClient,
  userId: string,
  input: { optIn: boolean; nickname: string | null }
): Promise<SaveSettingsResult> {
  let nickname: string | null = null
  const raw = input.nickname?.trim() ?? ''

  if (raw !== '') {
    const checked = checkNickname(raw)
    if (!checked.ok) return { ok: false, error: checked.problem }
    nickname = checked.nickname
  } else if (input.optIn) {
    return { ok: false, error: 'nickname_required' }
  }

  const { error } = await admin
    .from('gamification_profiles')
    .upsert(
      { user_id: userId, nickname, leaderboard_opt_in: input.optIn },
      { onConflict: 'user_id' }
    )

  if (error) {
    // 23505: another woman already has this nickname (case-insensitively).
    if (error.code === '23505') return { ok: false, error: 'taken' }
    throw new Error(`saveLeaderboardSettings failed: ${error.message}`)
  }
  return { ok: true, settings: { optIn: input.optIn, nickname } }
}
