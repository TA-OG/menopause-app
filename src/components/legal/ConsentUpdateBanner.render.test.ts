/**
 * The update banner as rendered: both agreements named and linked, the button
 * disabled until they are ticked, in every locale.
 */

import { describe, it, expect } from 'vitest'
import { createElement, type ComponentProps, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { vi } from 'vitest'
import en from '../../../messages/en.json'
import fr from '../../../messages/fr.json'
import es from '../../../messages/es.json'
import de from '../../../messages/de.json'
import pt from '../../../messages/pt.json'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }) }))

import ConsentUpdateBanner from './ConsentUpdateBanner'

const IntlProvider = NextIntlClientProvider as unknown as ComponentType<
  Omit<ComponentProps<typeof NextIntlClientProvider>, 'children'>
>

describe('ConsentUpdateBanner', () => {
  for (const [locale, messages] of Object.entries({ en, fr, es, de, pt })) {
    it(`${locale}: titles the update, links both documents, and starts disabled`, () => {
      const html = renderToStaticMarkup(
        createElement(IntlProvider, { locale, messages, timeZone: 'Europe/London' }, createElement(ConsentUpdateBanner))
      )
      expect(html).toContain(messages.ConsentBanner.title)
      expect(html).toMatch(/<a [^>]*href="\/terms"[^>]*>[^<]+<\/a>/)
      expect(html).toMatch(/<a [^>]*href="\/privacy"[^>]*>[^<]+<\/a>/)
      expect(html.match(/type="checkbox"/g)).toHaveLength(2)
      expect(html).toMatch(/<button[^>]*disabled/)
    })
  }
})
