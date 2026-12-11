import { describe, it, expect } from 'vitest'
import {
  EMPTY_SNAPSHOT,
  normaliseSnapshot,
  restDaysEarned,
  summarise,
  type Snapshot,
} from './gamification-summary'
import { challengesForWeek } from './gamification'

const TODAY = '2026-12-10' // a Thursday; its week starts 2026-12-07

describe('normaliseSnapshot', () => {
  it('survives null, partial and malformed RPC output', () => {
    expect(normaliseSnapshot(null)).toEqual(EMPTY_SNAPSHOT)
    expect(normaliseSnapshot({})).toEqual(EMPTY_SNAPSHOT)
    expect(normaliseSnapshot({ dates: 'nope', counts: 7 })).toEqual(EMPTY_SNAPSHOT)
  })

  it('coerces numeric strings (bigint columns arrive as strings in some drivers)', () => {
    const s = normaliseSnapshot({
      total_xp: '120',
      counts: [{ action: 'checkin', category: null, n: '4' }],
    })
    expect(s.total_xp).toBe(120)
    expect(s.counts[0].n).toBe(4)
  })
})

describe('restDaysEarned', () => {
  it('counts only freeze-granting milestones', () => {
    expect(restDaysEarned(['streak:3', 'streak:14'])).toBe(0)
    expect(restDaysEarned(['streak:3', 'streak:7'])).toBe(1)
    expect(restDaysEarned(['streak:7', 'streak:30', 'streak:100'])).toBe(3)
  })
})

describe('summarise', () => {
  const base: Snapshot = {
    ...EMPTY_SNAPSHOT,
    total_xp: 100,
    week_xp: 40,
    dates: ['2026-12-08', '2026-12-09', '2026-12-10'],
    counts: [
      { action: 'checkin', category: null, n: 5 },
      { action: 'plan_tick', category: 'diet', n: 12 },
      { action: 'plan_tick', category: 'mindset', n: 3 },
      { action: 'article_complete', category: null, n: 1 },
      { action: 'freeze_used', category: null, n: 1 },
    ],
    milestone_keys: ['streak:3', 'streak:7'],
    week: [
      { action: 'checkin', category: null, local_date: '2026-12-08', dedupe_key: 'checkin:2026-12-08' },
      { action: 'checkin', category: null, local_date: '2026-12-09', dedupe_key: 'checkin:2026-12-09' },
    ],
  }

  it('derives level, streak and week from the ledger', () => {
    const s = summarise(base, TODAY)
    expect(s.level.level).toBe(2)
    expect(s.streak.current).toBe(3)
    expect(s.weekStart).toBe('2026-12-07')
    expect(s.weekXp).toBe(40)
  })

  it('feeds badge stats from the right counters', () => {
    const { stats } = summarise(base, TODAY)
    expect(stats.checkins).toBe(5)
    expect(stats.diet).toBe(12)
    expect(stats.mindset).toBe(3)
    expect(stats.lifestyle).toBe(0)
    expect(stats.articles).toBe(1)
    expect(stats.longestStreak).toBe(3)
  })

  it('subtracts spent rest days from earned ones', () => {
    // earned 1 (streak:7), used 1.
    expect(summarise(base, TODAY).restDays).toBe(0)
    expect(summarise({ ...base, counts: base.counts.filter((c) => c.action !== 'freeze_used') }, TODAY).restDays).toBe(1)
  })

  it('reports exactly this week\'s three challenges with progress', () => {
    const s = summarise(base, TODAY)
    expect(s.challenges.map((c) => c.def.id)).toEqual(
      challengesForWeek('2026-12-07').map((c) => c.id)
    )
    expect(s.challenges).toHaveLength(3)
    for (const c of s.challenges) expect(c.done).toBe(c.progress >= c.def.target)
  })

  it('is safe for a brand-new user', () => {
    const s = summarise(EMPTY_SNAPSHOT, TODAY)
    expect(s.level.level).toBe(1)
    expect(s.streak.current).toBe(0)
    expect(s.badges.every((b) => b.tier === null)).toBe(true)
  })
})
