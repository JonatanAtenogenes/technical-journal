import type { TableRow } from '@/lib/content/database';
import type {
  Series,
  SeriesDetail,
  SeriesProjectEntry,
} from '@/lib/types/project';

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
  if (parts.length > 0) {
    return Math.min(...parts.map((part) => part.start_year));
  }
  // A series without visible parts. Phase 5 stops listing these.
  return new Date().getFullYear();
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
