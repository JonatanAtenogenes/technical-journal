import Link from 'next/link';
import { EyeOffIcon, PlusIcon } from 'lucide-react';
import { FilterChip } from '@/app/admin/(protected)/_components/filter-chip';
import { Button } from '@/components/ui/button';
import {
  listHiddenSeries,
  listSeriesForAdmin,
} from '@/lib/content/series/queries';
import { createClient } from '@/lib/supabase/server';
import { HiddenSeriesCard } from './_components/hidden-series-card';
import { SeriesCard } from './_components/series-card';

export default async function AdminSeriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const { status } = await searchParams;
  const showsHidden = status === 'hidden';

  const supabase = await createClient();
  const [series, hidden] = await Promise.all([
    listSeriesForAdmin(supabase),
    listHiddenSeries(supabase),
  ]);
  const partCount = series.reduce((total, s) => total + s.parts.length, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex items-center justify-between gap-4">
        {/* The count goes under the title on narrow screens */}
        <div className="flex flex-wrap items-baseline gap-x-2.5">
          <h1 className="text-2xl font-semibold">Series</h1>
          <span className="text-sm text-muted-foreground">
            {series.length} series · {partCount} parts
          </span>
        </div>
        <Button nativeButton={false} render={<Link href="/admin/series/new" />}>
          <PlusIcon data-icon="inline-start" />
          New series
        </Button>
      </div>

      {/* Only when there's something to choose, or it's already chosen */}
      {(hidden.length > 0 || showsHidden) && (
        <nav aria-label="Filter series" className="flex gap-2">
          <FilterChip
            href="/admin/series"
            active={!showsHidden}
            count={series.length}
          >
            Active
          </FilterChip>
          <FilterChip
            href="/admin/series?status=hidden"
            active={showsHidden}
            count={hidden.length}
          >
            <EyeOffIcon className="size-3.5" aria-hidden="true" />
            Hidden
          </FilterChip>
        </nav>
      )}

      {(showsHidden ? hidden : series).length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">
          {showsHidden ? 'Nothing is hidden.' : 'No series yet.'}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
          {showsHidden
            ? hidden.map((s) => <HiddenSeriesCard key={s.id} series={s} />)
            : series.map((s) => <SeriesCard key={s.id} series={s} />)}
        </ul>
      )}
    </div>
  );
}
