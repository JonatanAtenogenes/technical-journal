import Link from 'next/link';
import { ArrowRightIcon, TriangleAlertIcon } from 'lucide-react';

// One line on the start page with how many entries have something to fix.
// The whole line is the link to them. Nothing to fix, nothing shown.
export function AttentionNotice({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <Link
      href="/admin/projects?status=attention"
      className="flex items-center gap-2.5 rounded-lg bg-status-progress px-3.5 py-2.5 text-sm text-status-progress-foreground transition-opacity hover:opacity-85"
    >
      <TriangleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
      <span>
        <strong className="font-semibold">
          {count} {count === 1 ? 'entry' : 'entries'}
        </strong>{' '}
        {count === 1 ? 'needs' : 'need'} attention
        <span className="hidden md:inline">
          : missing cover, image or translation
        </span>
      </span>
      <span className="ml-auto inline-flex shrink-0 items-center gap-1 font-semibold">
        Review
        <ArrowRightIcon className="size-4" aria-hidden="true" />
      </span>
    </Link>
  );
}
