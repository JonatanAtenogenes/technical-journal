import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronLeftIcon } from 'lucide-react';
import { PartChip } from './part-chip';

type FormPageHeaderProps = {
  title: string;
  // Projects only: null for a standalone one.
  series?: { label: string } | null;
  // As typed in the form: '' when there's none.
  partNumber?: string;
  back: { href: string; label: string };
  actions?: ReactNode;
};

// Top of the create and edit pages: the way back, what is being written
// and where it belongs.
export function FormPageHeader({
  title,
  series,
  partNumber,
  back,
  actions,
}: FormPageHeaderProps) {
  return (
    <div className="space-y-1">
      <Link
        href={back.href}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeftIcon className="size-4" />
        {back.label}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {series !== undefined && (
            <span className="text-sm text-muted-foreground">
              <PartChip
                series={series && { title: series.label }}
                partNumber={partNumber ? Number(partNumber) : null}
              />
            </span>
          )}
        </div>
        {actions && <div className="flex gap-1">{actions}</div>}
      </div>
    </div>
  );
}

// A part goes back to its series, everything else to the full list.
export function getBackLink(series?: { slug: string; label: string }) {
  return series
    ? { href: `/admin/series/${series.slug}`, label: series.label }
    : { href: '/admin/projects', label: 'All entries' };
}
