/**
 * The tracker and leaderboard control as rendered, in every locale: nothing
 * falls back to a raw message key, supplements are explained but never
 * tickable, and the leaderboard states what it shares before she can join.
 */

import { describe, it, expect, vi } from 'vitest'
import { createElement, type ComponentProps, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import en from '../../../messages/en.json'
import fr from '../../../messages/fr.json'
import es from '../../../messages/es.json'
import de from '../../../messages/de.json'
import pt from '../../../messages/pt.json'
import PlanTracker from './PlanTracker'
import LeaderboardSettings from './LeaderboardSettings'
import { BADGES, CHALLENGE_POOL, TIERS } from '@/lib/gamification'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

const IntlProvider = NextIntlClientProvider as unknown as ComponentType<
  Omit<ComponentProps<typeof NextIntlClientProvider>, 'children'>
>

const groups = {
  diet: [{ id: 'd1', title: 'Add a portion of oily fish' }],
  lifestyle: [{ id: 'l1', title: 'Take a 20 minute walk' }],
  mindset: [],
}

const points = { diet: 35, lifestyle: 10, mindset: 0 }

const locales = { en, fr, es, de, pt }

function render(locale: string, messages: (typeof en), node: ReturnType<typeof createElement>) {
  return renderToStaticMarkup(
    createElement(IntlProvider, { locale, messages, timeZone: 'Europe/London' }, node)
  )
}

describe('PlanTracker', () => {
  for (const [locale, messages] of Object.entries(locales)) {
    it(`${locale}: shows plan cards, the supplement note, no supplement controls`, () => {
      const html = render(
        locale, messages as typeof en,
        createElement(PlanTracker, { today: '2026-12-01', groups, initialDone: ['d1'], points })
      )
      expect(html).toContain('Add a portion of oily fish')
      expect(html).toContain('Take a 20 minute walk')
      expect(html).toContain(messages.Gamification.supplementNote.replace(/'/g, '&#x27;'))
      // Only the two cards that exist are tickable; supplements never are.
      expect(html.match(/type="checkbox"/g)).toHaveLength(2)
      expect(html.match(/checked=""/g)).toHaveLength(1)
      // An empty category gets no group at all.
      expect(html).not.toContain(messages.Gamification.categories.mindset)
      // Each currency is named in her language and carries her running total.
      expect(html).toContain(messages.Gamification.pointsCount.diet.replace('{count}', '35'))
      expect(html).toContain(messages.Gamification.pointsCount.lifestyle.replace('{count}', '10'))
      // No raw key leaked.
      expect(html).not.toContain('Gamification.')
    })
  }

  it('shows three cards per group, plus any already ticked, and folds the rest', () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ id: `d${i}`, title: `Card ${i}` }))
    const html = render(
      'en', en,
      createElement(PlanTracker, {
        today: '2026-12-01', groups: { diet: many, lifestyle: [], mindset: [] }, initialDone: ['d6'], points,
      })
    )
    // Cards 3, 4, 5 and 7 are folded; 0-2 and the ticked card 6 are not.
    expect(html.match(/<li hidden=""/g)).toHaveLength(4)
    expect(html).toContain('Show 4 more')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('href="/my-plan?tab=diet#rec-d0"')
  })

  it('shows the empty state, with no checkboxes, when there is no plan', () => {
    const html = render(
      'en', en,
      createElement(PlanTracker, {
        today: '2026-12-01', groups: { diet: [], lifestyle: [], mindset: [] }, initialDone: [], points,
      })
    )
    expect(html).toContain(en.Gamification.trackerEmpty)
    expect(html).not.toContain('type="checkbox"')
  })
})

describe('LeaderboardSettings', () => {
  for (const [locale, messages] of Object.entries(locales)) {
    it(`${locale}: says what is shared before the Join button`, () => {
      const html = render(
        locale, messages as typeof en,
        createElement(LeaderboardSettings, { initialOptIn: false, initialNickname: null })
      )
      const bodyAt = html.indexOf(messages.Gamification.lbJoinBody.replace(/'/g, '&#x27;'))
      const buttonAt = html.indexOf('<button')
      expect(bodyAt).toBeGreaterThan(-1)
      expect(bodyAt).toBeLessThan(buttonAt)
    })
  }

  it('offers only a way out once joined', () => {
    const html = render(
      'en', en,
      createElement(LeaderboardSettings, { initialOptIn: true, initialNickname: 'Sunny Rose' })
    )
    expect(html).toContain('Sunny Rose')
    expect(html).toContain(en.Gamification.lbLeave)
    expect(html).not.toContain('<input')
  })
})

describe('copy coverage', () => {
  it('has copy for every badge, tier and challenge in every locale', () => {
    for (const [locale, messages] of Object.entries(locales)) {
      const g = messages.Gamification as Record<string, any>
      for (const b of BADGES) expect(g.badgeNames[b.key], `${locale} badge ${b.key}`).toBeTruthy()
      for (const tier of TIERS) expect(g.tiers[tier], `${locale} tier ${tier}`).toBeTruthy()
      for (const c of CHALLENGE_POOL) {
        expect(g.challenges[c.id]?.title, `${locale} ${c.id} title`).toBeTruthy()
        expect(g.challenges[c.id]?.description, `${locale} ${c.id} description`).toBeTruthy()
      }
    }
  })
})

describe('point currencies', () => {
  it('names diet Nutras, mindset Aura points and lifestyle Vitality points', () => {
    expect(en.Gamification.points).toEqual({
      diet: 'Nutras', lifestyle: 'Vitality points', mindset: 'Aura points',
    })
  })

  it('has a name, a total line and a toast line for every currency in every locale', () => {
    for (const [locale, messages] of Object.entries(locales)) {
      const g = messages.Gamification as Record<string, any>
      for (const cat of ['diet', 'lifestyle', 'mindset']) {
        expect(g.points[cat], locale + ' points.' + cat).toBeTruthy()
        expect(g.pointsCount[cat], locale + ' pointsCount.' + cat).toContain('{count}')
        expect(g.toast.points[cat], locale + ' toast.points.' + cat).toContain('{xp}')
      }
    }
  })
})
