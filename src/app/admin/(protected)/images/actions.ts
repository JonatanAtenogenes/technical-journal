'use server';

import { revalidatePath } from 'next/cache';
import {
  contentImageSchema,
  coverImageSchema,
} from '@/lib/content/images/schema';
import {
  createContentImage,
  deleteImageById,
  replaceProjectCover,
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

  const result = await replaceProjectCover(auth.supabase, parsed.data);
  if (result.success) {
    revalidatePublicSite();
    revalidatePath('/admin/projects/[slug]', 'page');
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
    revalidatePath('/admin/projects/[slug]', 'page');
  }
  return result;
}
