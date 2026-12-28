import 'server-only';
import { cache } from 'react';
import type { Locale } from 'next-intl';
import type { TagPage } from '@/lib/types/project';
import { createStaticClient } from '@/lib/supabase/static';
import { throwQueryError } from '@/lib/content/errors';
import { pickTranslation } from '@/lib/content/i18n';
import { toProject } from '@/lib/content/projects/mappers';
import { PROJECT_CARD_COLUMNS } from '@/lib/content/projects/queries';
import { toTagSlug } from './slug';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import { TAG_TOPICS } from './standard';

// A tag gets its own page (and its badges a link) from this many
// readings. With one, the page would only list the case just read.
export const MIN_TAG_READINGS = 2;

// The project card columns, plus what grouping by series needs.
const TAGGED_PROJECT_COLUMNS = `
  part_number,
  ${PROJECT_CARD_COLUMNS},
  series:series_id ( slug, deleted_at, series_i18n ( locale, title ) )
` as const;

// Every tag used by visible projects, with the readings that carry it.
// One query for the whole site, cached per render: the tag pages, their
// static params and every tag badge read the same index. It creates its
// own static client because cache() compares arguments, and a new client
// per call would never match.
export const getTagIndex = cache(
  async (locale: Locale): Promise<Map<string, TagPage>> => {
    const { data, error } = await createStaticClient()
      .from('projects')
      .select(TAGGED_PROJECT_COLUMNS)
      .is('deleted_at', null)
      .order('start_year', { ascending: false });

    if (error) throwQueryError('Failed to load tagged projects', error);

    const index = new Map<string, TagPage>();

    for (const row of data) {
      const i18n = pickTranslation(row.project_i18n, locale);
      if (!i18n) continue;

      const project = toProject(row, i18n);

      // A part of a hidden or untranslated series reads as a standalone
      // project, the same rule the part navigation follows.
      const series =
        row.series && row.series.deleted_at === null ? row.series : null;
      const seriesTitle = series
        ? pickTranslation(series.series_i18n, locale)?.title
        : undefined;

      for (const name of row.tags) {
        const slug = toTagSlug(name);
        let page = index.get(slug);

        if (!page) {
          page = { slug, name, readingCount: 0, series: [], standalone: [] };
          index.set(slug, page);
        } else if (page.name !== name) {
          // Two spellings with one slug would merge silently; the tag
          // standard (guia-entradas.md, 4.4) says they must be one.
          throw new Error(
            `Tags "${page.name}" and "${name}" share the slug "${slug}"`,
          );
        }

        page.readingCount += 1;

        if (series && seriesTitle) {
          let group = page.series.find((g) => g.slug === series.slug);
          if (!group) {
            group = { slug: series.slug, title: seriesTitle, parts: [] };
            page.series.push(group);
          }
          group.parts.push({ project, partNumber: row.part_number });
        } else {
          page.standalone.push(project);
        }
      }
    }

    // Series by title, parts in reading order. Standalone projects keep
    // the query order: newest first.
    for (const page of index.values()) {
      page.series.sort((a, b) => a.title.localeCompare(b.title, locale));
      for (const group of page.series) {
        group.parts.sort((a, b) => (a.partNumber ?? 0) - (b.partNumber ?? 0));
      }
    }

    return index;
  },
);

// Slugs of the tags with a page, which is also when their badges link.
export const getLinkableTagSlugs = cache(async (locale: Locale) => {
  const index = await getTagIndex(locale);
  return new Set(
    [...index.values()]
      .filter((page) => page.readingCount >= MIN_TAG_READINGS)
      .map((page) => page.slug),
  );
});

// Suggestions for the tag field: every tag in use, plus the topics of the
// standard that nobody has used yet. Unlike getTagIndex, two spellings of
// a tag don't fail here: the form is where that gets fixed.
export async function listKnownTags(supabase: TypedSupabaseClient) {
  const { data, error } = await supabase
    .from('projects')
    .select('tags')
    .is('deleted_at', null);

  if (error) throwQueryError('Failed to load tags', error);

  const names = new Set([...data.flatMap((row) => row.tags), ...TAG_TOPICS]);
  return [...names].sort((a, b) => a.localeCompare(b, 'en'));
}
