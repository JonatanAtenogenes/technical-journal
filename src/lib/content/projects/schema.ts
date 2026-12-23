import { z } from 'zod';
import { LINK_ICONS, PROJECT_STATUSES } from './constants';

// Mirrors the `projects` table shape (locale-independent fields).
export const projectMetaSchema = z.object({
  slug: z
    .string()
    .min(1, 'Slug is required')
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      'Use lowercase kebab-case, e.g. my-project',
    ),
  status: z.enum(PROJECT_STATUSES),
  // Required: projects.start_year is NOT NULL in the DB.
  start_year: z.coerce
    .number({ error: 'Start year is required' })
    .int()
    .min(1990)
    .max(2100),
  end_year: z.coerce.number().int().min(1990).max(2100).optional(),
  series_id: z.uuid().optional().or(z.literal('')),
  part_number: z.coerce.number().int().min(1).optional(),
  // Comma-separated in the UI, split into an array before validation.
  tags: z.array(z.string()).default([]),

  links: z
    .array(
      z.object({
        // The public page shows a text derived from the icon; the form no
        // longer sends a label. Optional so older links still validate.
        label: z.string().optional(),
        url: z.url({ protocol: /^https?$/ }),
        icon: z.enum(LINK_ICONS).optional(),
      }),
    )
    .default([]),
});

// Mirrors `project_i18n`, one instance per locale.
export const projectI18nSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.string().optional(),
  part_tags: z.array(z.string()).default([]),
  mdx_content: z.string().default(''),
});

export const createProjectSchema = z.object({
  meta: projectMetaSchema,
  en: projectI18nSchema,
  es: projectI18nSchema,
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
