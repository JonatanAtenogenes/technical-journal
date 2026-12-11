'use client';

// Client component on purpose: Next.js renders not-found outside the
// context where the layout calls setRequestLocale, so on the server
// next-intl would fall back to headers(), which is forbidden inside a
// static route (DYNAMIC_SERVER_USAGE) and makes Next.js silently serve its
// generic 404 instead. On the client, useTranslations reads the locale and
// messages from the NextIntlClientProvider in the layout.

import { useTranslations } from 'next-intl';
import { FileQuestionIcon } from 'lucide-react';
import Header from '@/components/layout/header';
import StatusPage from '@/components/shared/status-page';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

// Shown for notFound() anywhere under [locale] (missing project or series)
// and for unknown URLs, through the catch-all route in [...rest].
// Uses the main header: visitors may arrive from an old external link,
// so the full site navigation is more useful than the case study back link.
export default function NotFound() {
  const t = useTranslations('notFound');

  return (
    <>
      <Header />
      <StatusPage
        icon={FileQuestionIcon}
        eyebrow="404"
        title={t('title')}
        description={t('description')}
      >
        <Button render={<Link href="/" />} nativeButton={false}>
          {t('backHome')}
        </Button>
      </StatusPage>
    </>
  );
}
