import 'server-only';
import type { Locale } from 'next-intl';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import type { PartNavigation, Series, SeriesDetail } from '@/lib/types/project';
import { throwQueryError } from '@/lib/content/errors';
import { pickTranslation } from '@/lib/content/i18n';
import { toProject } from '@/lib/content/projects/mappers';
import {
  loadEntryChecker,
  PROJECT_CARD_COLUMNS,
} from '@/lib/content/projects/queries';
import {
  toAdminSeriesListItem,
  toPartNavigation,
  toSeries,
  toSeriesDetail,
  toSeriesFormData,
  toAdminSeriesDetail,
  toHiddenSeriesListItem,
} from './mappers';

const SERIES_LIST_COLUMNS = `
  slug, tags,
  series_i18n ( locale, title, description ),
  projects!inner ( part_number, start_year )
` as const;

// Parts reuse the project card select, so ProjectCard renders them
// exactly like standalone projects. !inner drops a series with no
// visible parts, together with the deleted_at filter on the parts.
const SERIES_DETAIL_COLUMNS = `
  slug, tags,
  series_i18n ( locale, title, description ),
  projects!inner ( part_number, ${PROJECT_CARD_COLUMNS} )
` as const;

// Visible series for the home page, newest first by their part 1.
export async function getSeriesList(
  supabase: TypedSupabaseClient,
  locale: Locale,
): Promise<Series[]> {
  const { data, error } = await supabase
    .from('series')
    .select(SERIES_LIST_COLUMNS)
    .is('deleted_at', null)
    // Filters the embedded parts. With projects!inner, a series whose
    // parts are all hidden has no rows left and is not returned.
    .is('projects.deleted_at', null);

  if (error) throwQueryError('Failed to load series', error);

  return data
    .flatMap((row) => {
      const i18n = pickTranslation(row.series_i18n, locale);
      return i18n ? [toSeries(row, i18n)] : [];
    })
    .sort((a, b) => b.startYear - a.startYear);
}

// One visible series with its visible parts in reading order.
export async function getSeries(
  supabase: TypedSupabaseClient,
  locale: Locale,
  slug: string,
): Promise<SeriesDetail | null> {
  const { data, error } = await supabase
    .from('series')
    .select(SERIES_DETAIL_COLUMNS)
    .eq('slug', slug)
    .is('deleted_at', null)
    .is('projects.deleted_at', null)
    // nullsFirst keeps today's behaviour: a part without a number
    // sorts before part 1.
    .order('part_number', { referencedTable: 'projects', nullsFirst: true })
    .maybeSingle();

  if (error) throwQueryError(`Failed to load series "${slug}"`, error);
  if (!data) return null;

  const i18n = pickTranslation(data.series_i18n, locale);
  if (!i18n) return null;

  const parts = data.projects.flatMap((part) => {
    const partI18n = pickTranslation(part.project_i18n, locale);
    return partI18n
      ? [{ project: toProject(part, partI18n), partNumber: part.part_number }]
      : [];
  });

  return toSeriesDetail(data, i18n, parts);
}

// Only what the part navigation needs: titles and slugs, no cards.
// !inner drops a series with no visible parts, as on the series page.
const PART_NAVIGATION_COLUMNS = `
  slug,
  series_i18n ( locale, title ),
  projects!inner ( slug, part_number, project_i18n ( locale, title ) )
` as const;

// The way back to a part's series and its neighbours. null when the
// series is hidden or missing this translation: the part then shows
// no series context, like a standalone project.
export async function getPartNavigation(
  supabase: TypedSupabaseClient,
  locale: Locale,
  seriesId: string,
  currentSlug: string,
): Promise<PartNavigation | null> {
  const { data, error } = await supabase
    .from('series')
    .select(PART_NAVIGATION_COLUMNS)
    .eq('id', seriesId)
    .is('deleted_at', null)
    .is('projects.deleted_at', null)
    .order('part_number', { referencedTable: 'projects', nullsFirst: true })
    .maybeSingle();

  if (error) {
    throwQueryError(`Failed to load navigation for series ${seriesId}`, error);
  }
  if (!data) return null;

  const i18n = pickTranslation(data.series_i18n, locale);
  if (!i18n) return null;

  // Same rule as the series page: a part without this translation is
  // skipped, so the links never lead to a 404.
  const parts = data.projects.flatMap((part) => {
    const partI18n = pickTranslation(part.project_i18n, locale);
    return partI18n
      ? [
          {
            slug: part.slug,
            title: partI18n.title,
            partNumber: part.part_number,
          },
        ]
      : [];
  });

  return toPartNavigation(data.slug, i18n.title, parts, currentSlug);
}

