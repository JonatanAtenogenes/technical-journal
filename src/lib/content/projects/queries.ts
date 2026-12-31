import 'server-only';
import type { Locale } from 'next-intl';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import type { Project } from '@/lib/types/project';
import { throwQueryError } from '@/lib/content/errors';
import { pickTranslation } from '@/lib/content/i18n';
import {
  toAdminProjectListItem,
  toProject,
  toProjectFormData,
} from './mappers';
import { createEntryChecker, hasAnyCover } from './checks';

// Selects live next to the functions that use them. `as const` keeps the
// literal type, which is what lets supabase-js infer the row shape.
// Also embedded by the series queries for the parts of a series.
//
// series_cover has its own name because the tag index embeds the series
// too, with other columns.
export const PROJECT_CARD_COLUMNS = `
  slug, status, start_year, end_year, tags, links,
  cover:cover_image_id ( storage_path ),
  series_cover:series_id ( cover:cover_image_id ( storage_path ) ),
  project_i18n ( locale, title, description, category, part_tags )
` as const;

const PROJECT_DETAIL_COLUMNS = `
  id, slug, status, start_year, end_year, tags, links, series_id, part_number,
  cover:cover_image_id ( storage_path ),
  series_cover:series_id ( cover:cover_image_id ( storage_path ) ),
  project_i18n ( locale, title, description, category, part_tags, mdx_content )
` as const;

export type ProjectPageData = {
  project: Project;
  mdxContent: string;
  projectId: string;
  seriesId: string | null;
  partNumber: number | null;
};

// One visible project by slug. null means "doesn't exist in this locale"
// and the page turns it into a 404; a failed query throws instead.
export async function getProject(
  supabase: TypedSupabaseClient,
  locale: Locale,
  slug: string,
): Promise<ProjectPageData | null> {
  const { data, error } = await supabase
    .from('projects')
    .select(PROJECT_DETAIL_COLUMNS)
    .eq('slug', slug)
    .is('deleted_at', null)
    .maybeSingle();

  if (error) throwQueryError(`Failed to load project "${slug}"`, error);
  if (!data) return null;

  const i18n = pickTranslation(data.project_i18n, locale);
  if (!i18n) return null;

  return {
    project: toProject(data, i18n),
    mdxContent: i18n.mdx_content,
    projectId: data.id,
    seriesId: data.series_id,
    partNumber: data.part_number,
  };
}

// Visible projects outside any series, newest first. Parts of a series
// are listed inside their series instead. Every status is public.
export async function getStandaloneProjects(
  supabase: TypedSupabaseClient,
  locale: Locale,
): Promise<Project[]> {
  const { data, error } = await supabase
    .from('projects')
    .select(PROJECT_CARD_COLUMNS)
    .is('deleted_at', null)
    .is('series_id', null)
    .order('start_year', { ascending: false });

  if (error) throwQueryError('Failed to load projects', error);

  // flatMap skips projects without this translation in one pass,
  // without a separate null filter.
  return data.flatMap((row) => {
    const i18n = pickTranslation(row.project_i18n, locale);
    return i18n ? [toProject(row, i18n)] : [];
  });
}

// Slugs for generateStaticParams. Called with the static client.
export async function getProjectSlugs(
  supabase: TypedSupabaseClient,
): Promise<string[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('slug')
    .is('deleted_at', null);

  if (error) throwQueryError('Failed to load project slugs', error);

  return data.map((row) => row.slug);
}

// ---- Admin reads (session client) ----

const ADMIN_PROJECT_LIST_COLUMNS = `
  id, slug, status, updated_at, deleted_at, part_number, cover_image_id,
  series:series_id ( slug, deleted_at, cover_image_id, series_i18n ( locale, title ) ),
  project_i18n!inner ( title )
` as const;

