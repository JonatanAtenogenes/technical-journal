import type { TableRow } from '@/lib/content/database';
import type { Project } from '@/lib/types/project';
import { getImagePublicUrl } from '@/lib/supabase/storage';

// Columns toProject reads. Any select that provides them (home list,
// detail page, parts inside a series) can reuse the mapper; dropping one
// from a select makes the call site fail to compile.
export type ProjectCardRow = Pick<
  TableRow<'projects'>,
  'slug' | 'status' | 'start_year' | 'end_year' | 'tags' | 'links'
> & {
  cover: Pick<TableRow<'images'>, 'storage_path'> | null;
};

export type ProjectTranslationRow = Pick<
  TableRow<'project_i18n'>,
  'title' | 'description' | 'category'
>;

export function toProject(
  row: ProjectCardRow,
  i18n: ProjectTranslationRow,
): Project {
  return {
    slug: row.slug,
    cover: row.cover ? getImagePublicUrl(row.cover.storage_path) : '',
    tags: row.tags,
    status: row.status,
    startYear: row.start_year,
    endYear: row.end_year ?? undefined,
    links: row.links,
    title: i18n.title,
    category: i18n.category ?? '',
    description: i18n.description,
  };
}
