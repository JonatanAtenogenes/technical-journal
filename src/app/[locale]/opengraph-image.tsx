import type { Locale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { SITE_NAME } from '@/lib/config/site';
import { renderOgImage } from '@/lib/og/og-card';

export const alt = 'Technical Journal';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// The image is its own route, so it lists its own params to be
// generated at build time, like the pages do.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Card for the home page; pages without their own image (like the 404)
// inherit it.
export default async function Image({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'hero' });

  return renderOgImage({ title: SITE_NAME, description: t('tagline') });
}
