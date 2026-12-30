import type { TableRow } from '@/lib/content/database';
import type { Project } from '@/lib/types/project';
import { getImagePublicUrl } from '@/lib/supabase/storage';
import { pickTranslation } from '@/lib/content/i18n';

type CoverRow = Pick<TableRow<'images'>, 'storage_path'>;

// Columns toProject reads. Any select that provides them (home list,
// detail page, parts inside a series) can reuse the mapper; dropping one
// from a select makes the call site fail to compile.
export type ProjectCardRow = Pick<
  TableRow<'projects'>,
  'slug' | 'status' | 'start_year' | 'end_year' | 'tags' | 'links'
> & {
  cover: CoverRow | null;
  // Only the cover of its series. null for a standalone project.
  series_cover: { cover: CoverRow | null } | null;
};

export type ProjectTranslationRow = Pick<
  TableRow<'project_i18n'>,
  'title' | 'description' | 'category' | 'part_tags'
>;

export function toProject(
  row: ProjectCardRow,
  i18n: ProjectTranslationRow,
): Project {
  // A part without its own cover uses the one of its series.
  const cover = row.cover ?? row.series_cover?.cover;

  return {
    slug: row.slug,
    cover: cover ? getImagePublicUrl(cover.storage_path) : '',
    tags: row.tags,
    status: row.status,
    startYear: row.start_year,
    endYear: row.end_year ?? undefined,
    links: row.links,
    title: i18n.title,
    category: i18n.category ?? '',
    description: i18n.description,
    partTags: i18n.part_tags,
  };
}

// ---- Admin ----

export type AdminProjectListRow = Pick<
  TableRow<'projects'>,
  | 'id'
  | 'slug'
  | 'status'
  | 'updated_at'
  | 'deleted_at'
  | 'part_number'
  | 'cover_image_id'
> & {
  series:
    | (Pick<TableRow<'series'>, 'slug' | 'deleted_at' | 'cover_image_id'> & {
        series_i18n: Pick<TableRow<'series_i18n'>, 'locale' | 'title'>[];
      })
    | null;
  project_i18n: Pick<TableRow<'project_i18n'>, 'title'>[];
};

export function toAdminProjectListItem(
  row: AdminProjectListRow,
  checks: string[],
) {
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    updatedAt: row.updated_at,
    // null while it's visible.
    hiddenAt: row.deleted_at,
    // null for a standalone project.
    series: row.series && {
      slug: row.series.slug,
      title:
        pickTranslation(row.series.series_i18n, 'en')?.title ?? row.series.slug,
      isHidden: row.series.deleted_at !== null,
    },
    partNumber: row.part_number,
    // The admin always shows the English title; the query only returns
    // projects that have one, the slug is just a safety net.
    title: row.project_i18n[0]?.title ?? row.slug,
    // What it's missing ("No cover"). Empty when there's nothing to fix.
    checks,
  };
}

export type AdminProjectListItem = ReturnType<typeof toAdminProjectListItem>;

type ProjectEditTranslationRow = Pick<
  TableRow<'project_i18n'>,
  'locale' | 'title' | 'description' | 'category' | 'part_tags' | 'mdx_content'
>;

export type ProjectEditRow = Pick<
  TableRow<'projects'>,
  | 'id'
  | 'slug'
  | 'status'
  | 'start_year'
  | 'end_year'
  | 'series_id'
  | 'part_number'
  | 'tags'
  | 'links'
> & {
  cover: Pick<TableRow<'images'>, 'id' | 'storage_path' | 'alt'> | null;
  series:
    (Pick<TableRow<'series'>, 'slug'> & { cover: CoverRow | null }) | null;
  project_i18n: ProjectEditTranslationRow[];
};

// The form's inputs are controlled, so every field needs a string or an
// array, never null. A missing translation becomes an empty one the
// author can fill in.
function toFormTranslation(row: ProjectEditTranslationRow | undefined) {
  return {
    title: row?.title ?? '',
    description: row?.description ?? '',
    category: row?.category ?? '',
    part_tags: row?.part_tags ?? [],
    mdx_content: row?.mdx_content ?? '',
  };
}

// Shapes a project row into the edit form's initialData. Optional
// fields go from null (database) to undefined (form/Zod input).
export function toProjectFormData(row: ProjectEditRow) {
  return {
    id: row.id,
    meta: {
      slug: row.slug,
      status: row.status,
      start_year: row.start_year,
      end_year: row.end_year ?? undefined,
      series_id: row.series_id ?? undefined,
      part_number: row.part_number ?? undefined,
      tags: row.tags,
      links: row.links,
    },
    en: toFormTranslation(pickTranslation(row.project_i18n, 'en')),
    es: toFormTranslation(pickTranslation(row.project_i18n, 'es')),
    cover: row.cover,
    // The saved series and the cover it lends. null for a standalone one.
    series: row.series,
  };
}

export type ProjectFormData = ReturnType<typeof toProjectFormData>;
