/**
 * The sign-up agreement line must actually name, and link, the documents the
 * person is agreeing to.
 *
 * The page renders `agreeToTerms` with t.rich(), whose <terms>/<privacy> tags
 * are filled by link callbacks. The strings were once written with plain
 * {terms}/{privacy} arguments instead; next-intl renders a function passed for
 * a plain argument as nothing, so the checkbox read "I agree to the and ." and
 * the visitor had no way to open what they were consenting to. Rendering the
 * real message in every locale keeps that from coming back.
 */

import { describe, it, expect } from 'vitest'
import { createElement, type ComponentProps, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider, useTranslations } from 'next-intl'
import en from '../../../../messages/en.json'
import fr from '../../../../messages/fr.json'
import es from '../../../../messages/es.json'
import de from '../../../../messages/de.json'
import pt from '../../../../messages/pt.json'

const IntlProvider = NextIntlClientProvider as unknown as ComponentType<
  Omit<ComponentProps<typeof NextIntlClientProvider>, 'children'>
>

// Mirrors the call in sign-up/page.tsx.
function AgreeLine() {
  const t = useTranslations('SignUp')
  return createElement(
    'span',
    null,
    t.rich('agreeToTerms', {
      terms: (chunks) => createElement('a', { href: '/terms' }, chunks),
      privacy: (chunks) => createElement('a', { href: '/privacy' }, chunks),
    })
  )
}

const LOCALES = { en, fr, es, de, pt } as const

describe('sign-up agreement line', () => {
  for (const [locale, messages] of Object.entries(LOCALES)) {
    it(`${locale}: renders a labelled link to /terms and /privacy`, () => {
      const html = renderToStaticMarkup(
        createElement(IntlProvider, { locale, messages }, createElement(AgreeLine))
      )
      expect(html).toMatch(/<a href="\/terms">[^<]+<\/a>/)
      expect(html).toMatch(/<a href="\/privacy">[^<]+<\/a>/)
    })
  }
})
