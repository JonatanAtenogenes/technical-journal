'use server';

import { refresh } from 'next/cache';
import {
  contentImageSchema,
  coverImageSchema,
  updateImageSchema,
} from '@/lib/content/images/schema';
import {
  createContentImage,
  deleteImageById,
  replaceCover,
  updateImageTexts,
} from '@/lib/content/images/commands';
import { fail, fromZodError } from '@/lib/content/result';
import { requireAdmin } from '@/lib/supabase/require-admin';
import { revalidatePublicSite } from '@/lib/revalidate-public-site';

// Each action checks the session once and calls the image commands; none
// of them calls another action. Inputs arrive as unknown and go through
// Zod, file included (type and size).

export async function uploadContentImage(input: unknown) {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = contentImageSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const result = await createContentImage(auth.supabase, parsed.data);
  if (result.success) revalidatePublicSite();
  return result;
}

export async function uploadCoverImage(input: unknown) {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = coverImageSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const result = await replaceCover(auth.supabase, parsed.data);
  if (result.success) {
    revalidatePublicSite();
    // The form that uploaded it shows the new one.
    refresh();
  }
  return result;
}

export async function updateImage(input: unknown) {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = updateImageSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const result = await updateImageTexts(auth.supabase, parsed.data);
  if (result.success) {
    revalidatePublicSite();
    refresh();
  }
  return result;
}

// Used for content images and covers alike: the storage path is read from
// the database, never taken from the browser.
export async function deleteImage(imageId: string) {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const result = await deleteImageById(auth.supabase, imageId);
  if (result.success) {
    revalidatePublicSite();
    refresh();
  }
  return result;
}
