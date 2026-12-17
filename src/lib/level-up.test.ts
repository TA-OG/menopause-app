import { describe, it, expect } from 'vitest'
import { levelUpMoment } from './level-up'

describe('levelUpMoment', () => {
  it('level 2 is a number, not a new title', () => {
    expect(levelUpMoment(2)).toEqual({ level: 2, title: 'sprout', titleChanged: false })
  })

  it('announces the title at each boundary and only there', () => {
    const changed = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
      .filter((l) => levelUpMoment(l).titleChanged)
    expect(changed).toEqual([3, 6, 10]) // bloom, radiant, luminary
  })

  it('names the title she now holds', () => {
    expect(levelUpMoment(3).title).toBe('bloom')
    expect(levelUpMoment(6).title).toBe('radiant')
    expect(levelUpMoment(10).title).toBe('luminary')
  })

  it('never celebrates below level 2, whatever it is handed', () => {
    expect(levelUpMoment(0).level).toBe(2)
    expect(levelUpMoment(-5).level).toBe(2)
    expect(levelUpMoment(2.9).level).toBe(2)
  })
})
