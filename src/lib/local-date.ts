/**
 * "What day is it for HER?" — resolved on the server from her timezone.
 *
 * A daily record must use the woman's own calendar day, never UTC (see
 * localCalendarDate() in checkin-schema.ts). The browser knows its timezone; a
 * server-rendered page does not. DailyOpen stores the IANA name in a cookie on
 * first load, and server pages read it back here.
 *
 * Before the cookie exists (a brand-new session) or if it is tampered with, we
 * fall back to the UTC date. That is at worst one day off at the edges, and
 * recordActivity() independently rejects any date further than ±1 day from UTC.
 */

export const TZ_COOKIE = 'am_tz'

/** Is this a timezone Intl actually understands? Guards a user-controlled cookie. */
export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || tz.length === 0 || tz.length > 64) return false
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/** YYYY-MM-DD for `now` in the given timezone; UTC when absent or invalid. */
export function localDateIn(tz: string | undefined | null, now: Date = new Date()): string {
  const zone = isValidTimeZone(tz) ? tz : 'UTC'
  // en-CA formats as YYYY-MM-DD, which is exactly the shape we store.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}
