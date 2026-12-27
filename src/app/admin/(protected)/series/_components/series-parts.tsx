import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { ProjectRowActions } from '@/app/admin/(protected)/projects/_components/project-row-actions';
import StatusBadge from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { PROJECT_STATUS_LABELS } from '@/lib/content/projects/constants';
import type { AdminSeriesDetail } from '@/lib/content/series/mappers';
import { CheckBadges } from '@/app/admin/(protected)/projects/_components/check-badges';

type SeriesPartsProps = {
  seriesSlug: string;
  parts: AdminSeriesDetail['parts'];
  nextPart: number;
};

// The parts in reading order, and the way to add the next one: a button
// above the list on mobile, where the end can be far away, and the last
// row of the list on desktop.
export function SeriesParts({ seriesSlug, parts, nextPart }: SeriesPartsProps) {
  // The form works out the part number from the series.
  const addHref = `/admin/projects/new?series=${seriesSlug}`;

  if (parts.length === 0) {
    return (
      <section className="space-y-3">
        <h2 className="font-semibold">Parts</h2>
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center">
          <p className="font-semibold">No parts yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            The first part opens the project form with this series and part{' '}
            {nextPart} already set.
          </p>
          <Button
            className="w-full md:w-auto"
            nativeButton={false}
            render={<Link href={addHref} />}
          >
            <PlusIcon data-icon="inline-start" />
            Add part {nextPart}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <Button
        className="h-12 w-full md:hidden"
        nativeButton={false}
        render={<Link href={addHref} />}
      >
        <PlusIcon data-icon="inline-start" />
        Add part {nextPart}
      </Button>

      <h2 className="font-semibold">Parts</h2>

      {/* Separate cards on mobile, rows of a single card from md up */}
      <ol className="flex flex-col gap-2 md:gap-0 md:overflow-hidden md:rounded-lg md:border md:bg-card">
        {parts.map((part) => (
          <li
            key={part.id}
            className="flex items-center gap-3 rounded-lg border bg-card py-2.5 pr-1 pl-3 md:rounded-none md:border-x-0 md:border-t-0 md:py-2 md:pr-3 md:pl-3.5"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-status-completed text-sm font-semibold text-status-completed-foreground">
              {part.partNumber ?? '–'}
            </span>

            {/* The status goes under the title on mobile and in its own
                column on desktop */}
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 md:flex-row md:items-center md:gap-3">
              <Link
                href={`/admin/projects/${part.slug}`}
                className="text-sm font-medium hover:underline md:min-w-0 md:flex-1 md:truncate"
              >
                {part.title}
              </Link>
              <span className="flex md:w-32">
                <StatusBadge
                  status={part.status}
                  label={PROJECT_STATUS_LABELS[part.status]}
                />
              </span>
              {/* Keeps its width on desktop even when empty, so the
                  statuses line up. On mobile an empty one takes no space. */}
              <div className="empty:hidden md:w-44 md:empty:block">
                <CheckBadges checks={part.checks} />
              </div>
            </div>

            <div className="md:hidden">
              <ProjectRowActions project={part} variant="menu" />
            </div>
            <div className="hidden md:block">
              <ProjectRowActions project={part} variant="buttons" />
            </div>
          </li>
        ))}

        <li className="hidden md:block">
          <Link
            href={addHref}
            className="flex items-center gap-3 px-3.5 py-2.5 text-sm font-semibold text-status-completed-foreground transition-colors hover:bg-muted/50"
          >
            <span className="flex size-8 items-center justify-center rounded-full border border-dashed border-current">
              {nextPart}
            </span>
            Add part {nextPart}
          </Link>
        </li>
      </ol>
    </section>
  );
}
