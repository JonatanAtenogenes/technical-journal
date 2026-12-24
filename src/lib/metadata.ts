import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { getPathname } from '@/i18n/navigation';
import { SITE_NAME } from '@/lib/config/site';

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

// Open Graph locale codes for each site locale.
const OG_LOCALES: Record<Locale, string> = {
  en: 'en_US',
  es: 'es_MX',
};

// The text fields of a shared-link card. images is left out on purpose:
// setting it, even to an empty list, would override the opengraph-image
// file of the route.
export function localizedOpenGraph(
  href: string,
  locale: Locale,
  fields: { title: string; description: string },
): Metadata['openGraph'] {
  return {
    type: 'website',
    siteName: SITE_NAME,
    locale: OG_LOCALES[locale],
    url: getPathname({ href, locale }),
    title: fields.title,
    description: fields.description,
  };
}
