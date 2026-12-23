import { describe, it, expect } from 'vitest'
import {
  addDays,
  weekStart,
  isPlausibleLocalDate,
  levelForXp,
  xpForLevel,
  levelProgress,
  computeStreak,
  restDayToSpend,
  freezesAvailable,
  crossedMilestones,
  tierForCount,
  badgeStatuses,
  earnedBadgeTiers,
  challengesForWeek,
  challengeProgress,
  CHALLENGE_POOL,
  XP_CATEGORIES,
  isXpCategory,
  checkNickname,
  type BadgeStats,
} from './gamification'

describe('dates', () => {
  it('adds days across month, year and leap-day boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('finds the Monday of the week for every weekday', () => {
    // 2026-11-30 is a Monday.
    expect(weekStart('2026-11-30')).toBe('2026-11-30')
    expect(weekStart('2026-12-01')).toBe('2026-11-30')
    expect(weekStart('2026-12-06')).toBe('2026-11-30') // Sunday
    expect(weekStart('2026-12-07')).toBe('2026-12-07')
  })

  it('rejects impossible and malformed dates instead of rolling them over', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow()
    expect(isPlausibleLocalDate('2026-02-30', new Date('2026-12-01T12:00:00Z'))).toBe(false)
    expect(isPlausibleLocalDate('yesterday', new Date())).toBe(false)
    expect(isPlausibleLocalDate(undefined, new Date())).toBe(false)
  })

  it('accepts only UTC today ±1 so a year of check-ins cannot be back-dated', () => {
    const now = new Date('2026-12-01T12:00:00Z')
    expect(isPlausibleLocalDate('2026-11-30', now)).toBe(true)
    expect(isPlausibleLocalDate('2026-12-01', now)).toBe(true)
    expect(isPlausibleLocalDate('2026-12-02', now)).toBe(true)
    expect(isPlausibleLocalDate('2026-11-29', now)).toBe(false)
    expect(isPlausibleLocalDate('2026-12-03', now)).toBe(false)
  })
})

describe('levels', () => {
  it('starts at level 1 and rises on a square-law curve', () => {
    expect(levelForXp(0)).toBe(1)
    expect(levelForXp(39)).toBe(1)
    expect(levelForXp(40)).toBe(2)
    expect(levelForXp(159)).toBe(2)
    expect(levelForXp(160)).toBe(3)
  })

  it('xpForLevel is the inverse of levelForXp at every boundary', () => {
    for (let level = 1; level <= 30; level++) {
      expect(levelForXp(xpForLevel(level))).toBe(level)
      if (level > 1) expect(levelForXp(xpForLevel(level) - 1)).toBe(level - 1)
    }
  })

  it('reports progress inside the current level', () => {
    const p = levelProgress(100) // level 2 spans 40..160
    expect(p.level).toBe(2)
    expect(p.xpIntoLevel).toBe(60)
    expect(p.xpForNext).toBe(120)
    expect(p.fraction).toBeCloseTo(0.5)
  })

  it('never returns a negative or NaN level for bad input', () => {
    expect(levelForXp(-50)).toBe(1)
    expect(levelProgress(-50).fraction).toBe(0)
  })
})

