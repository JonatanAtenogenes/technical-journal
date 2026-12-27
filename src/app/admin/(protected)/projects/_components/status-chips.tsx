import Link from 'next/link';
import { StatusDot } from '@/components/shared/status-badge';
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
} from '@/lib/content/projects/constants';
import {
  adminListHref,
  type AdminListFilter,
  type AdminListParams,
} from '@/lib/content/projects/admin-list';
import { cn } from '@/lib/utils';

type StatusChipsProps = {
  params: AdminListParams;
  allCount: number;
  counts: Record<AdminListFilter, number>;
  onSelect: (filter: AdminListFilter | null) => void;
};

// Status filter, plus the entries that need attention.
export function StatusChips({
  params,
  allCount,
  counts,
  onSelect,
}: StatusChipsProps) {
  const chipProps = (filter: AdminListFilter | null) => ({
    href: adminListHref(params, { status: filter }),
    active: params.status === filter,
    onSelect: () => onSelect(filter),
  });

  return (
    // On mobile the row scrolls sideways, up to the edges of the screen.
    <nav
      aria-label="Filter entries"
      className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pt-1 pb-2.5 md:mx-0 md:flex-wrap md:px-0"
    >
      <Chip {...chipProps(null)} count={allCount}>
        All
      </Chip>

      {PROJECT_STATUSES.map((status) => (
        <Chip
          key={status}
          {...chipProps(status)}
          count={counts[status]}
          // On mobile these two go last, so "Needs attention" starts in
          // view without scrolling.
          className={cn(
            (status === 'paused' || status === 'archived') && 'max-md:order-1',
          )}
        >
          <StatusDot status={status} />
          {PROJECT_STATUS_LABELS[status]}
        </Chip>
      ))}

      {/* Kept while it's selected, so fixing the last entry doesn't make
          the active filter disappear. */}
      {(counts.attention > 0 || params.status === 'attention') && (
        <>
          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-border md:block"
          />
          <Chip
            {...chipProps('attention')}
            count={counts.attention}
            className="border-status-progress-dot text-status-progress-foreground"
          >
            Needs attention
          </Chip>
        </>
      )}
    </nav>
  );
}

type ChipProps = {
  href: string;
  active: boolean;
  count: number;
  onSelect: () => void;
  className?: string;
  children: React.ReactNode;
};

// Still a link, so it can be opened in a new tab, but a normal click goes
// through onSelect: the parent knows if there is search text that isn't in
// the URL yet.
function Chip({
  href,
  active,
  count,
  onSelect,
  className,
  children,
}: ChipProps) {
  return (
    <Link
      href={href}
      onNavigate={(event) => {
        event.preventDefault();
        onSelect();
      }}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium transition-colors hover:bg-muted',
        className,
        active &&
          'border-foreground bg-foreground text-background hover:bg-foreground',
      )}
    >
      {children}
      <span className={active ? 'opacity-70' : 'text-muted-foreground'}>
        {count}
      </span>
    </Link>
  );
}
