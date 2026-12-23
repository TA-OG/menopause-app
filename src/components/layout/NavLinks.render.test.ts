import { describe, it, expect, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import NavLinks from './NavLinks'

vi.mock('next/navigation', () => ({ usePathname: () => '/symptom-checkin/history' }))

const items = [
  { href: '/dashboard', label: 'Home', icon: '🏠' },
  { href: '/symptom-checkin', label: 'Check in', icon: '📊' },
]

describe('NavLinks', () => {
  const html = renderToStaticMarkup(createElement(NavLinks, { items }))

  it('marks only the current tab, including on its sub-pages', () => {
    expect(html.match(/aria-current="page"/g)).toHaveLength(1)
    expect(html).toMatch(/aria-current="page"[^>]*href="\/symptom-checkin"|href="\/symptom-checkin"[^>]*aria-current="page"/)
  })

  it('hides the emoji from screen readers', () => {
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(items.length)
  })
})
