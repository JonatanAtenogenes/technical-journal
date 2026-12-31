import { getImageSlots } from '@/lib/mdx/image-slots';

// What the checks need to know about every entry, as the queries return
// it. Loaded once and shared by the whole list.
export type CheckData = {
  // Translations whose body isn't empty.
  written: { project_id: string; locale: string }[];
  // Bodies that use at least one image.
  withImages: { project_id: string; mdx_content: string }[];
  images: { project_id: string | null; slot_key: string | null }[];
};

export type CheckableProject = { id: string; hasCover: boolean };

type CoverOwner = { cover_image_id: string | null };

// Its own cover or the one of its series, the same rule toProject follows
// to show it. series is null for a standalone project.
export function hasAnyCover(project: CoverOwner, series: CoverOwner | null) {
  return project.cover_image_id !== null || Boolean(series?.cover_image_id);
}

function groupByProject<T extends { project_id: string | null }>(rows: T[]) {
  return Map.groupBy(rows, (row) => row.project_id);
}

// The function createEntryChecker returns.
export type EntryChecker = ReturnType<typeof createEntryChecker>;

// Returns a function that lists what an entry is missing, ready to show.
// An empty list means there is nothing to fix.
export function createEntryChecker(data: CheckData) {
  const written = groupByProject(data.written);
  const withImages = groupByProject(data.withImages);
  const images = groupByProject(data.images);

  return function getEntryChecks({ id, hasCover }: CheckableProject): string[] {
    const checks: string[] = [];

    if (!hasCover) checks.push('No cover');

    // Title and description are required to save; only the body can be
    // left empty.
    const locales = written.get(id)?.map((row) => row.locale) ?? [];
    if (!locales.includes('en')) checks.push('EN missing');
    if (!locales.includes('es')) checks.push('ES missing');

    // Both languages usually share their slots: each one counts once.
    const used = new Set(
      withImages.get(id)?.flatMap((row) => getImageSlots(row.mdx_content)),
    );
    const uploaded = images.get(id)?.map((image) => image.slot_key) ?? [];
    const missing = [...used].filter((slot) => !uploaded.includes(slot)).length;
    if (missing > 0) {
      checks.push(`${missing} missing ${missing === 1 ? 'image' : 'images'}`);
    }

    return checks;
  };
}
