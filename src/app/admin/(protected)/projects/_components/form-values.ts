import type { LinkIcon, ProjectStatus } from '@/lib/content/projects/constants';
import type { CreateProjectInput } from '@/lib/content/projects/schema';

// What the project form holds while it's being filled in, and how it turns
// into what gets saved. Pure functions, shared by the form and its steps.

export type LocaleContent = CreateProjectInput['en'];

export type LinkEntry = { url: string; icon: LinkIcon };

// Numbers stay as text: an input can be empty or half typed.
export type MetaValues = {
  slug: string;
  status: ProjectStatus;
  startYear: string;
  endYear: string;
  // '' for a standalone project.
  seriesId: string;
  partNumber: string;
  tags: string[];
  links: LinkEntry[];
};

export type FormValues = {
  meta: MetaValues;
  en: LocaleContent;
  es: LocaleContent;
};

const EMPTY_CONTENT: LocaleContent = {
  title: '',
  description: '',
  category: '',
  part_tags: [],
  mdx_content: '',
};

export function toNewValues(defaults: {
  startYear: number;
  seriesId?: string;
  partNumber?: number;
}): FormValues {
  return {
    meta: {
      slug: '',
      status: 'in-progress',
      startYear: String(defaults.startYear),
      endYear: '',
      seriesId: defaults.seriesId ?? '',
      partNumber: defaults.partNumber?.toString() ?? '',
      tags: [],
      links: [],
    },
    en: EMPTY_CONTENT,
    es: EMPTY_CONTENT,
  };
}

export function toEditValues({ meta, en, es }: CreateProjectInput): FormValues {
  return {
    meta: {
      slug: meta.slug,
      status: meta.status,
      startYear: String(meta.start_year),
      endYear: meta.end_year?.toString() ?? '',
      seriesId: meta.series_id ?? '',
      partNumber: meta.part_number?.toString() ?? '',
      tags: meta.tags,
      // The icon is optional in the data but the select always needs a
      // value. external-link is also what the public page shows for a link
      // without one. The old label is dropped, so saving clears it.
      links: meta.links.map((link) => ({
        url: link.url,
        icon: link.icon ?? 'external-link',
      })),
    },
    en,
    es,
  };
}

export function toProjectInput({
  meta,
  en,
  es,
}: FormValues): CreateProjectInput {
  return {
    meta: {
      slug: meta.slug,
      status: meta.status,
      start_year: Number(meta.startYear),
      end_year: meta.endYear ? Number(meta.endYear) : undefined,
      series_id: meta.seriesId || undefined,
      // A part number only means something inside a series.
      part_number:
        meta.seriesId && meta.partNumber ? Number(meta.partNumber) : undefined,
      tags: meta.tags,
      links: meta.links,
    },
    en,
    es,
  };
}

// What stops a step from being done, or null. Only what's required: the
// server checks every rule again when saving.
export function getStepError(
  step: number,
  { meta, en, es }: FormValues,
): string | null {
  if (step === 0) {
    if (!meta.slug.trim()) return 'Slug is required.';
    if (!meta.startYear.trim()) return 'Start year is required.';
  }
  if (step === 1) {
    if (!en.title.trim() || !en.description.trim()) {
      return 'English title and description are required.';
    }
    if (!es.title.trim() || !es.description.trim()) {
      return 'Spanish title and description are required.';
    }
  }
  return null;
}

// Splits a comma-separated input into trimmed, non-empty tags.
export function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}
