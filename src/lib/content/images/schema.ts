import { z } from 'zod';
import { IMAGE_ERRORS, IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from './constants';

const imageFileSchema = z
  .file()
  .max(MAX_IMAGE_BYTES, IMAGE_ERRORS.tooLarge)
  .mime([...IMAGE_MIME_TYPES], IMAGE_ERRORS.wrongType);

// An empty Spanish alt becomes undefined, so it's left out of the stored
// object and the page falls back to the English one.
const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const imageBaseSchema = z.object({
  file: imageFileSchema,
  projectId: z.uuid(),
  altEn: z.string().trim().min(1, 'English alt text is required.'),
  altEs: optionalText,
});

export const coverImageSchema = imageBaseSchema;

export const contentImageSchema = imageBaseSchema.extend({
  slotKey: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      'Use lowercase kebab-case for the slot, e.g. architecture-diagram.',
    ),
});

export type CoverImageInput = z.infer<typeof coverImageSchema>;
export type ContentImageInput = z.infer<typeof contentImageSchema>;
