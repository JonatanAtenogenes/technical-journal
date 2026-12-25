import { ProjectForm } from '@/app/admin/(protected)/projects/_components/project-form';
import { getNextPartNumber } from '@/lib/content/projects/admin-list';
import { listProjectsForAdmin } from '@/lib/content/projects/queries';
import { listSeriesOptions } from '@/lib/content/series/queries';
import { createClient } from '@/lib/supabase/server';
import { getCurrentYear } from '@/lib/format-admin-date';

// /admin/projects/new?series=<slug> opens the form with that series and
// its next part already set. The number is worked out here instead of
// traveling in the URL, so an old link never proposes a part that exists.
export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ series?: string | string[] }>;
}) {
  const { series: seriesSlug } = await searchParams;
  const supabase = await createClient();
  const [seriesOptions, projects] = await Promise.all([
    listSeriesOptions(supabase),
    seriesSlug ? listProjectsForAdmin(supabase) : [],
  ]);

  // An unknown series just opens the empty form.
  const series = seriesOptions.find((option) => option.slug === seriesSlug);
  const nextPart = series && getNextPartNumber(projects, series.slug);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">
        {series ? `New part ${nextPart} · ${series.label}` : 'New project'}
      </h1>
      {/* key: the form reads its defaults only once, so another series
          needs a fresh form. */}
      <ProjectForm
        key={series?.id}
        seriesOptions={seriesOptions}
        defaults={{
          startYear: getCurrentYear(),
          seriesId: series?.id,
          partNumber: nextPart,
        }}
      />
    </div>
  );
}
