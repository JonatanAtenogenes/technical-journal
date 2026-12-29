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

const captionFields = { captionEn: optionalText, captionEs: optionalText };

// The site falls back to English, so a caption can't be only in Spanish.
const hasEnglishCaption = (image: { captionEn?: string; captionEs?: string }) =>
  Boolean(image.captionEn) || !image.captionEs;
const captionError = { message: 'Write the caption in English too.' };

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
    ...captionFields,
    slotKey: z
      .string()
      .trim()
      .regex(
        /^[a-z0-9]+(-[a-z0-9]+)*$/,
        'Use lowercase kebab-case for the slot, e.g. architecture-diagram.',
      ),
  })
  .refine(hasEnglishCaption, captionError);

// An image that is already uploaded: its texts and, to replace it, another
// file. The slot can't change, because the text uses it.
export const updateImageSchema = imageTextsSchema
  .extend({
    imageId: z.uuid(),
    file: imageFileSchema.optional(),
    ...captionFields,
  })
  .refine(hasEnglishCaption, captionError);

// The parts of a series that stop having their own cover.
export const removePartCoversSchema = z.object({
  seriesId: z.uuid(),
  partIds: z.array(z.uuid()).min(1, 'Choose at least one part.'),
});

export type CoverImageInput = z.infer<typeof coverImageSchema>;
export type ContentImageInput = z.infer<typeof contentImageSchema>;
export type UpdateImageInput = z.infer<typeof updateImageSchema>;
export type RemovePartCoversInput = z.infer<typeof removePartCoversSchema>;
