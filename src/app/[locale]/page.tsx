import type { Metadata } from 'next';
import Home from '@/components/home/home';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from 'next-intl';
import { localizedAlternates } from '@/lib/metadata';

type HomePageProps = {
  params: Promise<{ locale: Locale }>;
};

// Title and description come from the layout; the home page only adds
// its canonical URL and its versions in each locale.
export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: localizedAlternates('/', locale) };
}

export default async function Page({ params }: HomePageProps) {
  const { locale } = await params;

  // Needed in every page, not only the layout: Next.js may render a page
  // and its layout in parallel, so the page can't rely on the layout's call.
  setRequestLocale(locale);

  return <Home />;
}
