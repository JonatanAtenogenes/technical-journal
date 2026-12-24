import type { ProjectStatus } from '@/lib/content/projects/constants';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<ProjectStatus, string> = {
  completed: 'bg-status-completed text-status-completed-foreground',
  'in-progress': 'bg-status-progress text-status-progress-foreground',
  paused: 'bg-muted text-foreground',
  archived: 'bg-muted text-muted-foreground',
};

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
      {/* bg-current: the dot always matches the text color */}
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
