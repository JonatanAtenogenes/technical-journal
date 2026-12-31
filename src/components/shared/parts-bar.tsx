import { STATUS_COLORS } from '@/components/shared/status-badge';
import type { ProjectStatus } from '@/lib/content/projects/constants';
import { cn } from '@/lib/utils';

type PartsBarProps = {
  // In reading order.
  parts: { id: string; status: ProjectStatus }[];
};

// One segment per part, colored by its status. Decorative: whoever uses
// it writes the same information next to it.
export default function PartsBar({ parts }: PartsBarProps) {
  return (
    <div aria-hidden="true" className="flex gap-0.5">
      {parts.map((part) => (
        <span
          key={part.id}
          className={cn(
            'h-1.5 flex-1 rounded-full',
            STATUS_COLORS[part.status],
          )}
        />
      ))}
      {/* A series without parts still shows an empty track */}
      {parts.length === 0 && (
        <span className="h-1.5 flex-1 rounded-full bg-muted" />
      )}
    </div>
  );
}
