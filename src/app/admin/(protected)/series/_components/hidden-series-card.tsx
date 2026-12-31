import { RestoreButton } from '@/app/admin/(protected)/_components/restore-button';
import PartsBar from '@/components/shared/parts-bar';
import type { HiddenSeriesListItem } from '@/lib/content/series/mappers';
import { formatAdminDate } from '@/lib/format-admin-date';
import { deleteHiddenSeries, restoreHiddenSeries } from '../actions';
import { DeleteForeverButton } from '@/app/admin/(protected)/_components/delete-forever-button';

function countParts(count: number): string {
  return `${count} ${count === 1 ? 'part' : 'parts'}`;
}

// Says which parts come back, because it isn't always all of them.
function describeRestore({
  parts,
  returningCount,
}: HiddenSeriesListItem): string {
  const staying = parts.length - returningCount;

  const returning =
    returningCount > 0
      ? `It goes back to the site with ${countParts(returningCount)}.`
      : 'It comes back without parts, so the site shows it once it has one.';

  if (staying === 0) return returning;

  return staying === 1
    ? `${returning} The part that was hidden on its own stays hidden.`
    : `${returning} The ${staying} parts that were hidden on their own stay hidden.`;
}

// Same card as a visible series, without the links: a hidden series has no
// page to open.
export function HiddenSeriesCard({ series }: { series: HiddenSeriesListItem }) {
  return (
    <li className="flex flex-col gap-2.5 rounded-lg border bg-card p-4">
      <div className="min-w-0">
        <h2 className="truncate font-semibold" title={series.title}>
          {series.title}
        </h2>
        <p className="truncate text-xs text-muted-foreground">{series.slug}</p>
      </div>

      <PartsBar parts={series.parts} />

      <div className="mt-auto flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {countParts(series.parts.length)}
          {series.hiddenAt && ` · Hidden ${formatAdminDate(series.hiddenAt)}`}
        </span>
        <div className="flex items-center gap-1.5">
          <DeleteForeverButton
            kind="series"
            title={series.title}
            slug={series.slug}
            parts={series.parts}
            deleteForever={deleteHiddenSeries.bind(null, series.id)}
          />
          <RestoreButton
            kind="series"
            title={series.title}
            description={describeRestore(series)}
            restore={restoreHiddenSeries.bind(null, series.id)}
          />
        </div>
      </div>
    </li>
  );
}
