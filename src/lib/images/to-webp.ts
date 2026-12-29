import {
  checkImageFile,
  IMAGE_ERRORS,
  IMAGE_MIME_TYPES,
} from '@/lib/content/images/constants';

// Wider than anything the site shows, even on a high density screen.
const MAX_WIDTH = 2000;
const QUALITY = 0.9;

// GIFs may be animated and a canvas only keeps the first frame. A WebP is
// already what we want: encoding it again would only lose quality.
const KEPT_AS_IS = ['image/gif', 'image/webp'];

// Converts an image to WebP in the browser, narrowing it if it's too wide.
// Returns the original when converting it doesn't make it lighter.
async function toWebp(file: File): Promise<File> {
  if (KEPT_AS_IS.includes(file.type)) return file;

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext('2d');
  if (!context) return file;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', QUALITY),
  );

  // A browser that can't write WebP (Safari) returns a PNG instead.
  if (blob?.type !== 'image/webp' || blob.size >= file.size) return file;

  const name = file.name.replace(/\.[^.]+$/, '');
  return new File([blob], `${name}.webp`, { type: 'image/webp' });
}

// Every upload of the admin goes through here, so none of them skips the
// conversion. The size limit applies to the result: a heavy photo is fine
// as long as its WebP fits.
export async function prepareImage(
  file: File,
): Promise<{ file: File } | { error: string }> {
  if (!(IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return { error: IMAGE_ERRORS.wrongType };
  }

  try {
    const prepared = await toWebp(file);
    const error = checkImageFile(prepared);
    return error ? { error } : { file: prepared };
  } catch {
    // The extension says image, the content doesn't.
    return { error: 'This image could not be read. Try another file.' };
  }
}
