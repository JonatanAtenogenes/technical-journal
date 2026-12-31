import 'server-only';
import type { TableRow } from '@/lib/content/database';
import { throwQueryError } from '@/lib/content/errors';
import { pickTranslation } from '@/lib/content/i18n';
import { getImagePublicUrl } from '@/lib/supabase/storage';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import {
  TRANSFER_FORMAT,
  TRANSFER_VERSION,
  type ExportBundle,
  type TransferProject,
  type TransferSeries,
} from './format';
import type { ExportScope } from './schema';

const EXPORT_SERIES_COLUMNS = `
  slug, tags,
  cover:cover_image_id ( storage_path, alt ),
  series_i18n ( locale, title, description )
` as const;

// Projects and images are related twice: a project has images, and one of
// them can be its cover. The name of the foreign key says which one.
const EXPORT_PROJECT_COLUMNS = `
  slug, status, start_year, end_year, part_number, tags, links,
  series:series_id ( slug ),
  cover:cover_image_id ( storage_path, alt ),
  images!images_project_id_fkey ( kind, slot_key, storage_path, alt, caption ),
  project_i18n ( locale, title, description, category, part_tags, mdx_content )
` as const;

async function listSeriesToExport(
  supabase: TypedSupabaseClient,
  scope: ExportScope,
) {
  // A single part travels without its series.
  if (scope.kind === 'project') return [];

  let query = supabase
    .from('series')
    .select(EXPORT_SERIES_COLUMNS)
    .is('deleted_at', null)
    .order('slug');
  if (scope.kind === 'series') query = query.eq('slug', scope.slug);

  const { data, error } = await query;
  if (error) throwQueryError('Failed to load the series to export', error);
  return data;
}

async function listProjectsToExport(
  supabase: TypedSupabaseClient,
  scope: ExportScope,
) {
  let query = supabase
    .from('projects')
    .select(EXPORT_PROJECT_COLUMNS)
    .is('deleted_at', null)
    .order('slug');
  if (scope.kind === 'project') query = query.eq('slug', scope.slug);

  const { data, error } = await query;
  if (error) throwQueryError('Failed to load the projects to export', error);

  return scope.kind === 'series'
    ? data.filter((project) => project.series?.slug === scope.slug)
    : data;
}

// Visible entries with their texts, and where to download their images.
// null when the series or the project of the scope isn't there.
export async function getExportBundle(
  supabase: TypedSupabaseClient,
  scope: ExportScope,
): Promise<ExportBundle | null> {
  const [seriesRows, projectRows] = await Promise.all([
    listSeriesToExport(supabase, scope),
    listProjectsToExport(supabase, scope),
  ]);

  if (scope.kind === 'series' && seriesRows.length === 0) return null;
  if (scope.kind === 'project' && projectRows.length === 0) return null;

  const images: ExportBundle['images'] = [];

  // Names the image after its entry instead of its path in Storage, so
  // the .zip can be read by a person, and adds it to the downloads.
  function addImage(
    image: Pick<TableRow<'images'>, 'storage_path' | 'alt'>,
    name: string,
  ) {
    const extension = image.storage_path.split('.').pop();
    const file = `images/${name}.${extension}`;
    images.push({ file, url: getImagePublicUrl(image.storage_path) });
    return { file, alt: image.alt };
  }

  const series = seriesRows.map((row): TransferSeries => {
    const toTexts = (locale: 'en' | 'es') => {
      const i18n = pickTranslation(row.series_i18n, locale);
      return i18n ? { title: i18n.title, description: i18n.description } : null;
    };

    return {
      slug: row.slug,
      tags: row.tags,
      en: toTexts('en'),
      es: toTexts('es'),
      cover: row.cover && addImage(row.cover, `series/${row.slug}/cover`),
    };
  });

  const projects = projectRows.map((row): TransferProject => {
    const toTexts = (locale: 'en' | 'es') => {
      const i18n = pickTranslation(row.project_i18n, locale);
      return i18n
        ? {
            title: i18n.title,
            description: i18n.description,
            category: i18n.category,
            part_tags: i18n.part_tags,
            mdx_content: i18n.mdx_content,
          }
        : null;
    };

    return {
      slug: row.slug,
      series_slug: row.series?.slug ?? null,
      part_number: row.part_number,
      status: row.status,
      start_year: row.start_year,
      end_year: row.end_year,
      tags: row.tags,
      links: row.links,
      en: toTexts('en'),
      es: toTexts('es'),
      cover: row.cover && addImage(row.cover, `projects/${row.slug}/cover`),
      images: row.images.flatMap((image) =>
        image.kind === 'content' && image.slot_key !== null
          ? [
              {
                slot: image.slot_key,
                // In a folder of their own: a slot can be named "cover".
                ...addImage(
                  image,
                  `projects/${row.slug}/slots/${image.slot_key}`,
                ),
                caption: image.caption,
              },
            ]
          : [],
      ),
    };
  });

  return {
    content: {
      format: TRANSFER_FORMAT,
      version: TRANSFER_VERSION,
      exported_at: new Date().toISOString(),
      series,
      projects,
    },
    images,
  };
}
