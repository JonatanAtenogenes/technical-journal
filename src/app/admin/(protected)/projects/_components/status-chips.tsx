import { useEffect, useRef } from 'react';
import { EyeOffIcon } from 'lucide-react';
import { FilterChip } from '@/app/admin/(protected)/_components/filter-chip';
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
      <FilterChip {...chipProps(null)} count={allCount}>
        All
      </FilterChip>

      {PROJECT_STATUSES.map((status) => (
        <FilterChip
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
        </FilterChip>
      ))}

      {(showAttention || showHidden) && (
        <span
          aria-hidden="true"
          className="hidden h-6 w-px bg-border md:block"
        />
      )}

      {showAttention && (
        <FilterChip
          {...chipProps('attention')}
          count={counts.attention}
          className="border-status-progress-dot text-status-progress-foreground"
        >
          Needs attention
        </FilterChip>
      )}

      {showHidden && (
        <FilterChip
          {...chipProps('hidden')}
          count={counts.hidden}
          className="max-md:order-2"
        >
          <EyeOffIcon className="size-3.5" aria-hidden="true" />
          Hidden
        </FilterChip>
      )}
    </nav>
  );
}
