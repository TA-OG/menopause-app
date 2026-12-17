import { describe, it, expect } from 'vitest'
import { isValidTimeZone, localDateIn } from './local-date'

describe('localDateIn', () => {
  // 00:30 on 27 Aug in London (BST, UTC+1) is 23:30 on 26 Aug in UTC.
  const instant = new Date('2026-08-26T23:30:00Z')

  it('uses her calendar day, not the UTC day', () => {
    expect(localDateIn('Europe/London', instant)).toBe('2026-08-27')
    expect(localDateIn('UTC', instant)).toBe('2026-08-26')
    expect(localDateIn('America/Los_Angeles', instant)).toBe('2026-08-26')
    expect(localDateIn('Pacific/Auckland', instant)).toBe('2026-08-27')
  })

  it('falls back to UTC for a missing, empty or bogus timezone', () => {
    for (const tz of [undefined, null, '', 'Mars/Olympus', '<script>', 'x'.repeat(100)]) {
      expect(localDateIn(tz, instant)).toBe('2026-08-26')
    }
  })

  it('always returns YYYY-MM-DD', () => {
    expect(localDateIn('Asia/Kolkata', instant)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('isValidTimeZone', () => {
  it('accepts real zones and rejects everything else', () => {
    expect(isValidTimeZone('Europe/London')).toBe(true)
    expect(isValidTimeZone('Mars/Olympus')).toBe(false)
    expect(isValidTimeZone(42)).toBe(false)
    expect(isValidTimeZone(undefined)).toBe(false)
  })
})
