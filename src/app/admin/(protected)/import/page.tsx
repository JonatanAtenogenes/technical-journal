import Link from 'next/link';
import { ChevronLeftIcon } from 'lucide-react';
import { ImportForm } from './_components/import-form';

export default function ImportPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeftIcon className="size-4" />
          Projects
        </Link>
        <h1 className="text-2xl font-semibold">Import</h1>
      </div>

      <ImportForm />
    </div>
  );
}
