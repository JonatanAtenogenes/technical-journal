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

const imageTextsSchema = z.object({
  altEn: z.string().trim().min(1, 'English alt text is required.'),
  altEs: optionalText,
});

// A cover belongs to a project or to a series, whose parts inherit it.
export const coverImageSchema = imageTextsSchema.extend({
  file: imageFileSchema,
  owner: z.enum(['project', 'series']),
  ownerId: z.uuid(),
});

export const contentImageSchema = imageTextsSchema
  .extend({
    file: imageFileSchema,
    projectId: z.uuid(),
    captionEn: optionalText,
    captionEs: optionalText,
    slotKey: z
      .string()
      .trim()
      .regex(
        /^[a-z0-9]+(-[a-z0-9]+)*$/,
        'Use lowercase kebab-case for the slot, e.g. architecture-diagram.',
      ),
  })
  // The site falls back to English, so a caption can't be only in Spanish.
  .refine((image) => image.captionEn || !image.captionEs, {
    message: 'Write the caption in English too.',
  });

// The texts of an image that is already uploaded.
export const updateImageSchema = imageTextsSchema.extend({
  imageId: z.uuid(),
});

export type CoverImageInput = z.infer<typeof coverImageSchema>;
export type ContentImageInput = z.infer<typeof contentImageSchema>;
export type UpdateImageInput = z.infer<typeof updateImageSchema>;
