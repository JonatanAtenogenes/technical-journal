import Home from '@/components/home/home';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from 'next-intl';

type HomePageProps = {
  params: Promise<{ locale: Locale }>;
};

export default async function Page({ params }: HomePageProps) {
  const { locale } = await params;

  // Needed in every page, not only the layout: Next.js may render a page
  // and its layout in parallel, so the page can't rely on the layout's call.
  setRequestLocale(locale);

  return <Home />;
}
