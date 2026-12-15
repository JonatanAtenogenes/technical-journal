'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { TriangleAlertIcon } from 'lucide-react';
import StatusPage from '@/components/shared/status-page';
import { Button } from '@/components/ui/button';

type AdminErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

// Shown when an admin page throws (e.g. a failed Supabase query). Unlike
// the public error page, the message is shown: only the author sees the
// admin. In production builds Next.js replaces server error messages
// with a generic one, so the digest is what links this screen to the
// full error in the Render logs.
export default function AdminError({ error, reset }: AdminErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <StatusPage
        icon={TriangleAlertIcon}
        title="Something went wrong"
        description={error.message}
      >
        <Button onClick={reset}>Try again</Button>
        <Button
          variant="outline"
          render={<Link href="/admin" />}
          nativeButton={false}
        >
          Back to admin
        </Button>
      </StatusPage>

      {error.digest && (
        <p className="pb-8 text-center font-mono text-xs text-muted-foreground">
          Reference: {error.digest}
        </p>
      )}
    </>
  );
}