describe('streaks', () => {
  const today = '2026-12-10'

  it('is zero with no activity', () => {
    expect(computeStreak([], [], today)).toEqual({
      current: 0, longest: 0, activeToday: false, atRisk: false,
    })
  })

  it('counts consecutive days ending today', () => {
    const s = computeStreak(['2026-12-08', '2026-12-09', '2026-12-10'], [], today)
    expect(s.current).toBe(3)
    expect(s.activeToday).toBe(true)
    expect(s.atRisk).toBe(false)
  })

  it('keeps the streak alive, but at risk, when today has no activity yet', () => {
    const s = computeStreak(['2026-12-08', '2026-12-09'], [], today)
    expect(s.current).toBe(2)
    expect(s.activeToday).toBe(false)
    expect(s.atRisk).toBe(true)
  })

  it('breaks after a missed day', () => {
    const s = computeStreak(['2026-12-05', '2026-12-06', '2026-12-08'], [], today)
    expect(s.current).toBe(0)
    expect(s.longest).toBe(2)
  })

  it('bridges one missed day with a rest day', () => {
    const s = computeStreak(['2026-12-07', '2026-12-09', '2026-12-10'], ['2026-12-08'], today)
    expect(s.current).toBe(4)
  })

  it('counts duplicate dates once', () => {
    const s = computeStreak(['2026-12-10', '2026-12-10', '2026-12-10'], [], today)
    expect(s.current).toBe(1)
  })

  it('tracks the longest run independent of the current one', () => {
    const run = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05']
    const s = computeStreak([...run, '2026-12-10'], [], today)
    expect(s.longest).toBe(5)
    expect(s.current).toBe(1)
  })

  it('survives a month boundary and a DST-changing weekend', () => {
    const s = computeStreak(['2026-10-24', '2026-10-25', '2026-10-26', '2026-10-27'], [], '2026-10-27')
    expect(s.current).toBe(4)
  })
})

describe('rest days', () => {
  const today = '2026-12-10'

  it('spends one to cover exactly yesterday', () => {
    expect(restDayToSpend(['2026-12-08'], [], today, 1)).toBe('2026-12-09')
  })

  it('does nothing without one in hand', () => {
    expect(restDayToSpend(['2026-12-08'], [], today, 0)).toBeNull()
  })

  it('does nothing when yesterday is already covered', () => {
    expect(restDayToSpend(['2026-12-09'], [], today, 2)).toBeNull()
  })

  it('does not paper over a gap of two or more days', () => {
    expect(restDayToSpend(['2026-12-07'], [], today, 2)).toBeNull()
  })

  it('does not spend one when there is no streak to protect', () => {
    expect(restDayToSpend([], [], today, 2)).toBeNull()
  })

  it('caps rest days held and never goes negative', () => {
    expect(freezesAvailable(5, 0)).toBe(2)
    expect(freezesAvailable(1, 3)).toBe(0)
    expect(freezesAvailable(2, 1)).toBe(1)
  })
})

describe('streak milestones', () => {
  it('reports only the milestones newly crossed', () => {
    expect(crossedMilestones(0, 1)).toEqual([])
    expect(crossedMilestones(2, 3)).toEqual([3])
    expect(crossedMilestones(6, 7)).toEqual([7])
    expect(crossedMilestones(7, 7)).toEqual([])
    expect(crossedMilestones(0, 8)).toEqual([3, 7])
  })
})

describe('badges', () => {
  const none: BadgeStats = {
    longestStreak: 0, checkins: 0, diet: 0, lifestyle: 0, mindset: 0,
    fullCircleDays: 0, articles: 0, challenges: 0, referralsSubscribed: 0,
  }

  it('maps a count to the highest tier reached', () => {
    const t = [5, 25, 100, 365] as const
    expect(tierForCount(t, 4)).toBeNull()
    expect(tierForCount(t, 5)).toBe('bronze')
    expect(tierForCount(t, 24)).toBe('bronze')
    expect(tierForCount(t, 25)).toBe('silver')
    expect(tierForCount(t, 100)).toBe('gold')
    expect(tierForCount(t, 365)).toBe('platinum')
    expect(tierForCount(t, 10_000)).toBe('platinum')
  })

  it('earns nothing from nothing', () => {
    expect(earnedBadgeTiers(none)).toEqual([])
  })

  it('records every tier beneath the top one so none is skipped', () => {
    const tiers = earnedBadgeTiers({ ...none, checkins: 100 })
      .filter((b) => b.key === 'checkins')
      .map((b) => b.tier)
    expect(tiers).toEqual(['bronze', 'silver', 'gold'])
  })

  it('names the next tier and what it needs', () => {
    const status = badgeStatuses({ ...none, longestStreak: 7 })
      .find((s) => s.def.key === 'streak')!
    expect(status.tier).toBe('silver')
    expect(status.next).toEqual({ tier: 'gold', needed: 30 })
  })

  it('has no next tier at platinum', () => {
    const status = badgeStatuses({ ...none, longestStreak: 100 }).find((s) => s.def.key === 'streak')!
    expect(status.tier).toBe('platinum')
    expect(status.next).toBeNull()
  })
})

