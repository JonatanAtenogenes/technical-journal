import type { Metadata } from 'next';
import Home from '@/components/home/home';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from 'next-intl';
import { localizedAlternates, localizedOpenGraph } from '@/lib/metadata';

type HomePageProps = {
  params: Promise<{ locale: Locale }>;
};

// The title and description shown in the browser come from the layout;
// the home page adds its canonical URL, its versions in each locale and
// the text of its shared-link card.
export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });

  return {
    alternates: localizedAlternates('/', locale),
    openGraph: localizedOpenGraph('/', locale, {
      title: t('siteTitle'),
      description: t('siteDescription'),
    }),
  };
}

export default async function Page({ params }: HomePageProps) {
  const { locale } = await params;

  // Needed in every page, not only the layout: Next.js may render a page
  // and its layout in parallel, so the page can't rely on the layout's call.
  setRequestLocale(locale);

  return <Home />;
}
