import { z } from 'zod';
import {
  projectI18nSchema,
  projectMetaSchema,
} from '@/lib/content/projects/schema';
import { createSeriesSchema } from '@/lib/content/series/schema';

// What to export: everything, a series with its parts, or one project.
export const exportScopeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('all') }),
  z.object({ kind: z.literal('series'), slug: z.string().min(1) }),
  z.object({ kind: z.literal('project'), slug: z.string().min(1) }),
]);

export type ExportScope = z.infer<typeof exportScopeSchema>;

// ---- Import ----

export const importContentSchema = z.object({
  series: z.array(z.unknown()),
  projects: z.array(z.unknown()),
  files: z.array(z.string()),
});

// A file writes null where the forms leave a field out.
const orNull = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => value ?? undefined, schema);

const localizedText = z.object({
  en: z.string().trim().min(1, 'The English text is required'),
  es: z.string().trim().optional(),
});

const coverSchema = z.object({ file: z.string().min(1), alt: localizedText });

const imageSchema = coverSchema.extend({
  // Same rule as the slots of the Images step.
  slot: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase kebab-case'),
  caption: orNull(localizedText.optional()),
});

// The id is replaced by the slug of the series.
const projectMeta = projectMetaSchema.omit({ series_id: true }).shape;

const projectTexts = projectI18nSchema.extend({
  category: orNull(projectI18nSchema.shape.category),
});

// The entries of a file, with the rules of the forms: only the shape
// changes, never what is valid.
export const importSeriesSchema = z.object({
  ...createSeriesSchema.shape.meta.shape,
  en: createSeriesSchema.shape.en,
  es: createSeriesSchema.shape.es,
  cover: orNull(coverSchema.optional()),
});

export const importProjectSchema = z
  .object({
    ...projectMeta,
    end_year: orNull(projectMeta.end_year),
    part_number: orNull(projectMeta.part_number),
    series_slug: orNull(z.string().optional()),
    en: projectTexts,
    es: projectTexts,
    cover: orNull(coverSchema.optional()),
    images: z.array(imageSchema).default([]),
  })
  .refine(
    (project) => !project.end_year || project.end_year >= project.start_year,
    { path: ['end_year'], message: "It can't be before the start year" },
  );

export type ImportSeries = z.infer<typeof importSeriesSchema>;
export type ImportProject = z.infer<typeof importProjectSchema>;
