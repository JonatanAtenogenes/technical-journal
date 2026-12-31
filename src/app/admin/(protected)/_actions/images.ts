'use server';

import { refresh } from 'next/cache';
import {
  contentImageSchema,
  coverImageSchema,
  removePartCoversSchema,
  updateImageSchema,
} from '@/lib/content/images/schema';
import {
  createContentImage,
  deleteImageById,
  removeCoversOfParts,
  replaceCover,
  updateImageById,
} from '@/lib/content/images/commands';
import { fail, fromZodError } from '@/lib/content/result';
import { requireAdmin } from '@/lib/supabase/require-admin';
import { revalidatePublicSite } from '@/lib/revalidate-public-site';

// Used by the project and the series forms.
//
// Each action checks the session once and calls the image commands; none
// of them calls another action. Inputs arrive as unknown and go through
// Zod, file included (type and size).
//
// refresh() in every action: the form that called it shows the change.

export async function uploadContentImage(input: unknown) {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = contentImageSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const result = await createContentImage(auth.supabase, parsed.data);
  if (result.success) {
    revalidatePublicSite();
    refresh();
  }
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
    refresh();
  }
  return result;
}

// The texts of an image and, optionally, a new file for it.
export async function updateImage(input: unknown) {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = updateImageSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const result = await updateImageById(auth.supabase, parsed.data);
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

export async function removePartCovers(input: unknown) {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = removePartCoversSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const result = await removeCoversOfParts(auth.supabase, parsed.data);
  if (result.success) {
    revalidatePublicSite();
    refresh();
  }
  return result;
}
