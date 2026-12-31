import 'server-only';
import { saveProject } from '@/lib/content/projects/commands';
import { fail, fromDatabaseError, type Result } from '@/lib/content/result';
import { saveSeries } from '@/lib/content/series/commands';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import type { ImportProject, ImportSeries } from './schema';

// Saves an entry of a file through the same commands as the forms. The
// images come later, one by one: they need the id.

export async function createSeriesFromFile(
  supabase: TypedSupabaseClient,
  { slug, tags, en, es }: ImportSeries,
): Promise<Result<{ id: string }>> {
  return saveSeries(supabase, { meta: { slug, tags }, en, es });
}

export async function createProjectFromFile(
  supabase: TypedSupabaseClient,
  entry: ImportProject,
): Promise<Result<{ id: string }>> {
  const { series_slug, en, es } = entry;
  const meta = {
    slug: entry.slug,
    status: entry.status,
    start_year: entry.start_year,
    end_year: entry.end_year,
    part_number: entry.part_number,
    tags: entry.tags,
    links: entry.links,
  };

  if (!series_slug) return saveProject(supabase, { meta, en, es });

  const { data: series, error } = await supabase
    .from('series')
    .select('id')
    .eq('slug', series_slug)
    .is('deleted_at', null)
    .maybeSingle();

  if (error) return fail(fromDatabaseError(error));
  // Also when the series of the same file has just failed.
  if (!series) return fail(`The series "${series_slug}" isn't in the journal`);

  return saveProject(supabase, {
    meta: { ...meta, series_id: series.id },
    en,
    es,
  });
}
