import type { Locale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { SITE_NAME } from '@/lib/config/site';
import { renderOgImage } from '@/lib/og/og-card';
import { getSeries, getSeriesSlugs } from '@/lib/content/series/queries';
import { createStaticClient } from '@/lib/supabase/static';

export const alt = 'Technical Journal series';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Same params as the page: one image per locale × visible series.
export async function generateStaticParams() {
  const slugs = await getSeriesSlugs(createStaticClient());
  return routing.locales.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug })),
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}) {
  const { locale, slug } = await params;
  const series = await getSeries(createStaticClient(), locale, slug);

  if (!series) return renderOgImage({ title: SITE_NAME });

  const tSeries = await getTranslations({ locale, namespace: 'series' });
  const tCard = await getTranslations({ locale, namespace: 'seriesCard' });

  return renderOgImage({
    // "Series · 8 parts", the same words the home page uses.
    eyebrow: `${tSeries('sectionTitle')} · ${tCard('partsCount', { count: series.projects.length })}`,
    title: series.title,
    description: series.description,
  });
}
