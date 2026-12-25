import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { listSeriesForAdmin } from '@/lib/content/series/queries';
import { createClient } from '@/lib/supabase/server';
import { SeriesCard } from './_components/series-card';

export default async function AdminSeriesPage() {
  const supabase = await createClient();
  const series = await listSeriesForAdmin(supabase);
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

      {series.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">
          No series yet.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
          {series.map((s) => (
            <SeriesCard key={s.id} series={s} />
          ))}
        </ul>
      )}
    </div>
  );
}
