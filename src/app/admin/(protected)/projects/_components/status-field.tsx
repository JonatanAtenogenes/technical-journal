import { StatusDot } from '@/components/shared/status-badge';
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  type ProjectStatus,
} from '@/lib/content/projects/constants';

type StatusFieldProps = {
  value: ProjectStatus;
  onChange: (status: ProjectStatus) => void;
};

// All the statuses in view instead of behind a select. Real radio inputs,
// visually hidden: the browser gives the arrow keys for free. Two rows on
// mobile, where the four don't fit in one.
export function StatusField({ value, onChange }: StatusFieldProps) {
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm leading-none font-medium">Status</legend>
      <div className="grid grid-cols-2 gap-0.5 rounded-3xl bg-input/50 p-0.5 sm:grid-cols-4">
        {PROJECT_STATUSES.map((status) => (
          <label
            key={status}
            className="flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground has-checked:bg-background has-checked:font-medium has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name="status"
              value={status}
              checked={value === status}
              onChange={() => onChange(status)}
              className="sr-only"
            />
            <StatusDot status={status} />
            {PROJECT_STATUS_LABELS[status]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
