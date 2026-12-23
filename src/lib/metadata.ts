import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { getPathname } from '@/i18n/navigation';

// The canonical URL of a page in this locale, plus the same page in every
// locale. Search engines then treat /en/... and /es/... as translations of
// each other instead of as duplicate content. href is unlocalized
// ('/projects/slug'); getPathname adds the locale prefix.
export function localizedAlternates(
  href: string,
  locale: Locale,
): Metadata['alternates'] {
  return {
    canonical: getPathname({ href, locale }),
    languages: {
      ...Object.fromEntries(
        routing.locales.map((l) => [l, getPathname({ href, locale: l })]),
      ),
      // The version for readers whose language matches none of the above.
      'x-default': getPathname({ href, locale: routing.defaultLocale }),
    },
  };
}
