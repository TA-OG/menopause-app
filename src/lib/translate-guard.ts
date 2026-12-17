/**
 * Should the page tell browsers not to machine-translate it?
 *
 * Only when the reader chose the language herself: in the quiz, the profile
 * Language card or the header switcher. All of these go through
 * POST /api/locale, which sets NEXT_LOCALE and deletes NEXT_LOCALE_AUTO.
 * Chrome's translator otherwise rewrites an explicitly Spanish page back into
 * the browser's language. It does that node by node, so headings come out in
 * English while other text stays Spanish, with mistranslations such as
 * "leve" → "level". That is unacceptable for symptom-severity scales and dose
 * text.
 *
 * A visitor whose locale was only guessed from geo/Accept-Language
 * (NEXT_LOCALE_AUTO=1, or no cookie yet) keeps browser translation, because
 * she may not read the guessed language.
 */
export const LOCALE_COOKIE = 'NEXT_LOCALE'
export const LOCALE_AUTO_COOKIE = 'NEXT_LOCALE_AUTO'

export function localeExplicitlyChosen(cookies: { get(name: string): { value: string } | undefined }): boolean {
  return Boolean(cookies.get(LOCALE_COOKIE)?.value) && !cookies.get(LOCALE_AUTO_COOKIE)?.value
}
