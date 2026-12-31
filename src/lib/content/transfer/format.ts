import type { LocalizedText } from '@/lib/content/database';
import type { ProjectLink, ProjectStatus } from '@/lib/types/project';

// The file that an export writes and an import reads. A .zip holds one
// JSON with the texts, under this name, and the images next to it.
//
// Entries point to each other by slug and never by id: ids change when an
// entry is created again.
export const TRANSFER_JSON = 'entries.json';
export const TRANSFER_FORMAT = 'technical-journal';
// Goes up only if a change makes older files unreadable.
export const TRANSFER_VERSION = 1;

export type TransferCover = {
  // Path of the image inside the .zip.
  file: string;
  alt: LocalizedText;
};

export type TransferImage = TransferCover & {
  slot: string;
  caption: LocalizedText | null;
};

type SeriesTexts = { title: string; description: string };

type ProjectTexts = SeriesTexts & {
  category: string | null;
  part_tags: string[];
  mdx_content: string;
};

export type TransferSeries = {
  slug: string;
  tags: string[];
  // null: that translation hasn't been written.
  en: SeriesTexts | null;
  es: SeriesTexts | null;
  cover: TransferCover | null;
};

export type TransferProject = {
  slug: string;
  // null for a standalone project.
  series_slug: string | null;
  part_number: number | null;
  status: ProjectStatus;
  start_year: number;
  end_year: number | null;
  tags: string[];
  links: ProjectLink[];
  en: ProjectTexts | null;
  es: ProjectTexts | null;
  // Only its own cover. An inherited one travels with the series.
  cover: TransferCover | null;
  images: TransferImage[];
};

export type TransferFile = {
  format: typeof TRANSFER_FORMAT;
  version: typeof TRANSFER_VERSION;
  exported_at: string;
  series: TransferSeries[];
  projects: TransferProject[];
};

// What the server sends to the browser, which downloads the images and
// builds the .zip.
export type ExportBundle = {
  content: TransferFile;
  images: { file: string; url: string }[];
};

// ---- Import ----

// The texts of the chosen files, joined and still unchecked: a file can
// say anything, so the server validates every entry.
export type ImportContent = {
  series: unknown[];
  projects: unknown[];
  // Images that came with them, by their path in the .zip.
  files: string[];
};

// What will happen with an entry, for the preview.
export type ImportRow = {
  kind: 'series' | 'project';
  // Position in ImportContent.series or .projects.
  index: number;
  slug: string;
  title: string;
  seriesSlug: string | null;
  partNumber: number | null;
  // skip: it already exists. fix: the file has something wrong.
  outcome: 'create' | 'skip' | 'fix';
  note: string;
};
