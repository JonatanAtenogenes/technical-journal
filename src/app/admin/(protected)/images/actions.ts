'use server';

import { IMAGE_BUCKET } from '@/lib/supabase/storage';
import sizeOf from 'image-size';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/require-admin';
import { revalidatePublicSite } from '@/lib/revalidate-public-site';

type UploadImageInput = {
  file: File;
  kind: 'cover' | 'content';
  // Content images belong to a project (FK + cascade delete). Cover
  // images don't store project_id — they're reached the other direction,
  // via projects.cover_image_id — but we still need it here to namespace
  // the storage path per project.
  projectId: string;
  altEn: string;
  altEs?: string;
  captionEn?: string;
  captionEs?: string;
  // Required for kind === "content": the identifier referenced inside
  // MDX via <ProjectImage slot="..." />. Unused for covers.
  slotKey?: string;
  position?: number;
};

type UploadResult =
  | {
      success: true;
      image: {
        id: string;
        storage_path: string;
        width: number | null;
        height: number | null;
      };
    }
  | { success: false; error: string };

export async function uploadImage(
  input: UploadImageInput,
): Promise<UploadResult> {
  if (input.kind === 'content' && !input.slotKey) {
    return {
      success: false,
      error: 'slot_key is required for content images.',
    };
  }

  const auth = await requireAdmin();
  if (!auth) {
    return { success: false, error: 'Not authorized.' };
  }
  const { supabase } = auth;
  const buffer = Buffer.from(await input.file.arrayBuffer());

  // width/height are nullable in the schema — used only to reserve
  // layout space (avoid CLS). If dimension reading fails for any reason,
  // the upload still proceeds without blocking on it.
  let width: number | null = null;
  let height: number | null = null;
  try {
    const dimensions = sizeOf(buffer);
    width = dimensions.width ?? null;
    height = dimensions.height ?? null;
  } catch {}

  const safeName = input.file.name.replace(/[^a-zA-Z0-9.\-_]/g, '-');
  const folder = input.kind === 'cover' ? 'covers' : 'content';
  const storagePath = `${folder}/${input.projectId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(storagePath, buffer, {
      contentType: input.file.type,
      upsert: false,
    });

  if (uploadError) {
    return { success: false, error: uploadError.message };
  }

  const { data: image, error: insertError } = await supabase
    .from('images')
    .insert({
      storage_path: storagePath,
      alt: { en: input.altEn, es: input.altEs ?? '' },
      caption:
        input.captionEn || input.captionEs
          ? { en: input.captionEn ?? '', es: input.captionEs ?? '' }
          : null,
      width,
      height,
      kind: input.kind,
      project_id: input.kind === 'content' ? input.projectId : null,
      slot_key: input.kind === 'content' ? input.slotKey : null,
      position: input.position ?? null,
    })
    .select('id, storage_path, width, height')
    .single();

  if (insertError) {
    // Roll back the uploaded file so a failed insert doesn't leave an
    // orphaned object sitting in Storage with no matching DB row.
    await supabase.storage.from(IMAGE_BUCKET).remove([storagePath]);

    if (insertError.code === '23505') {
      return {
        success: false,
        error: 'An image with this slot key already exists for this project.',
      };
    }
    return { success: false, error: insertError.message };
  }

  revalidatePublicSite();
  return { success: true, image };
}

export async function deleteImage(imageId: string, storagePath: string) {
  const auth = await requireAdmin();
  if (!auth) {
    return { success: false, error: 'Not authorized.' };
  }
  const { supabase } = auth;

  const { error: storageError } = await supabase.storage
    .from(IMAGE_BUCKET)
    .remove([storagePath]);

  if (storageError) {
    return { success: false, error: storageError.message };
  }

  const { error: dbError } = await supabase
    .from('images')
    .delete()
    .eq('id', imageId);

  if (dbError) {
    return {
      success: false,
      error: dbError.message,
    };
  }

  revalidatePublicSite();
  return { success: true };
}

type CoverActionResult =
  | {
      success: true;
      image: {
        id: string;
        storage_path: string;
        width: number | null;
        height: number | null;
      };
    }
  | { success: false; error: string };

export async function uploadCoverImage(
  projectId: string,
  file: File,
  altEn: string,
  altEs?: string,
): Promise<CoverActionResult> {
  const auth = await requireAdmin();
  if (!auth) {
    return { success: false, error: 'Not authorized.' };
  }
  const { supabase } = auth;

  // Find the current cover (if any) so it can be cleaned up after the
  // new one is successfully linked — avoids orphaning the old file/row.
  const { data: project } = await supabase
    .from('projects')
    .select('cover_image_id, images:cover_image_id ( storage_path )')
    .eq('id', projectId)
    .single();

  const uploadResult = await uploadImage({
    file,
    kind: 'cover',
    projectId,
    altEn,
    altEs,
  });

  if (!uploadResult.success) {
    return uploadResult;
  }

  const { error: linkError } = await supabase
    .from('projects')
    .update({ cover_image_id: uploadResult.image.id })
    .eq('id', projectId);

  if (linkError) {
    // Roll back the just-uploaded image, since the project was never
    // linked to it — otherwise it becomes an orphaned "cover" row.
    await deleteImage(uploadResult.image.id, uploadResult.image.storage_path);
    return { success: false, error: linkError.message };
  }

  // Clean up the previous cover now that the new one is safely linked.
  // Without generated DB types, Supabase may type this to-one embed as
  // an array, so normalize both shapes (same as the public adapters).
  const previousCoverId = project?.cover_image_id;
  const embeddedCover = project?.images as
    { storage_path: string } | { storage_path: string }[] | null | undefined;
  const previousCover = Array.isArray(embeddedCover)
    ? embeddedCover[0]
    : embeddedCover;
  const previousCoverPath = previousCover?.storage_path;
  if (previousCoverId && previousCoverPath) {
    await deleteImage(previousCoverId, previousCoverPath);
  }

  revalidatePath('/admin/projects/[slug]', 'page');
  return uploadResult;
}

export async function removeCoverImage(
  imageId: string,
  storagePath: string,
): Promise<{ success: boolean; error?: string }> {
  const auth = await requireAdmin();
  if (!auth) {
    return { success: false, error: 'Not authorized.' };
  }

  // Deleting the images row auto-nulls projects.cover_image_id via the
  // FK's ON DELETE SET NULL — no separate projects update needed.
  const result = await deleteImage(imageId, storagePath);
  revalidatePath('/admin/projects/[slug]', 'page');
  return result;
}
