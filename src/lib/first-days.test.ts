import { describe, it, expect } from 'vitest'
import { EMPTY_SNAPSHOT, summarise, type Snapshot } from './gamification-summary'
import { firstDays, nextLevelNudge, showFirstDays } from './first-days'

const TODAY = '2026-12-10'

function summary(patch: Partial<Snapshot> = {}) {
  return summarise({ ...EMPTY_SNAPSHOT, ...patch }, TODAY)
}

describe('firstDays', () => {
  it('starts at 1 of 4: the intake is already done, and that is true', () => {
    const f = firstDays(summary())
    expect(f.doneCount).toBe(1)
    expect(f.total).toBe(4)
    expect(f.fraction).toBe(0.25)
    expect(f.steps[0]).toMatchObject({ id: 'intake', done: true, href: null })
  })

  it('leads with the check-in, because that is the first thing she can do', () => {
    expect(firstDays(summary()).next?.id).toBe('checkin')
  })

  it('ticks the check-in once she has logged one', () => {
    const f = firstDays(summary({ counts: [{ action: 'checkin', category: null, n: 1 }] }))
    expect(f.steps.find((s) => s.id === 'checkin')?.done).toBe(true)
    expect(f.next?.id).toBe('try')
  })

  it('counts diet, lifestyle and mindset ticks as "try one thing"', () => {
    for (const category of ['diet', 'lifestyle', 'mindset']) {
      const f = firstDays(summary({ category_xp: [{ category, xp: 5 }] }))
      expect(f.steps.find((s) => s.id === 'try')?.done).toBe(true)
    }
  })

  it('never counts a supplement as trying something', () => {
    // 'supplement' is not an XP category (no points for supplements, ever), so
    // even a malformed ledger row must not complete the step.
    const f = firstDays(summary({ category_xp: [{ category: 'supplement', xp: 50 }] }))
    expect(f.steps.find((s) => s.id === 'try')?.done).toBe(false)
  })

  it('is complete when every step is done', () => {
    const f = firstDays(
      summary({
        counts: [
          { action: 'checkin', category: null, n: 1 },
          { action: 'article_complete', category: null, n: 1 },
        ],
        category_xp: [{ category: 'mindset', xp: 5 }],
      })
    )
    expect(f.complete).toBe(true)
    expect(f.next).toBeNull()
  })

  it('points every actionable step somewhere, and only the intake nowhere', () => {
    for (const s of firstDays(summary()).steps) {
      if (s.id === 'intake') expect(s.href).toBeNull()
      else expect(s.href).toMatch(/^\//)
    }
  })
})

describe('showFirstDays', () => {
  it('shows for a brand-new account', () => {
    expect(showFirstDays(summary())).toBe(true)
  })

  it('retires once everything is done', () => {
    const done = summary({
      counts: [
        { action: 'checkin', category: null, n: 1 },
        { action: 'article_complete', category: null, n: 1 },
      ],
      category_xp: [{ category: 'diet', xp: 5 }],
    })
    expect(showFirstDays(done)).toBe(false)
  })

  it('retires at level 3 even if a step was skipped: scaffold, not a nag', () => {
    expect(showFirstDays(summary({ total_xp: 160 }))).toBe(false) // level 3 starts at 160
    expect(showFirstDays(summary({ total_xp: 159 }))).toBe(true)
  })
})

describe('nextLevelNudge', () => {
  it('level 2 is 40 XP away for a new account', () => {
    expect(nextLevelNudge(summary())).toEqual({ xpToNext: 40, nextLevel: 2 })
  })

  it('counts down as she earns', () => {
    expect(nextLevelNudge(summary({ total_xp: 15 }))).toEqual({ xpToNext: 25, nextLevel: 2 })
  })

  it('rolls to the next level at the boundary', () => {
    expect(nextLevelNudge(summary({ total_xp: 40 }))).toEqual({ xpToNext: 120, nextLevel: 3 })
  })
})
