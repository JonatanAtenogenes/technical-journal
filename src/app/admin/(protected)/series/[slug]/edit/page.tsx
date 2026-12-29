import { notFound } from 'next/navigation';
import { getSeriesForEdit } from '@/lib/content/series/queries';
import { listKnownTags } from '@/lib/content/tags/queries';
import { createClient } from '@/lib/supabase/server';
import { SeriesForm } from '../../_components/series-form';

// Creating a series lands here with ?created, to go on with its cover. A
// part links to it with ?step=cover.
export default async function EditSeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    created?: string | string[];
    step?: string | string[];
  }>;
}) {
  const [{ slug }, { created, step }] = await Promise.all([
    params,
    searchParams,
  ]);
  const supabase = await createClient();
  const [series, knownTags] = await Promise.all([
    getSeriesForEdit(supabase, slug),
    listKnownTags(supabase),
  ]);

  if (!series) notFound();

  return (
    <div className="mx-auto max-w-6xl">
      <SeriesForm
        title="Edit series"
        back={{
          href: `/admin/series/${series.meta.slug}`,
          label: series.en.title || series.meta.slug,
        }}
        knownTags={knownTags}
        initialData={series}
        justCreated={created !== undefined}
        startOnCover={created !== undefined || step === 'cover'}
      />
    </div>
  );
}
