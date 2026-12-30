import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { EyeOffIcon } from 'lucide-react';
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

// Status filter, plus the entries that need attention and the hidden ones.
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

  // Kept while selected, so dealing with the last entry doesn't make the
  // active filter disappear.
  const isShown = (filter: AdminListFilter) =>
    counts[filter] > 0 || params.status === filter;
  const showAttention = isShown('attention');
  const showHidden = isShown('hidden');

  // On mobile the chosen chip can be outside the screen. Only the row
  // moves: scrollIntoView would move the page too.
  const rowRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector<HTMLElement>('[aria-current]');
    if (!row || !chip) return;
    row.scrollTo({
      left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2,
    });
  }, [params.status]);

  return (
    // On mobile the row scrolls sideways, up to the edges of the screen.
    <nav
      ref={rowRef}
      aria-label="Filter entries"
      className="relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 pt-1 pb-2.5 md:mx-0 md:flex-wrap md:px-0"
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

      {(showAttention || showHidden) && (
        <span
          aria-hidden="true"
          className="hidden h-6 w-px bg-border md:block"
        />
      )}

      {showAttention && (
        <Chip
          {...chipProps('attention')}
          count={counts.attention}
          className="border-status-progress-dot text-status-progress-foreground"
        >
          Needs attention
        </Chip>
      )}

      {showHidden && (
        <Chip
          {...chipProps('hidden')}
          count={counts.hidden}
          className="max-md:order-2"
        >
          <EyeOffIcon className="size-3.5" aria-hidden="true" />
          Hidden
        </Chip>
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
