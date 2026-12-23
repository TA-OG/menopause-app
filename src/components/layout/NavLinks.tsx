'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export type NavItem = { href: string; label: string; icon: string }

/**
 * Bottom tabs. A client component only so the current tab can be marked, for
 * screen readers (aria-current) and on screen (colour plus underline).
 */
export default function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname()

  return (
    <>
      {items.map((item) => {
        const current = pathname === item.href || !!pathname?.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? 'page' : undefined}
            className={`flex min-h-11 min-w-11 flex-col items-center gap-0.5 px-2 py-1 rounded-xl hover:bg-brand-50 transition-colors ${
              current ? 'bg-brand-50' : ''
            }`}
          >
            <span aria-hidden="true" className="text-xl">{item.icon}</span>
            <span
              className={`text-xs ${
                current ? 'font-bold text-brand-900 underline underline-offset-4' : 'font-medium text-gray-500'
              }`}
            >
              {item.label}
            </span>
          </Link>
        )
      })}
    </>
  )
}
