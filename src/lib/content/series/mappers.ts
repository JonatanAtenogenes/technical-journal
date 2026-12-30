import type { TableRow } from '@/lib/content/database';
import type {
  PartLink,
  PartNavigation,
  Series,
  SeriesDetail,
  SeriesProjectEntry,
} from '@/lib/types/project';
import { pickTranslation } from '@/lib/content/i18n';
import { nextPartNumber } from '@/lib/content/projects/admin-list';
import { hasAnyCover, type EntryChecker } from '@/lib/content/projects/checks';

type SeriesBaseRow = Pick<TableRow<'series'>, 'slug' | 'tags'>;

export type SeriesTranslationRow = Pick<
  TableRow<'series_i18n'>,
  'title' | 'description'
>;

// Only what's needed to count the visible parts and order the series.
export type SeriesListRow = SeriesBaseRow & {
  projects: Pick<TableRow<'projects'>, 'part_number' | 'start_year'>[];
};

// series.start_year doesn't exist: a series is placed by the start year
// of its part 1. If part 1 is hidden, the earliest visible part is used,
// so the series keeps its place instead of jumping around.
function seriesStartYear(parts: SeriesListRow['projects']): number {
  const partOne = parts.find((part) => part.part_number === 1);
  if (partOne) return partOne.start_year;

  // The list query only returns series with visible parts (projects!inner),
  // so an empty list means that query changed. Failing loudly beats
  // inventing a year that would hide the problem.
  if (parts.length === 0) {
    throw new Error('seriesStartYear: series has no visible parts');
  }

  return Math.min(...parts.map((part) => part.start_year));
}

export function toSeries(
  row: SeriesListRow,
  i18n: SeriesTranslationRow,
): Series {
  return {
    slug: row.slug,
    tags: row.tags,
    title: i18n.title,
    description: i18n.description,
    partCount: row.projects.length,
    startYear: seriesStartYear(row.projects),
  };
}

export function toSeriesDetail(
  row: SeriesBaseRow,
  i18n: SeriesTranslationRow,
  parts: SeriesProjectEntry[],
): SeriesDetail {
  return {
    slug: row.slug,
    tags: row.tags,
    title: i18n.title,
    description: i18n.description,
    projects: parts,
  };
}

// Neighbours of the current part. parts is already in reading order and
// holds only visible parts translated into the page's locale.
export function toPartNavigation(
  seriesSlug: string,
  seriesTitle: string,
  parts: PartLink[],
  currentSlug: string,
): PartNavigation {
  const index = parts.findIndex((part) => part.slug === currentSlug);

  return {
    seriesSlug,
    seriesTitle,
    previous: index > 0 ? (parts[index - 1] ?? null) : null,
    next: index >= 0 ? (parts[index + 1] ?? null) : null,
  };
}

// ---- Admin ----

export type AdminSeriesListRow = Pick<
  TableRow<'series'>,
  'id' | 'slug' | 'updated_at' | 'cover_image_id'
> & {
  series_i18n: Pick<TableRow<'series_i18n'>, 'title'>[];
  projects: Pick<
    TableRow<'projects'>,
    'id' | 'status' | 'part_number' | 'updated_at' | 'cover_image_id'
  >[];
};

// Same rule for the parts in the list and in the series page.
function getPartChecks(
  part: Pick<TableRow<'projects'>, 'id' | 'cover_image_id'>,
  series: Pick<TableRow<'series'>, 'cover_image_id'>,
  getEntryChecks: EntryChecker,
) {
  return getEntryChecks({
    id: part.id,
    hasCover: hasAnyCover(part, series),
  });
}

export function toAdminSeriesListItem(
  row: AdminSeriesListRow,
  getEntryChecks: EntryChecker,
) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.series_i18n[0]?.title ?? row.slug,
    // Only visible parts arrive, in reading order: the query does both.
    parts: row.projects.map((part) => ({ id: part.id, status: part.status })),
    // Parts with something to fix.
    attentionCount: row.projects.filter(
      (part) => getPartChecks(part, row, getEntryChecks).length > 0,
    ).length,
    nextPart: nextPartNumber(row.projects.map((part) => part.part_number)),
    // Last change to the series or any of its parts. ISO dates from the
    // same source compare correctly as text.
    updatedAt: row.projects.reduce(
      (latest, part) => (part.updated_at > latest ? part.updated_at : latest),
      row.updated_at,
    ),
  };
}

