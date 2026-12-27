// src/lib/sunset.ts
// Open Market closes on January 15, 2027.

/**
 * When every page becomes the goodbye page: the start of January 15, New York.
 *
 * It has to be the start of the day. The domain itself expires at 19:36 UTC
 * that afternoon and the registrar stops serving it then, so a later switch
 * could leave nobody able to see the goodbye at all.
 */
export const CLOSES_AT = Date.UTC(2027, 0, 15, 5);

export function isClosed(now: number = Date.now()): boolean {
  return now >= CLOSES_AT;
}

/**
 * Which locale of the goodbye page a path should show, or null for the normal
 * site. /goodbye always shows it, so it can be seen before the closing date.
 */
export function goodbyeLocale(
  pathname: string,
  locales: readonly string[],
  defaultLocale: string,
  now: number = Date.now(),
): string | null {
  const [first, second] = pathname.split('/').filter(Boolean);
  const hasPrefix = locales.includes(first);
  const page = hasPrefix ? second : first;
  if (page !== 'goodbye' && !isClosed(now)) return null;
  return hasPrefix ? first : defaultLocale;
}
