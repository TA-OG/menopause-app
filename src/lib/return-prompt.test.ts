import { describe, it, expect } from 'vitest'
import { EMPTY_SNAPSHOT, summarise, type Snapshot } from './gamification-summary'
import { returnPrompt } from './return-prompt'

const TODAY = '2026-12-10'
const s = (patch: Partial<Snapshot>) => summarise({ ...EMPTY_SNAPSHOT, ...patch }, TODAY)

describe('returnPrompt', () => {
  it('shows nothing to a brand-new account (no history to return from)', () => {
    expect(returnPrompt(s({}))).toBeNull()
  })

  it('day 2: one day of activity, from yesterday, nothing yet today', () => {
    expect(returnPrompt(s({ total_xp: 20, dates: ['2026-12-09'] }))).toBe('day2')
  })

  it('shows nothing once she has done something today', () => {
    expect(returnPrompt(s({ total_xp: 20, dates: ['2026-12-09', TODAY] }))).toBeNull()
    expect(returnPrompt(s({ total_xp: 20, dates: [TODAY] }))).toBeNull()
  })

  it('a longer streak that is still alive is not a "return": the hero handles it', () => {
    expect(returnPrompt(s({ dates: ['2026-12-08', '2026-12-09'] }))).toBeNull()
  })

  it('welcomes her back after any gap, short or long, the same way', () => {
    expect(returnPrompt(s({ dates: ['2026-12-07'] }))).toBe('back') // 2 days
    expect(returnPrompt(s({ dates: ['2026-09-01', '2026-09-02'] }))).toBe('back') // months
  })

  it('a rest day that covers yesterday counts as continuing, not returning', () => {
    // restDayToSpend writes a ledger row for the covered date; it joins `dates`.
    expect(returnPrompt(s({ dates: ['2026-12-07', '2026-12-08', '2026-12-09'] }))).toBeNull()
  })
})