export type AdminSeriesListItem = ReturnType<typeof toAdminSeriesListItem>;

export type HiddenSeriesListRow = Pick<
  TableRow<'series'>,
  'id' | 'slug' | 'deleted_at'
> & {
  series_i18n: Pick<TableRow<'series_i18n'>, 'title'>[];
  projects: (Pick<
    TableRow<'projects'>,
    'id' | 'slug' | 'status' | 'part_number' | 'deleted_at'
  > & {
    project_i18n: Pick<TableRow<'project_i18n'>, 'locale' | 'title'>[];
  })[];
};

export function toHiddenSeriesListItem(row: HiddenSeriesListRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.series_i18n[0]?.title ?? row.slug,
    hiddenAt: row.deleted_at,
    parts: row.projects.map((part) => ({
      id: part.id,
      status: part.status,
      partNumber: part.part_number,
      title: pickTranslation(part.project_i18n, 'en')?.title ?? part.slug,
    })),
    // Parts hidden along with the series have its same date, and those are
    // the ones the database brings back (cascade_series_soft_delete).
    returningCount: row.projects.filter(
      (part) => part.deleted_at === row.deleted_at,
    ).length,
  };
}

export type HiddenSeriesListItem = ReturnType<typeof toHiddenSeriesListItem>;

type SeriesEditTranslationRow = Pick<
  TableRow<'series_i18n'>,
  'locale' | 'title' | 'description'
>;

export type SeriesEditRow = Pick<TableRow<'series'>, 'id' | 'slug' | 'tags'> & {
  series_i18n: SeriesEditTranslationRow[];
};

function toFormTranslation(row: SeriesEditTranslationRow | undefined) {
  return {
    title: row?.title ?? '',
    description: row?.description ?? '',
  };
}

export type SeriesFormRow = SeriesEditRow & {
  cover: Pick<TableRow<'images'>, 'id' | 'storage_path' | 'alt'> | null;
  projects: (Pick<
    TableRow<'projects'>,
    'id' | 'slug' | 'part_number' | 'cover_image_id'
  > & {
    project_i18n: Pick<TableRow<'project_i18n'>, 'locale' | 'title'>[];
  })[];
};

// Shapes a series row into the edit form's initialData.
export function toSeriesFormData(row: SeriesFormRow) {
  return {
    id: row.id,
    meta: { slug: row.slug, tags: row.tags },
    en: toFormTranslation(pickTranslation(row.series_i18n, 'en')),
    es: toFormTranslation(pickTranslation(row.series_i18n, 'es')),
    cover: row.cover,
    // Visible parts, in reading order: the ones that share the cover.
    parts: row.projects.map((part) => ({
      id: part.id,
      partNumber: part.part_number,
      title: pickTranslation(part.project_i18n, 'en')?.title ?? part.slug,
      hasOwnCover: part.cover_image_id !== null,
    })),
  };
}

export type SeriesFormData = ReturnType<typeof toSeriesFormData>;

export type AdminSeriesDetailRow = SeriesEditRow & {
  cover_image_id: string | null;
  projects: (Pick<
    TableRow<'projects'>,
    'id' | 'slug' | 'status' | 'part_number' | 'deleted_at' | 'cover_image_id'
  > & {
    project_i18n: Pick<TableRow<'project_i18n'>, 'locale' | 'title'>[];
  })[];
};

// The series page of the admin, in English like the rest of it.
export function toAdminSeriesDetail(
  row: AdminSeriesDetailRow,
  getEntryChecks: EntryChecker,
) {
  const i18n = pickTranslation(row.series_i18n, 'en');
  const visibleParts = row.projects.filter((part) => part.deleted_at === null);

  return {
    id: row.id,
    slug: row.slug,
    tags: row.tags,
    title: i18n?.title ?? row.slug,
    description: i18n?.description ?? '',
    parts: visibleParts.map((part) => ({
      id: part.id,
      slug: part.slug,
      status: part.status,
      partNumber: part.part_number,
      title: pickTranslation(part.project_i18n, 'en')?.title ?? part.slug,
      checks: getPartChecks(part, row, getEntryChecks),
    })),
    hiddenPartCount: row.projects.length - visibleParts.length,
    nextPart: nextPartNumber(visibleParts.map((part) => part.part_number)),
  };
}

export type AdminSeriesDetail = ReturnType<typeof toAdminSeriesDetail>;
