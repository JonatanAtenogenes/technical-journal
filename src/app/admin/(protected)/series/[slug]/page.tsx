import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeftIcon, EyeOffIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getSeriesForAdmin } from '@/lib/content/series/queries';
import { createClient } from '@/lib/supabase/server';
import { SeriesActions } from '../_components/series-actions';
import { SeriesParts } from '../_components/series-parts';

export default async function AdminSeriesDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const series = await getSeriesForAdmin(supabase, slug);

  if (!series) notFound();

  const partCount = series.parts.length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="space-y-3">
        <Link
          href="/admin/series"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeftIcon className="size-4" />
          Series
        </Link>

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold">{series.title}</h1>
            <p className="text-sm break-words text-muted-foreground">
              {series.slug} · {partCount} {partCount === 1 ? 'part' : 'parts'}
              {series.hiddenPartCount > 0 && (
                <>
                  {' · '}
                  <Link
                    href={`/admin/projects?status=hidden&series=${series.slug}`}
                    className="underline underline-offset-4 hover:text-foreground"
                  >
                    {series.hiddenPartCount} hidden
                  </Link>
                </>
              )}
            </p>
          </div>
          <SeriesActions series={series} partCount={partCount} />
        </div>

        {series.description && (
          <p className="max-w-2xl text-sm">{series.description}</p>
        )}

        {series.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {series.tags.map((tag) => (
              <li key={tag}>
                <Badge variant="secondary">{tag}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      {partCount === 0 && (
        <p className="flex items-center gap-2.5 rounded-lg bg-status-progress px-3.5 py-2.5 text-sm text-status-progress-foreground">
          <EyeOffIcon className="size-4 shrink-0" aria-hidden="true" />
          Hidden on the site until it has a visible part.
        </p>
      )}

      <SeriesParts
        seriesSlug={series.slug}
        parts={series.parts}
        nextPart={series.nextPart}
      />
    </div>
  );
}
