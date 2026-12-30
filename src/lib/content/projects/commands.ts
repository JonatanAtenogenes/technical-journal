import 'server-only';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import { fail, fromDatabaseError, ok, type Result } from '@/lib/content/result';
import type { CreateProjectInput } from './schema';

type ProjectTranslation = CreateProjectInput['en'];

function toTranslationRow(locale: 'en' | 'es', t: ProjectTranslation) {
  return {
    locale,
    title: t.title,
    description: t.description,
    category: t.category ?? null,
    part_tags: t.part_tags,
    mdx_content: t.mdx_content,
  };
}

// Creates a project (no id) or updates one (with id), together with both
// translations, in one transaction (public.save_project). Expects input
// already validated with createProjectSchema.
export async function saveProject(
  supabase: TypedSupabaseClient,
  input: CreateProjectInput,
  id?: string,
): Promise<Result<{ id: string }>> {
  const { meta, en, es } = input;

  // Optional arguments left undefined are dropped from the request, so
  // the function uses its DEFAULT NULL. That is how a cleared end year or
  // a project leaving its series becomes NULL on update.
  const { data, error } = await supabase.rpc('save_project', {
    p_id: id,
    p_slug: meta.slug,
    p_status: meta.status,
    p_start_year: meta.start_year,
    p_end_year: meta.end_year,
    p_series_id: meta.series_id || undefined,
    // A part number only means something inside a series
    p_part_number: meta.series_id ? meta.part_number : undefined,
    p_tags: meta.tags,
    p_links: meta.links,
    p_translations: [toTranslationRow('en', en), toTranslationRow('es', es)],
  });

  if (error) return fail(fromDatabaseError(error));

  return ok({ id: data });
}

// Hides a visible project. Its images and translations stay, so it can be
// restored later.
export async function hideProject(
  supabase: TypedSupabaseClient,
  id: string,
): Promise<Result> {
  const { data, error } = await supabase
    .from('projects')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .is('deleted_at', null)
    .select('id');

  if (error) return fail(fromDatabaseError(error));

  // An update that matches no rows isn't an error for Postgres; without
  // this check a missing project would be reported as hidden.
  if (data.length === 0) {
    return fail('This project no longer exists or is already hidden.');
  }

  return ok(undefined);
}

// Brings a hidden project back to the site and to the lists.
export async function restoreProject(
  supabase: TypedSupabaseClient,
  id: string,
): Promise<Result> {
  const { data: project, error: readError } = await supabase
    .from('projects')
    .select('part_number, series:series_id ( deleted_at )')
    .eq('id', id)
    .not('deleted_at', 'is', null)
    .maybeSingle();

  if (readError) return fail(fromDatabaseError(readError));
  if (!project) {
    return fail('This project no longer exists or is already visible.');
  }

  // On its own it would be a part of a series the site doesn't have.
  if (project.series?.deleted_at) {
    return fail('Its series is hidden. Restore the series first.');
  }

  const { error } = await supabase
    .from('projects')
    .update({ deleted_at: null })
    .eq('id', id);

  // Restoring only touches one unique rule: the part number, which another
  // part may have taken in the meantime.
  if (error?.code === '23505') {
    return fail(
      `The series already has a visible part ${project.part_number}. Change the number of that one, then restore this one.`,
    );
  }

  return error ? fail(fromDatabaseError(error)) : ok(undefined);
}
