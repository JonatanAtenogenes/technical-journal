import type { ProjectStatus } from '@/lib/content/projects/constants';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<ProjectStatus, string> = {
  completed: 'bg-status-completed text-status-completed-foreground',
  'in-progress': 'bg-status-progress text-status-progress-foreground',
  paused: 'bg-muted text-muted-foreground',
  archived: 'bg-muted text-muted-foreground',
};

// Solid color of each status: the dot here and the segments of PartsBar.
export const STATUS_COLORS: Record<ProjectStatus, string> = {
  completed: 'bg-status-completed-dot',
  'in-progress': 'bg-status-progress-dot',
  paused: 'bg-muted-foreground',
  archived: 'bg-muted-foreground/50',
};

// The colored dot alone, for places that show a status without the badge.
// Decorative: the status name is always written next to it.
export function StatusDot({ status }: { status: ProjectStatus }) {
  return (
    <span
      aria-hidden="true"
      className={cn('size-1.5 shrink-0 rounded-full', STATUS_COLORS[status])}
    />
  );
}

type StatusBadgeProps = {
  status: ProjectStatus;
  // The text comes from outside: the admin is only in English, the public
  // site translates it.
  label: string;
};

export default function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-5.5 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap',
        STATUS_STYLES[status],
      )}
    >
      <StatusDot status={status} />
      {label}
    </span>
  );
}
