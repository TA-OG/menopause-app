/**
 * The first-session UI as rendered, in every locale: no raw message key leaks,
 * the check-in leads, the intake step is already ticked, and nothing about a
 * supplement appears anywhere in the new-user path.
 */

import { describe, it, expect } from 'vitest'
import { createElement, type ComponentProps, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import en from '../../../messages/en.json'
import fr from '../../../messages/fr.json'
import es from '../../../messages/es.json'
import de from '../../../messages/de.json'
import pt from '../../../messages/pt.json'
import CheckInHero from './CheckInHero'
import FirstDaysStrip from './FirstDaysStrip'
import { EMPTY_SNAPSHOT, summarise } from '@/lib/gamification-summary'

const IntlProvider = NextIntlClientProvider as unknown as ComponentType<
  Omit<ComponentProps<typeof NextIntlClientProvider>, 'children'>
>
const locales = { en, fr, es, de, pt }

/** Emoji (astral surrogate pairs) and the Misc Symbols / Dingbats blocks. The
 *  \p{Extended_Pictographic} flag is unavailable at this tsconfig target. */
const hasEmoji = (html: string) => /[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]/.test(html)

const TODAY = '2026-12-10'

function render(locale: string, messages: typeof en, node: ReturnType<typeof createElement>) {
  return renderToStaticMarkup(
    createElement(IntlProvider, { locale, messages, timeZone: 'Europe/London' }, node)
  )
}

const fresh = summarise(EMPTY_SNAPSHOT, TODAY)
const doneToday = summarise({ ...EMPTY_SNAPSHOT, total_xp: 15, dates: [TODAY] }, TODAY)

describe('CheckInHero', () => {
  for (const [locale, messages] of Object.entries(locales)) {
    it(`${locale}: leads to the check-in, shows the +15 reward, leaks no raw key`, () => {
      const html = render(locale, messages as typeof en, createElement(CheckInHero, { progress: fresh }))
      expect(html).toContain('href="/symptom-checkin"')
      // The unit word is the locale's own ("petals", "pétales", ...), so match
      // the shape — a +15 followed by a word — not the English noun.
      expect(html).toMatch(/\+15 [^<\s]+/)
      expect(html).toContain('am-ring-breathe') // invitation while today is still to do
      expect(html).not.toContain('Gamification.')
      expect(html).not.toContain('Dashboard.')
      // Drawn, not stock emoji: the flower is the icon.
      expect(hasEmoji(html)).toBe(false)
      expect(html).toContain('<svg')
    })
  }

  it('stops breathing and drops the XP chip once she has checked in today', () => {
    const html = render('en', en, createElement(CheckInHero, { progress: doneToday }))
    expect(html).not.toContain('am-ring-breathe')
    expect(html).not.toContain('+15 petals')
    expect(html).toContain(en.Gamification.streakSafe)
  })

  it('says "petal" for exactly one, and "petals" otherwise', () => {
    const one = render('en', en, createElement(CheckInHero, {
      progress: summarise({ ...EMPTY_SNAPSHOT, total_xp: 39 }, TODAY),
    }))
    expect(one).toContain('1 petal to level 2')
    expect(one).not.toContain('1 petals')
  })

  it('says how far level 2 is, in plain numbers', () => {
    const html = render('en', en, createElement(CheckInHero, { progress: fresh }))
    expect(html).toContain('40 petals to level 2')
  })
})

describe('FirstDaysStrip', () => {
  for (const [locale, messages] of Object.entries(locales)) {
    it(`${locale}: four steps, intake already ticked, no raw key, no supplement`, () => {
      const html = render(locale, messages as typeof en, createElement(FirstDaysStrip, { progress: fresh }))
      expect(html.match(/<li/g)).toHaveLength(4)
      expect(html).toContain('aria-valuenow="1"')
      expect(html).toContain('href="/symptom-checkin"')
      expect(html).not.toContain('Gamification.')
      expect(html.toLowerCase()).not.toContain('supplement')
      expect(hasEmoji(html)).toBe(false)
      expect(html).not.toContain('/my-plan?tab=supplements')
    })
  }

  it('only the steps she has not done are links', () => {
    const html = render('en', en, createElement(FirstDaysStrip, { progress: fresh }))
    expect(html.match(/<a /g)).toHaveLength(3) // checkin, try, read — never intake
  })
})
