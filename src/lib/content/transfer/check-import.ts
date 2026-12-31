import 'server-only';
import type { z } from 'zod';
import { throwQueryError } from '@/lib/content/errors';
import { checkMdx } from '@/lib/mdx/check-mdx';
import { getImageSlots } from '@/lib/mdx/image-slots';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import type { ImportContent, ImportRow } from './format';
import {
  importProjectSchema,
  importSeriesSchema,
  type ImportProject,
} from './schema';

const LANGUAGES = { en: 'English', es: 'Spanish' } as const;

type Outcome = Pick<ImportRow, 'outcome' | 'note'>;

const create = (note: string): Outcome => ({ outcome: 'create', note });
const skip = (note: string): Outcome => ({ outcome: 'skip', note });
const fix = (note: string): Outcome => ({ outcome: 'fix', note });

// Says what an import would do with every entry, without saving anything.
// Series come first in the result, as they do when importing.
export async function checkImport(
  supabase: TypedSupabaseClient,
  content: ImportContent,
): Promise<ImportRow[]> {
  const journal = await loadJournal(supabase);
  const files = new Set(content.files);

  const seenSeries = new Set<string>();
  const seriesRows = content.series.map((entry, index): ImportRow => {
    const summary = summarize(entry);
    const outcome =
      checkSlug(summary.slug, journal.series, seenSeries) ??
      checkSeries(entry, files);
    return { kind: 'series', index, ...summary, ...outcome };
  });
  const newSeries = new Set(
    seriesRows.flatMap((row) => (row.outcome === 'create' ? [row.slug] : [])),
  );

  const seenProjects = new Set<string>();
  const projectRows: ImportRow[] = [];

  // In reading order, so when two entries want the same part number the
  // first one keeps it.
  const projects = content.projects
    .map((entry, index) => ({ entry, index, ...summarize(entry) }))
    .sort(
      (a, b) =>
        // Standalone projects go last.
        Number(!a.seriesSlug) - Number(!b.seriesSlug) ||
        (a.seriesSlug ?? '').localeCompare(b.seriesSlug ?? '') ||
        (a.partNumber ?? 0) - (b.partNumber ?? 0),
    );

  for (const { entry, index, ...summary } of projects) {
    const outcome =
      checkSlug(summary.slug, journal.projects, seenProjects) ??
      (await checkProject(entry));
    projectRows.push({ kind: 'project', index, ...summary, ...outcome });
  }

  return [...seriesRows, ...projectRows];

  async function checkProject(entry: unknown): Promise<Outcome> {
    const parsed = importProjectSchema.safeParse(entry);
    if (!parsed.success) return fix(describeIssue(parsed.error));
    const project = parsed.data;

    if (project.series_slug) {
      const problem = checkPlace(project.series_slug, project.part_number);
      if (problem) return fix(problem);
    }

    const problem = await findTextProblem(project);
    if (problem) return fix(problem);

    if (project.series_slug && project.part_number) {
      journal.takenParts.add(
        toPartKey(project.series_slug, project.part_number),
      );
    }
    return create(describeImages(project, files));
  }

  // The series has to be there by then, with the part number free.
  function checkPlace(seriesSlug: string, partNumber?: number): string | null {
    const isHidden = journal.series.get(seriesSlug)?.isHidden;
    if (isHidden) return 'Its series is hidden. Restore it first';

    if (isHidden === undefined && !newSeries.has(seriesSlug)) {
      return seenSeries.has(seriesSlug)
        ? 'Its series has something to fix first'
        : `The series "${seriesSlug}" isn't in these files or in the journal`;
    }

    return partNumber &&
      journal.takenParts.has(toPartKey(seriesSlug, partNumber))
      ? `Its series already has a part ${partNumber}`
      : null;
  }
}

const toPartKey = (seriesSlug: string, partNumber: number) =>
  `${seriesSlug}/${partNumber}`;

