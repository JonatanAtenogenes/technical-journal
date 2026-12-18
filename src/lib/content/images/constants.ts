// Image upload limits, shared by the server schema and the upload forms.
// No Zod here, so client components can import it without the schema.

// Same number as serverActions.bodySizeLimit in next.config.ts.
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// Raster formats only. SVG is left out on purpose: the bucket is public and
// an SVG opened directly can run scripts.
export const IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
] as const;

export const IMAGE_ERRORS = {
  tooLarge: 'Images can be up to 5 MB.',
  wrongType: 'Use a PNG, JPG, WebP, GIF or AVIF image.',
} as const;

// Checked in the browser before uploading. A file over the limit never
// reaches the action: Next.js rejects the request first and the page
// shows the error screen instead of a message next to the field.
export function checkImageFile(file: File): string | null {
  if (!(IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return IMAGE_ERRORS.wrongType;
  }
  if (file.size > MAX_IMAGE_BYTES) return IMAGE_ERRORS.tooLarge;
  return null;
}
