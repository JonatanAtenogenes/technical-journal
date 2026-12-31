import { PROJECT_STATUSES } from './constants';
import type { AdminProjectListItem } from './mappers';

// Filtering, sorting and paging for the admin's "All entries" page. Pure
// functions over the full list: with a few dozen entries that's cheaper
// than one query per filter, and the status chips need every count anyway.

export const PAGE_SIZE = 10;

export const SORT_LABELS = {
  updated: 'Last updated',
  title: 'Title',
  series: 'Series and part',
} as const;
export type AdminListSort = keyof typeof SORT_LABELS;

// Value of the series filter for entries outside any series. Slugs are
// kebab-case, so the underscore keeps it from matching a real one.
export const STANDALONE = '_standalone';

// The chips: every status, plus the entries with something to fix and the
// hidden ones.
export const LIST_FILTERS = [
  ...PROJECT_STATUSES,
  'attention',
  'hidden',
] as const;
export type AdminListFilter = (typeof LIST_FILTERS)[number];

export type AdminListParams = {
  q: string;
  status: AdminListFilter | null;
  series: string | null;
  sort: AdminListSort;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

// The URL can be typed by hand, so anything unknown falls back to its
// default instead of failing.
export function parseAdminListParams(raw: RawParams): AdminListParams {
  const read = (key: string) => {
    const value = raw[key];
    return (Array.isArray(value) ? value[0] : value) ?? '';
  };

  const status = read('status');
  const sort = read('sort');
  const page = Number(read('page'));

  return {
    q: read('q').trim(),
    status: LIST_FILTERS.find((filter) => filter === status) ?? null,
    series: read('series') || null,
    sort: Object.hasOwn(SORT_LABELS, sort)
      ? (sort as AdminListSort)
      : 'updated',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

// Link to the list with some params changed. Defaults are left out to
// keep the URL short, and any change other than the page goes back to
// page 1: page 4 may not exist with the new filter.
export function adminListHref(
  current: AdminListParams,
  changes: Partial<AdminListParams>,
): string {
  const next = { ...current, page: 1, ...changes };
  const search = new URLSearchParams();

  if (next.q) search.set('q', next.q);
  if (next.status) search.set('status', next.status);
  if (next.series) search.set('series', next.series);
  if (next.sort !== 'updated') search.set('sort', next.sort);
  if (next.page > 1) search.set('page', String(next.page));

  const query = search.toString();
  return query ? `/admin/projects?${query}` : '/admin/projects';
}

// Lowercase and without accents, so "diseno" finds "Diseño".
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

function compareBySeries(
  a: AdminProjectListItem,
  b: AdminProjectListItem,
): number {
  // Standalone entries go last.
  if (!a.series || !b.series) {
    if (a.series) return -1;
    if (b.series) return 1;
    return a.title.localeCompare(b.title);
  }

  return (
    a.series.title.localeCompare(b.series.title) ||
    // A part without a number goes first, as on the public series page.
    (a.partNumber ?? 0) - (b.partNumber ?? 0)
  );
}

function sortEntries(
  entries: AdminProjectListItem[],
  sort: AdminListSort,
): AdminProjectListItem[] {
  switch (sort) {
    case 'updated':
      // The query already returns them in this order.
      return entries;
    case 'title':
      return entries.toSorted((a, b) => a.title.localeCompare(b.title));
    case 'series':
      return entries.toSorted(compareBySeries);
  }
}

export function needsAttention(entry: AdminProjectListItem): boolean {
  return entry.checks.length > 0;
}

// Hidden entries only match their own chip: "All" (null) and the rest are
// about what's on the site.
function matchesFilter(
  entry: AdminProjectListItem,
  filter: AdminListFilter | null,
): boolean {
  if (entry.hiddenAt) return filter === 'hidden';
  if (filter === null) return true;
  return filter === 'attention'
    ? needsAttention(entry)
    : entry.status === filter;
}

// Expects visible and hidden entries, each in the order of its query.
export function getAdminListPage(
  entries: AdminProjectListItem[],
  params: AdminListParams,
) {
  const query = normalize(params.q);

  const matches = entries.filter((entry) => {
    if (params.series === STANDALONE && entry.series) return false;
    if (
      params.series &&
      params.series !== STANDALONE &&
      entry.series?.slug !== params.series
    ) {
      return false;
    }
    return normalize(entry.title).includes(query) || entry.slug.includes(query);
  });

  // Counted before the chip filter: each chip says how many entries
  // you would see by choosing it, with the current search and series.
  const counts = Object.fromEntries(
    LIST_FILTERS.map((filter) => [
      filter,
      matches.filter((entry) => matchesFilter(entry, filter)).length,
    ]),
  ) as Record<AdminListFilter, number>;

  const filtered = matches.filter((entry) =>
    matchesFilter(entry, params.status),
  );

  // Hiding the only entry of the last page leaves the URL pointing to a
  // page that no longer exists: show the last one that does.
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  const start = (page - 1) * PAGE_SIZE;

  return {
    items: sortEntries(filtered, params.sort).slice(start, start + PAGE_SIZE),
    total: filtered.length,
    allCount: matches.filter((entry) => matchesFilter(entry, null)).length,
    counts,
    page,
    pageCount,
    // Position of the first and last item shown, for "11–20 of 41".
    from: filtered.length === 0 ? 0 : start + 1,
    to: Math.min(start + PAGE_SIZE, filtered.length),
  };
}

// Series present in the list, for the filter. Taken from the entries, the
// hidden ones included, so it never offers a series without any.
export function getSeriesFilterOptions(entries: AdminProjectListItem[]) {
  const titles = new Map<string, string>();
  for (const { series } of entries) {
    if (series) titles.set(series.slug, series.title);
  }

  return Array.from(titles, ([value, label]) => ({ value, label })).toSorted(
    (a, b) => a.label.localeCompare(b.label),
  );
}

const NEXT_PART_SHORTCUTS = 3;

// Number for the next part of a series: one more than its highest part.
// A gap left by a missing number is not reused.
export function nextPartNumber(partNumbers: (number | null)[]): number {
  return Math.max(0, ...partNumbers.map((number) => number ?? 0)) + 1;
}

// Same, from the full list of entries.
export function getNextPartNumber(
  entries: AdminProjectListItem[],
  seriesSlug: string,
): number {
  return nextPartNumber(
    entries
      .filter((entry) => entry.series?.slug === seriesSlug)
      .map((entry) => entry.partNumber),
  );
}

// The series worked on most recently, each with its next part. Expects
// the entries as the query returns them, last updated first.
export function getNextPartShortcuts(entries: AdminProjectListItem[]) {
  return getRecentSeries(entries).map((series) => ({
    ...series,
    nextPart: getNextPartNumber(entries, series.slug),
  }));
}

function getRecentSeries(entries: AdminProjectListItem[]) {
  // A Map keeps the order in which each series first appears.
  const recent = new Map<string, { slug: string; title: string }>();
  for (const { series } of entries) {
    if (series && !recent.has(series.slug)) recent.set(series.slug, series);
    if (recent.size === NEXT_PART_SHORTCUTS) break;
  }
  return [...recent.values()];
}
