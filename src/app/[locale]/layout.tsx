// Root layout of the public site. Renders <html> itself (through
// RootDocument) so the document language matches the active locale.
// The admin panel has its own root layout (admin/layout.tsx).
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { ReactNode } from 'react';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { notFound } from 'next/navigation';
import { getMessages, setRequestLocale } from 'next-intl/server';
import RootDocument from '@/components/layout/root-document';
import LocaleHistoryGuard from '@/components/shared/locale-history-guard';

// Site-wide fallback metadata for the public site. No route overrides it
// yet, so every page shares this title and description (per-page,
// translated metadata is planned in the roadmap).
export const metadata: Metadata = {
  title: 'Technical Journal',
  description:
    'A collection of software engineering and data case studies documenting architecture, implementation and lessons learned.',
};

// Safety net for Render's ephemeral disk: pages regenerated after an admin
// edit live on the instance's filesystem, and a restart (the free plan
// sleeps) brings back the build-time versions. With this, any public page
// refreshes itself in the background at most an hour after a restart.
// Admin edits still revalidate immediately (see lib/revalidate-public-site.ts).
export const revalidate = 3600;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Tells next-intl the locale for this render. Without it, next-intl
  // reads it from headers(), which opts every public route into dynamic
  // rendering. Must run before any next-intl call below.
  setRequestLocale(locale);

  const messages = await getMessages();

  return (
    <RootDocument lang={locale}>
      <NextIntlClientProvider messages={messages}>
        <LocaleHistoryGuard />
        {children}
      </NextIntlClientProvider>
    </RootDocument>
  );
}
