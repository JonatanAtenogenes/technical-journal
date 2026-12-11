'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { TriangleAlertIcon } from 'lucide-react';
import Header from '@/components/layout/header';
import StatusPage from '@/components/shared/status-page';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

// Shown when rendering a public page throws (e.g. a failed Supabase query).
// The technical message is never shown to visitors, since it can leak
// database details; it goes to the console instead. The digest links what
// the visitor sees to the matching entry in the server logs (Render).
export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const t = useTranslations('error');

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <Header />
      <StatusPage
        icon={TriangleAlertIcon}
        title={t('title')}
        description={t('description')}
      >
        <Button onClick={reset}>{t('retry')}</Button>
        <Button
          variant="outline"
          render={<Link href="/" />}
          nativeButton={false}
        >
          {t('backHome')}
        </Button>
      </StatusPage>

      {error.digest && (
        <p className="pb-8 text-center font-mono text-xs text-muted-foreground">
          {t('reference', { digest: error.digest })}
        </p>
      )}
    </>
  );
}