// Every slug in use, hidden entries included, because they keep theirs.
async function loadJournal(supabase: TypedSupabaseClient) {
  const [series, projects] = await Promise.all([
    supabase.from('series').select('slug, deleted_at'),
    supabase
      .from('projects')
      .select('slug, deleted_at, part_number, series:series_id ( slug )'),
  ]);

  const error = series.error ?? projects.error;
  if (error) throwQueryError('Failed to load the entries to compare', error);

  const toEntries = (rows: { slug: string; deleted_at: string | null }[]) =>
    new Map(
      rows.map((row) => [row.slug, { isHidden: row.deleted_at !== null }]),
    );

  return {
    series: toEntries(series.data ?? []),
    projects: toEntries(projects.data ?? []),
    // A hidden part doesn't keep its number.
    takenParts: new Set(
      (projects.data ?? []).flatMap((part) =>
        part.series && part.part_number !== null && part.deleted_at === null
          ? [toPartKey(part.series.slug, part.part_number)]
          : [],
      ),
    ),
  };
}

// What the preview shows of an entry, read before validating it: a wrong
// one needs a name too.
function summarize(entry: unknown) {
  const get = (value: unknown, key: string): unknown =>
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)[key]
      : undefined;
  const text = (value: unknown) => (typeof value === 'string' ? value : '');

  const slug = text(get(entry, 'slug'));
  const partNumber = get(entry, 'part_number');

  return {
    slug,
    title:
      text(get(get(entry, 'en'), 'title')) ||
      text(get(get(entry, 'es'), 'title')) ||
      slug ||
      'Untitled',
    seriesSlug: text(get(entry, 'series_slug')) || null,
    partNumber: typeof partNumber === 'number' ? partNumber : null,
  };
}

// An import only creates. It goes before any other check: what's wrong in
// an entry that is skipped anyway doesn't matter.
function checkSlug(
  slug: string,
  existing: Map<string, { isHidden: boolean }>,
  seen: Set<string>,
): Outcome | null {
  const inJournal = existing.get(slug);
  if (inJournal) {
    return skip(
      inJournal.isHidden
        ? 'It already exists and is hidden. You can restore it from Hidden'
        : 'It already exists. Importing only creates',
    );
  }

  if (slug && seen.has(slug)) {
    return skip('Repeated in these files. Only the first one counts');
  }
  seen.add(slug);
  return null;
}

function checkSeries(entry: unknown, files: Set<string>): Outcome {
  const parsed = importSeriesSchema.safeParse(entry);
  if (!parsed.success) return fix(describeIssue(parsed.error));

  const { cover } = parsed.data;
  if (!cover) return create('Goes before its parts');
  return create(
    files.has(cover.file)
      ? 'Goes before its parts, with its cover'
      : "Goes before its parts. Its cover isn't in the file",
  );
}

export async function findTextProblem(
  project: ImportProject,
): Promise<string | null> {
  for (const locale of ['en', 'es'] as const) {
    const problem = await checkMdx(project[locale].mdx_content);
    if (problem) return `The ${LANGUAGES[locale]} text ${problem}`;
  }
  return null;
}

// "Spanish title: Title is required" instead of "es.title: ...".
export function describeIssue(error: z.ZodError): string {
  const [issue] = error.issues;
  const [first, ...rest] = issue.path;

  if (first === 'en' || first === 'es') {
    const language = LANGUAGES[first];
    return rest.length === 0
      ? `The ${language} translation is missing`
      : `${language} ${rest.join('.')}: ${issue.message}`;
  }
  return issue.path.length > 0
    ? `${issue.path.join('.')}: ${issue.message}`
    : issue.message;
}

function describeImages(project: ImportProject, files: Set<string>): string {
  const included = [
    ...(project.cover ? [project.cover] : []),
    ...project.images,
  ].filter((image) => files.has(image.file)).length;

  // Slots of the text without an image in the file: they'll show up as
  // empty cards in the Images step.
  const uploaded = new Set(
    project.images.flatMap((image) =>
      files.has(image.file) ? [image.slot] : [],
    ),
  );
  const pending = new Set(
    [project.en, project.es]
      .flatMap((texts) => getImageSlots(texts.mdx_content))
      .filter((slot) => !uploaded.has(slot)),
  ).size;

  const images = (count: number) =>
    `${count} ${count === 1 ? 'image' : 'images'}`;
  if (pending > 0 && included > 0) {
    return `Comes with ${images(included)}. ${pending} more to upload later`;
  }
  if (pending > 0) return `${images(pending)} to upload later`;
  return included > 0 ? `Comes with ${images(included)}` : 'Without images';
}