// Slugs for generateStaticParams. Called with the static client. Only
// series with at least one visible part, like the list and the page.
export async function getSeriesSlugs(
  supabase: TypedSupabaseClient,
): Promise<string[]> {
  const { data, error } = await supabase
    .from('series')
    .select('slug, projects!inner ( id )')
    .is('deleted_at', null)
    .is('projects.deleted_at', null);

  if (error) throwQueryError('Failed to load series slugs', error);

  return data.map((row) => row.slug);
}

// ---- Admin reads (session client) ----

const ADMIN_SERIES_LIST_COLUMNS = `
  id, slug, updated_at, cover_image_id,
  series_i18n!inner ( title ),
  projects ( id, status, part_number, updated_at, cover_image_id )
` as const;

const ADMIN_SERIES_DETAIL_COLUMNS = `
  id, slug, tags, cover_image_id,
  series_i18n ( locale, title, description ),
  projects (
    id, slug, status, part_number, deleted_at, cover_image_id,
    project_i18n ( locale, title )
  )
` as const;

const HIDDEN_SERIES_COLUMNS = `
  id, slug, deleted_at,
  series_i18n!inner ( title ),
  projects (
    id, slug, status, part_number, deleted_at,
    project_i18n ( locale, title )
  )
` as const;

const SERIES_EDIT_COLUMNS = `
  id, slug, tags,
  cover:cover_image_id ( id, storage_path, alt ),
  series_i18n ( locale, title, description ),
  projects ( id, slug, part_number, cover_image_id, project_i18n ( locale, title ) )
` as const;

// Visible series for the admin list with their visible parts, the ones
// worked on most recently first.
export async function listSeriesForAdmin(supabase: TypedSupabaseClient) {
  const [{ data, error }, getEntryChecks] = await Promise.all([
    supabase
      .from('series')
      .select(ADMIN_SERIES_LIST_COLUMNS)
      .is('deleted_at', null)
      .eq('series_i18n.locale', 'en')
      // Hidden parts don't count: before, the list counted them too.
      .is('projects.deleted_at', null)
      .order('part_number', { referencedTable: 'projects', nullsFirst: true }),
    loadEntryChecker(supabase),
  ]);

  if (error) throwQueryError('Failed to load series', error);

  // Sorted here because the date comes from the parts, not from a column
  // of the series.
  return data
    .map((row) => toAdminSeriesListItem(row, getEntryChecks))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

// Hidden series for the admin list with all their parts, last hidden
// first.
export async function listHiddenSeries(supabase: TypedSupabaseClient) {
  const { data, error } = await supabase
    .from('series')
    .select(HIDDEN_SERIES_COLUMNS)
    .not('deleted_at', 'is', null)
    .eq('series_i18n.locale', 'en')
    .order('deleted_at', { ascending: false })
    .order('part_number', { referencedTable: 'projects', nullsFirst: true });

  if (error) throwQueryError('Failed to load hidden series', error);

  return data.map(toHiddenSeriesListItem);
}

// A visible series with its parts in reading order, or null if it doesn't
// exist. The hidden parts come too, because the mapper counts them. Unlike
// the public page, a series without parts is returned: that's where its
// first part is added.
export async function getSeriesForAdmin(
  supabase: TypedSupabaseClient,
  slug: string,
) {
  const [{ data, error }, getEntryChecks] = await Promise.all([
    supabase
      .from('series')
      .select(ADMIN_SERIES_DETAIL_COLUMNS)
      .eq('slug', slug)
      .is('deleted_at', null)
      .order('part_number', { referencedTable: 'projects', nullsFirst: true })
      .maybeSingle(),
    loadEntryChecker(supabase),
  ]);

  if (error) throwQueryError(`Failed to load series "${slug}"`, error);

  return data ? toAdminSeriesDetail(data, getEntryChecks) : null;
}

// A visible series shaped for the edit form, or null if it doesn't exist.
export async function getSeriesForEdit(
  supabase: TypedSupabaseClient,
  slug: string,
) {
  const { data, error } = await supabase
    .from('series')
    .select(SERIES_EDIT_COLUMNS)
    .eq('slug', slug)
    .is('deleted_at', null)
    .is('projects.deleted_at', null)
    .order('part_number', { referencedTable: 'projects', nullsFirst: true })
    .maybeSingle();

  if (error) throwQueryError(`Failed to load series "${slug}"`, error);

  return data ? toSeriesFormData(data) : null;
}

// { id, slug, label } for the series picker in the project form.
// Throws instead of returning [] on failure: an empty picker would let
// a part be saved as standalone by accident.
export async function listSeriesOptions(supabase: TypedSupabaseClient) {
  const { data, error } = await supabase
    .from('series')
    .select('id, slug, series_i18n!inner ( title )')
    .is('deleted_at', null)
    .eq('series_i18n.locale', 'en')
    .order('slug');

  if (error) throwQueryError('Failed to load series options', error);

  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    label: row.series_i18n[0]?.title ?? row.slug,
  }));
}
