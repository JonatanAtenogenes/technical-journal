import Link from 'next/link';
import { StatusDot } from '@/components/shared/status-badge';
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  type ProjectStatus,
} from '@/lib/content/projects/constants';
import {
  adminListHref,
  type AdminListParams,
} from '@/lib/content/projects/admin-list';
import { cn } from '@/lib/utils';

type StatusChipsProps = {
  params: AdminListParams;
  allCount: number;
  counts: Record<ProjectStatus, number>;
  onSelect: (status: ProjectStatus | null) => void;
};

// Status filter. Still links, so they can be opened in a new tab, but a
// normal click goes through onSelect: the parent knows if there is search
// text that isn't in the URL yet.
export function StatusChips({
  params,
  allCount,
  counts,
  onSelect,
}: StatusChipsProps) {
  const chips = [
    { status: null, label: 'All', count: allCount },
    ...PROJECT_STATUSES.map((status) => ({
      status,
      label: PROJECT_STATUS_LABELS[status],
      count: counts[status],
    })),
  ];

  return (
    // On mobile the row scrolls sideways, up to the edges of the screen.
    <nav
      aria-label="Filter by status"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-2.5 md:mx-0 md:flex-wrap md:px-0"
    >
      {chips.map((chip) => {
        const active = params.status === chip.status;

        return (
          <Link
            key={chip.label}
            href={adminListHref(params, { status: chip.status })}
            onNavigate={(event) => {
              event.preventDefault();
              onSelect(chip.status);
            }}
            aria-current={active ? 'true' : undefined}
            className={cn(
              'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors',
              active
                ? 'border-foreground bg-foreground text-background'
                : 'bg-card hover:bg-muted',
            )}
          >
            {chip.status && <StatusDot status={chip.status} />}
            {chip.label}
            <span className={active ? 'opacity-70' : 'text-muted-foreground'}>
              {chip.count}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
