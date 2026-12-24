/**
 * Guards for two things that are easy to undo without noticing.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import path from 'path'
import { STEPS } from '@/lib/onboarding-config'

describe('onboarding safety and accessibility', () => {
  it('cannot be passed without answering the health question', () => {
    const step = STEPS.find((s) => s.kind === 'multi' && s.key === 'medical_flags')
    expect(step?.kind === 'multi' && step.minSelect).toBe(1)
    // "None of these" must exist, or a woman with no conditions is stuck.
    expect(step?.kind === 'multi' && step.choices.some((c) => c.exclusive)).toBe(true)
  })

  it('does not block pinch-zoom', () => {
    const layout = readFileSync(path.join(process.cwd(), 'src/app/layout.tsx'), 'utf8')
    expect(layout).not.toMatch(/maximumScale|userScalable/)
  })
})