describe('supplement safety', () => {
  it('can never earn XP: not an XP category and not a challenge target', () => {
    expect(XP_CATEGORIES).not.toContain('supplement')
    expect(isXpCategory('supplement')).toBe(false)
    expect(isXpCategory('diet')).toBe(true)
    for (const c of CHALLENGE_POOL) {
      expect(c.category as string | undefined).not.toBe('supplement')
      expect(c.id).not.toMatch(/suppl/i)
    }
  })
})

describe('weekly challenges', () => {
  it('serves the same three every time for a given week', () => {
    const a = challengesForWeek('2026-11-30')
    const b = challengesForWeek('2026-11-30')
    expect(a).toHaveLength(3)
    expect(a.map((c) => c.id)).toEqual(b.map((c) => c.id))
  })

  it('never repeats a challenge within one week', () => {
    for (let w = 0; w < 60; w++) {
      const ids = challengesForWeek(addDays('2026-01-05', w * 7)).map((c) => c.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('rotates through the whole pool over time', () => {
    const seen = new Set<string>()
    for (let w = 0; w < 30; w++) {
      challengesForWeek(addDays('2026-01-05', w * 7)).forEach((c) => seen.add(c.id))
    }
    expect(seen.size).toBe(CHALLENGE_POOL.length)
  })

  it('has unique challenge ids', () => {
    const ids = CHALLENGE_POOL.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  const events = [
    { action: 'plan_tick', category: 'diet', local_date: '2026-12-01' },
    { action: 'plan_tick', category: 'diet', local_date: '2026-12-01' },
    { action: 'plan_tick', category: 'diet', local_date: '2026-12-02' },
    { action: 'plan_tick', category: 'mindset', local_date: '2026-12-02' },
    { action: 'checkin', category: null, local_date: '2026-12-01' },
  ]

  it('counts raw events for a count challenge, only in its category', () => {
    const diet10 = CHALLENGE_POOL.find((c) => c.id === 'diet_10')!
    expect(challengeProgress(diet10, events)).toBe(3)
  })

  it('counts distinct days for a days challenge', () => {
    const dietDays = CHALLENGE_POOL.find((c) => c.id === 'diet_days_5')!
    expect(challengeProgress(dietDays, events)).toBe(2)
  })

  it('is zero when nothing matches', () => {
    const read = CHALLENGE_POOL.find((c) => c.id === 'read_1')!
    expect(challengeProgress(read, events)).toBe(0)
  })
})

describe('nicknames', () => {
  it('accepts ordinary nicknames and tidies whitespace', () => {
    expect(checkNickname('  Rose  Garden ')).toEqual({ ok: true, nickname: 'Rose Garden' })
    expect(checkNickname('Sunny_day-7')).toEqual({ ok: true, nickname: 'Sunny_day-7' })
  })

  it('rejects the wrong shape', () => {
    for (const bad of ['', 'ab', 'a'.repeat(21), '-lead', 'trail-', 'emoji🙂name', 'a<b>c', 'x y!z']) {
      expect(checkNickname(bad), bad).toEqual({ ok: false, problem: 'format' })
    }
  })

  it('refuses impersonation and abuse, including spacing tricks', () => {
    for (const bad of ['Pamela', 'Aunty Mel', 'auntymel_fan', 'A d m i n', 'Admin_01', 'the-moderator', 'fuck-off']) {
      const result = checkNickname(bad)
      expect(result.ok, bad).toBe(false)
    }
  })
})
