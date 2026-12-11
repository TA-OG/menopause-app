import { cookies } from 'next/headers'
import { TZ_COOKIE, localDateIn } from '@/lib/local-date'

/** Server components only: today's date on HER calendar (UTC if unknown). */
export function getLocalToday(): string {
  return localDateIn(cookies().get(TZ_COOKIE)?.value)
}