const PROJECT_EDIT_COLUMNS = `
  id, slug, status, start_year, end_year, series_id, part_number, tags, links,
  cover:cover_image_id ( id, storage_path, alt ),
  series:series_id ( slug, cover:cover_image_id ( storage_path ) ),
  project_i18n ( locale, title, description, category, part_tags, mdx_content )
` as const;

// Loads what the entry checks need and returns the function that runs
// them. The filters run in the database, so a list doesn't download every
// body: only the ones that use images travel.
export async function loadEntryChecker(supabase: TypedSupabaseClient) {
  const [written, withImages, images] = await Promise.all([
    supabase
      .from('project_i18n')
      .select('project_id, locale')
      .neq('mdx_content', ''),
    supabase
      .from('project_i18n')
      .select('project_id, mdx_content')
      .like('mdx_content', '%<ProjectImage%'),
    supabase
      .from('images')
      .select('project_id, slot_key')
      .eq('kind', 'content'),
  ]);

  const error = written.error ?? withImages.error ?? images.error;
  if (error) throwQueryError('Failed to load entry checks', error);

  return createEntryChecker({
    written: written.data ?? [],
    withImages: withImages.data ?? [],
    images: images.data ?? [],
  });
}

// Visible projects for the admin list, last edited first.
export async function listProjectsForAdmin(supabase: TypedSupabaseClient) {
  const [{ data, error }, getEntryChecks] = await Promise.all([
    supabase
      .from('projects')
      .select(ADMIN_PROJECT_LIST_COLUMNS)
      .is('deleted_at', null)
      // With !inner, this keeps only projects that have an English row,
      // and embeds just that row.
      .eq('project_i18n.locale', 'en')
      .order('updated_at', { ascending: false }),
    loadEntryChecker(supabase),
  ]);

  if (error) throwQueryError('Failed to load projects', error);

  return data.map((row) =>
    toAdminProjectListItem(
      row,
      getEntryChecks({ id: row.id, hasCover: hasAnyCover(row, row.series) }),
    ),
  );
}

// Hidden projects for the admin list, last hidden first. They carry no
// checks: there's nothing to fix in an entry that isn't on the site.
export async function listHiddenProjects(supabase: TypedSupabaseClient) {
  const { data, error } = await supabase
    .from('projects')
    .select(ADMIN_PROJECT_LIST_COLUMNS)
    .not('deleted_at', 'is', null)
    .eq('project_i18n.locale', 'en')
    .order('deleted_at', { ascending: false });

  if (error) throwQueryError('Failed to load hidden projects', error);

  return data.map((row) => toAdminProjectListItem(row, []));
}

// Category of the last part of each series, by series id: a new part
// starts with it.
export async function listSeriesCategories(supabase: TypedSupabaseClient) {
  const { data, error } = await supabase
    .from('projects')
    .select('series_id, project_i18n ( locale, category )')
    .is('deleted_at', null)
    .not('series_id', 'is', null)
    .order('part_number', { ascending: true, nullsFirst: true });

  if (error) throwQueryError('Failed to load series categories', error);

  // In reading order, so the last part is the one that stays.
  return new Map(
    data.map((row) => [
      row.series_id,
      {
        en: pickTranslation(row.project_i18n, 'en')?.category ?? '',
        es: pickTranslation(row.project_i18n, 'es')?.category ?? '',
      },
    ]),
  );
}

// A visible project shaped for the edit form, or null if it doesn't
// exist. Unlike .single(), maybeSingle() keeps "not found" (null) apart
// from a failed query (error), so only the first becomes a 404.
export async function getProjectForEdit(
  supabase: TypedSupabaseClient,
  slug: string,
) {
  const { data, error } = await supabase
    .from('projects')
    .select(PROJECT_EDIT_COLUMNS)
    .eq('slug', slug)
    .is('deleted_at', null)
    .maybeSingle();

  if (error) throwQueryError(`Failed to load project "${slug}"`, error);

  return data ? toProjectFormData(data) : null;
}
