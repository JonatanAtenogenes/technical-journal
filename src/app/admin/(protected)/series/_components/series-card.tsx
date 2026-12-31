import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import PartsBar from '@/components/shared/parts-bar';
import { Button } from '@/components/ui/button';
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
} from '@/lib/content/projects/constants';
import type { AdminSeriesListItem } from '@/lib/content/series/mappers';
import { formatAdminDate } from '@/lib/format-admin-date';

// "All completed", or what is left: "1 in progress · 1 paused".
function summarizeParts(parts: AdminSeriesListItem['parts']): string {
  if (parts.length === 0) return 'No parts yet';

  const pending = PROJECT_STATUSES.filter(
    (status) => status !== 'completed',
  ).flatMap((status) => {
    const count = parts.filter((part) => part.status === status).length;
    return count > 0
      ? [`${count} ${PROJECT_STATUS_LABELS[status].toLowerCase()}`]
      : [];
  });

  return pending.length > 0 ? pending.join(' · ') : 'All completed';
}

export function SeriesCard({ series }: { series: AdminSeriesListItem }) {
  const { parts, attentionCount } = series;

  return (
    <li className="relative flex flex-col gap-2.5 rounded-lg border bg-card p-4 transition-colors hover:bg-muted/50">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="min-w-0 truncate font-semibold">
          {/* after:inset-0 stretches the link over the whole card without
              nesting the button inside it. */}
          <Link
            href={`/admin/series/${series.slug}`}
            className="after:absolute after:inset-0 after:rounded-lg"
          >
            {series.title}
          </Link>
        </h2>
        <span className="shrink-0 text-xs text-muted-foreground">
          {formatAdminDate(series.updatedAt)}
        </span>
      </div>

      <PartsBar parts={parts} />

      <div className="flex justify-between gap-3 text-xs text-muted-foreground">
        <span className="shrink-0">
          {parts.length} {parts.length === 1 ? 'part' : 'parts'}
        </span>
        <span className="text-right">{summarizeParts(parts)}</span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3">
        {attentionCount > 0 && (
          <span className="rounded-full bg-status-progress px-2 py-0.5 text-xs font-medium text-status-progress-foreground">
            {attentionCount === 1
              ? '1 part needs attention'
              : `${attentionCount} parts need attention`}
          </span>
        )}
        {/* relative: keeps the button above the stretched link */}
        <Button
          variant="outline"
          size="sm"
          className="relative ml-auto text-status-completed-foreground"
          nativeButton={false}
          render={<Link href={`/admin/projects/new?series=${series.slug}`} />}
          aria-label={`Add part ${series.nextPart} to ${series.title}`}
        >
          <PlusIcon data-icon="inline-start" />
          Part {series.nextPart}
        </Button>
      </div>
    </li>
  );
}
