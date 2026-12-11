import Link from 'next/link';
import { FileQuestionIcon } from 'lucide-react';
import StatusPage from '@/components/shared/status-page';
import { Button } from '@/components/ui/button';

// 404 for unknown /admin routes. The admin has no i18n, so it uses plain
// next/link and English copy.
export default function AdminNotFound() {
  return (
    <StatusPage
      icon={FileQuestionIcon}
      eyebrow="404"
      title="Page not found"
      description="This admin page doesn't exist."
    >
      <Button render={<Link href="/admin" />} nativeButton={false}>
        Back to admin
      </Button>
    </StatusPage>
  );
}
