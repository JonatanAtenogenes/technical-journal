import type { Locale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { SITE_NAME } from '@/lib/config/site';
import { renderOgImage } from '@/lib/og/og-card';
import { getProject, getProjectSlugs } from '@/lib/content/projects/queries';
import { getPartNavigation } from '@/lib/content/series/queries';
import { createStaticClient } from '@/lib/supabase/static';

export const alt = 'Technical Journal case study';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Same params as the page: one image per locale × visible project.
export async function generateStaticParams() {
  const slugs = await getProjectSlugs(createStaticClient());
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
  const supabase = createStaticClient();
  const result = await getProject(supabase, locale, slug);

  // A missing project is a 404 page; its card falls back to the site's.
  if (!result) return renderOgImage({ title: SITE_NAME });

  const { project, seriesId, partNumber } = result;
  const navigation = seriesId
    ? await getPartNavigation(supabase, locale, seriesId, slug)
    : null;
  const t = await getTranslations({ locale, namespace: 'seriesDetail' });

  // A part shows its series and number; a standalone project, its category.
  const eyebrow = navigation
    ? [
        navigation.seriesTitle,
        partNumber !== null ? t('partLabel', { number: partNumber }) : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : project.category;

  return renderOgImage({
    eyebrow,
    title: project.title,
    description: project.description,
  });
}
