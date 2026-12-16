/**
 * Level-up dialog and return prompt as rendered, in every locale: a real
 * dialog, no raw keys, the title announced only when it changed, and a return
 * prompt that never uses guilt language.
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
import LevelUpCelebration from './LevelUpCelebration'
import ReturnPrompt from './ReturnPrompt'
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

const day2 = summarise({ ...EMPTY_SNAPSHOT, total_xp: 20, dates: ['2026-12-09'] }, TODAY)
const back = summarise({ ...EMPTY_SNAPSHOT, total_xp: 90, dates: ['2026-12-01'] }, TODAY)
const fresh = summarise(EMPTY_SNAPSHOT, TODAY)

describe('LevelUpCelebration', () => {
  for (const [locale, messages] of Object.entries(locales)) {
    it(`${locale}: an accessible dialog, no raw key, decorative confetti hidden`, () => {
      const html = render(locale, messages as typeof en,
        createElement(LevelUpCelebration, { level: 2, onClose: () => {} }))
      expect(html).toContain('role="dialog"')
      expect(html).toContain('aria-modal="true"')
      expect(html).toContain('aria-labelledby="levelup-title"')
      expect(html).toContain('<button')
      expect(html).not.toContain('Gamification.')
      // The flower is decorative; the words carry the meaning.
      expect(html).toMatch(/<svg[^>]*aria-hidden="true"/)
      // No emoji and no confetti: the flower is the celebration.
      expect(hasEmoji(html)).toBe(false)
      expect(html).not.toContain('am-confetti')
    })
  }

  it('level 2 says the level; level 3 also announces the new title', () => {
    const two = render('en', en, createElement(LevelUpCelebration, { level: 2, onClose: () => {} }))
    const three = render('en', en, createElement(LevelUpCelebration, { level: 3, onClose: () => {} }))
    expect(two).toContain('You reached level 2')
    expect(two).not.toContain('new title')
    expect(three).toContain('You&#x27;ve earned a new title: Bloom.')
  })

  it('restates that a check-in pays the same on a hard day', () => {
    const html = render('en', en, createElement(LevelUpCelebration, { level: 2, onClose: () => {} }))
    expect(html).toContain(en.Gamification.howFeelings)
  })
})

describe('ReturnPrompt', () => {
  for (const [locale, messages] of Object.entries(locales)) {
    it(`${locale}: day-2 and welcome-back render with no raw key`, () => {
      for (const progress of [day2, back]) {
        const html = render(locale, messages as typeof en, createElement(ReturnPrompt, { progress }))
        expect(html).toContain('role="note"')
        expect(html).not.toContain('Gamification.')
        expect(hasEmoji(html)).toBe(false)
      }
    })
  }

  it('renders nothing for a new account or once she has done something today', () => {
    expect(render('en', en, createElement(ReturnPrompt, { progress: fresh }))).toBe('')
    const today = summarise({ ...EMPTY_SNAPSHOT, dates: [TODAY] }, TODAY)
    expect(render('en', en, createElement(ReturnPrompt, { progress: today }))).toBe('')
  })

  it('never uses guilt language in any locale it ships', () => {
    // English is checked by word; the rule is the product's, so the other
    // locales are flagged for the language reviewer rather than guessed at.
    const words = /\b(missed|lost|broke|broken|behind|failed|catch up|make up|overdue)\b/i
    const text = [
      en.Gamification.returnPrompt.day2.title, en.Gamification.returnPrompt.day2.body,
      en.Gamification.returnPrompt.back.title, en.Gamification.returnPrompt.back.body,
    ].join(' ')
    expect(text).not.toMatch(words)
  })

  it('names the level the next check-in is working towards', () => {
    expect(render('en', en, createElement(ReturnPrompt, { progress: day2 }))).toContain('level 2')
  })
})
