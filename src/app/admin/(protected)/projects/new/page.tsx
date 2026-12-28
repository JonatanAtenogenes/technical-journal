import { getNextPartNumber } from '@/lib/content/projects/admin-list';
import {
  listProjectsForAdmin,
  listSeriesCategories,
} from '@/lib/content/projects/queries';
import { listSeriesOptions } from '@/lib/content/series/queries';
import { listKnownTags } from '@/lib/content/tags/queries';
import { getCurrentYear } from '@/lib/format-admin-date';
import { createClient } from '@/lib/supabase/server';
import { getBackLink } from '../_components/form-page-header';
import { ProjectForm } from '../_components/project-form';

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
  const [allSeries, projects, categories, knownTags] = await Promise.all([
    listSeriesOptions(supabase),
    listProjectsForAdmin(supabase),
    listSeriesCategories(supabase),
    listKnownTags(supabase),
  ]);

  // Every series carries its next part and its category: picking another
  // one in the form sets them too.
  const seriesOptions = allSeries.map((option) => ({
    ...option,
    nextPart: getNextPartNumber(projects, option.slug),
    category: categories.get(option.id),
  }));

  // An unknown series just opens the empty form.
  const series = seriesOptions.find((option) => option.slug === seriesSlug);

  return (
    <div className="mx-auto max-w-6xl">
      {/* key: the form reads its defaults only once, so another series
          needs a fresh form. */}
      <ProjectForm
        key={series?.id}
        title="New project"
        back={getBackLink(series)}
        seriesOptions={seriesOptions}
        knownTags={knownTags}
        currentYear={getCurrentYear()}
        defaults={{
          seriesId: series?.id,
          partNumber: series?.nextPart,
          category: series?.category,
        }}
      />
    </div>
  );
}
