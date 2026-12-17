/**
 * "Start here" never leads with a supplement — for any plan the real content
 * can produce — while the supplement is still in the plan the reader can open.
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { buildPlan, matchFrameworks, buildSubstanceIndex } from './wellness-engine'
import { deriveUserSignals } from './user-signals'
import { loadFrameworks } from './load-frameworks'
import { loadSubstanceRegistry } from './substance-registry'
import { selectStartHere } from './start-here'
import type { WellnessFramework, SubstanceEntry, OnboardingAnswer } from '@/types/database'

let frameworks: WellnessFramework[]
let substances: SubstanceEntry[]

beforeAll(async () => {
  frameworks = await loadFrameworks()
  substances = loadSubstanceRegistry()
  buildSubstanceIndex(substances)
})

const answer = (key: string, value: string, i: number): OnboardingAnswer => ({
  id: `a${i}`, user_id: 'u', question_key: key, answer_value: value, answered_at: '',
})

const SEVERE: OnboardingAnswer[] = [
  answer('menopause_stage', 'postmenopause', 0),
  ...['hot_flashes', 'sleep_problems', 'joint_pain', 'skin_changes', 'anxiety'].map(
    (s, i) => answer('symptoms', s, i + 1)
  ),
  answer('primary_symptom', 'joint_pain', 20),
  answer('symptom_severity', 'severe', 21),
]

function planFor(answers: OnboardingAnswer[]) {
  const signals = deriveUserSignals(answers, {})
  const matched = matchFrameworks(answers, frameworks)
  return { signals, plan: buildPlan(matched, {}, signals.primary_symptom, substances, signals) }
}

describe('selectStartHere', () => {
  it('the fixture really does contain supplements (so the test can fail)', () => {
    expect(planFor(SEVERE).plan.supplement_suggestions.length).toBeGreaterThan(0)
  })

  it('never returns a supplement, whatever the limit', () => {
    const { plan, signals } = planFor(SEVERE)
    const supplementIds = new Set(plan.supplement_suggestions.map((r) => r.id))
    for (const limit of [1, 3, 5, 20, 200]) {
      for (const rec of selectStartHere(plan, signals, limit)) {
        expect(supplementIds.has(rec.id), `"${rec.id}" is a supplement in Start here`).toBe(false)
        expect(rec.category).not.toBe('supplement')
      }
    }
  })

  it('still fills the list from diet, lifestyle and mindset', () => {
    const { plan, signals } = planFor(SEVERE)
    expect(selectStartHere(plan, signals, 3)).toHaveLength(3)
  })

  it('leaves the plan itself untouched: the supplements are still there to open', () => {
    const { plan, signals } = planFor(SEVERE)
    const before = plan.supplement_suggestions.length
    selectStartHere(plan, signals, 3)
    expect(plan.supplement_suggestions).toHaveLength(before)
    for (const s of plan.supplement_suggestions) expect(s.disclaimer?.trim()).toBeTruthy()
  })
})
