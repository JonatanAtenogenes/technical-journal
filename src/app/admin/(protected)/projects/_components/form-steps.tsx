import { CheckIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type FormStepsProps = {
  labels: readonly string[];
  current: number;
  // While creating, the bar shows progress. While editing, every step is
  // already filled in.
  isEditMode: boolean;
  onSelect: (step: number) => void;
  // How many things a step is missing, by position. 0 shows nothing.
  missing?: number[];
};

// The steps of the form, as tabs. The same on mobile, where the labels
// also fit: every step stays one tap away.
export function FormSteps({
  labels,
  current,
  isEditMode,
  onSelect,
  missing = [],
}: FormStepsProps) {
  return (
    <nav aria-label="Form steps">
      <ol className="flex gap-1.5">
        {labels.map((label, index) => {
          const isCurrent = index === current;
          const isDone = !isEditMode && index < current;

          return (
            <li key={label} className="flex-1">
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'flex min-h-11 w-full flex-col gap-2 rounded-sm text-left text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isCurrent
                    ? 'font-semibold'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'h-1 w-full rounded-full bg-muted',
                    (isDone || isCurrent) && 'bg-primary',
                    isEditMode && !isCurrent && 'bg-primary/30',
                  )}
                />
                <span className="flex items-center gap-1">
                  {isDone ? (
                    <CheckIcon className="size-3.5" aria-label="Done" />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                  {label}
                  {Boolean(missing[index]) && (
                    <span className="rounded-full bg-status-progress px-1.5 font-medium text-status-progress-foreground">
                      {missing[index]}
                      <span className="sr-only"> missing</span>
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
