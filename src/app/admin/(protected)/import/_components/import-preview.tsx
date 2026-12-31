import Link from 'next/link';
import {
  CheckIcon,
  LoaderCircleIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react';
import type { ImportRow } from '@/lib/content/transfer/format';
import { isCreated, type EntryUpdate } from '@/lib/content/transfer/run-import';
import { cn } from '@/lib/utils';

// A row of the preview, or what happened with it once the import starts.
export type ShownRow = ImportRow | (Omit<ImportRow, 'outcome'> & EntryUpdate);
type Outcome = ShownRow['outcome'];

const OUTCOMES = {
  create: {
    label: 'Will be created',
    icon: CheckIcon,
    className: 'bg-status-completed text-status-completed-foreground',
  },
  skip: {
    label: 'Skipped',
    icon: XIcon,
    className: 'bg-muted text-muted-foreground',
  },
  fix: {
    label: 'Fix the file',
    icon: TriangleAlertIcon,
    className: 'bg-status-progress text-status-progress-foreground',
  },
  importing: {
    label: 'Importing',
    icon: LoaderCircleIcon,
    className: 'bg-muted text-foreground',
  },
  done: {
    label: 'Created',
    icon: CheckIcon,
    className: 'bg-status-completed text-status-completed-foreground',
  },
  partial: {
    label: 'Images missing',
    icon: TriangleAlertIcon,
    className: 'bg-status-progress text-status-progress-foreground',
  },
  failed: {
    label: 'Failed',
    icon: XIcon,
    className: 'bg-destructive/10 text-destructive',
  },
} satisfies Record<Outcome, unknown>;

// One row per entry of the files. The same list on mobile and desktop:
// each row is a card that becomes four columns from md up.
export function ImportPreview({
  rows,
  hasStarted,
}: {
  rows: ShownRow[];
  hasStarted: boolean;
}) {
  const count = (outcome: Outcome) =>
    rows.filter((row) => row.outcome === outcome).length;
  const failed = count('failed');
  const created = rows.filter((row) => isCreated(row.outcome)).length;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="font-semibold">{hasStarted ? 'Result' : 'Preview'}</h2>
        <p className="flex flex-wrap gap-x-4 text-sm">
          <span>
            <strong>{hasStarted ? created : count('create')}</strong>{' '}
            {hasStarted ? 'created' : 'will be created'}
          </span>
          {failed > 0 && (
            <span className="text-destructive">
              <strong>{failed}</strong> failed
            </span>
          )}
          <span className="text-muted-foreground">
            <strong>{count('skip')}</strong> skipped
          </span>
          <span
            className={
              count('fix') > 0
                ? 'text-status-progress-foreground'
                : 'text-muted-foreground'
            }
          >
            <strong>{count('fix')}</strong> to fix
          </span>
        </p>
      </div>

      <ul className="space-y-2 md:space-y-0 md:overflow-hidden md:rounded-lg md:border md:bg-card">
        {rows.map((row) => (
          <li
            key={`${row.kind}-${row.index}`}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-lg border bg-card p-3 md:grid-cols-[5rem_1.2fr_1fr_8.5rem] md:rounded-none md:border-x-0 md:border-t-0 md:px-4 md:py-2.5 md:last:border-b-0"
          >
            <span className="justify-self-start rounded-md bg-status-completed px-1.5 py-0.5 text-xs font-semibold text-status-completed-foreground">
              {getKindLabel(row)}
            </span>
            <OutcomeBadge outcome={row.outcome} />
            <div className="col-span-2 min-w-0 md:order-1 md:col-span-1">
              <p className="text-sm font-medium break-words">
                {isCreated(row.outcome) ? (
                  <Link href={getHref(row)} className="hover:underline">
                    {row.title}
                  </Link>
                ) : (
                  row.title
                )}
              </p>
              <p className="font-mono text-xs break-all text-muted-foreground">
                {row.seriesSlug && `${row.seriesSlug} / `}
                {row.slug || 'no slug'}
              </p>
            </div>
            <p
              className={cn(
                'col-span-2 min-w-0 text-xs break-words text-muted-foreground md:order-2 md:col-span-1 md:text-sm',
                (row.outcome === 'fix' || row.outcome === 'partial') &&
                  'text-status-progress-foreground',
                row.outcome === 'failed' && 'text-destructive',
              )}
            >
              {row.note}
            </p>
          </li>
        ))}
      </ul>

      {!hasStarted && (
        <p className="text-xs text-muted-foreground">
          Nothing is saved until you import. An entry to fix doesn&apos;t stop
          the others: correct the file and choose it again.
        </p>
      )}
    </section>
  );
}

const getHref = ({ kind, slug }: ShownRow) =>
  `/admin/${kind === 'series' ? 'series' : 'projects'}/${slug}`;

function getKindLabel({ kind, seriesSlug, partNumber }: ShownRow) {
  if (kind === 'series') return 'Series';
  if (!seriesSlug) return 'Project';
  return partNumber === null ? 'Part' : `Part ${partNumber}`;
}

function OutcomeBadge({ outcome }: { outcome: Outcome }) {
  const { label, icon: Icon, className } = OUTCOMES[outcome];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 justify-self-end rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap md:order-3',
        className,
      )}
    >
      <Icon
        className={cn('size-3', outcome === 'importing' && 'animate-spin')}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
