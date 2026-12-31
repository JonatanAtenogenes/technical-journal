import 'server-only';
import { imageSize } from 'image-size';
import type { LocalizedText } from '@/lib/content/database';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import { IMAGE_BUCKET } from '@/lib/supabase/storage';
import { fail, fromDatabaseError, ok, type Result } from '@/lib/content/result';
import type {
  ContentImageInput,
  CoverImageInput,
  RemovePartCoversInput,
  UpdateImageInput,
} from './schema';

const IMAGE_COLUMNS = 'id, storage_path, width, height, alt' as const;

// Only the locales that have text. A stored '' would block the fallback
// to English (the components fall back on a missing key, not an empty one).
function toLocalizedText(en: string, es?: string): LocalizedText {
  return es ? { en, es } : { en };
}

// Uploads the file under {folder}/ and reads its dimensions.
// Width and height only reserve layout space, so failing to read them
// doesn't block the upload.
async function storeFile(
  supabase: TypedSupabaseClient,
  file: File,
  folder: string,
): Promise<
  Result<{ storagePath: string; width: number | null; height: number | null }>
> {
  const buffer = Buffer.from(await file.arrayBuffer());

  let width: number | null = null;
  let height: number | null = null;
  try {
    const size = imageSize(buffer);
    width = size.width ?? null;
    height = size.height ?? null;
  } catch {}

  const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '-');
  const storagePath = `${folder}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(storagePath, buffer, { contentType: file.type, upsert: false });

  if (error) return fail(error.message);

  return ok({ storagePath, width, height });
}

// Removes files that no row points to. A failure only leaves orphaned
// files, invisible on the site, so it's logged instead of reported.
export async function removeFiles(
  supabase: TypedSupabaseClient,
  storagePaths: string[],
) {
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .remove(storagePaths);

  if (error) {
    console.error(`Could not remove files ${storagePaths.join(', ')}`, error);
  }
}

// Uploads a content image and creates its row. If the row can't be
// created, the uploaded file is removed again.
export async function createContentImage(
  supabase: TypedSupabaseClient,
  input: ContentImageInput,
) {
  const stored = await storeFile(
    supabase,
    input.file,
    `content/${input.projectId}`,
  );
  if (!stored.success) return stored;

  const { data, error } = await supabase
    .from('images')
    .insert({
      kind: 'content',
      project_id: input.projectId,
      slot_key: input.slotKey,
      storage_path: stored.data.storagePath,
      width: stored.data.width,
      height: stored.data.height,
      alt: toLocalizedText(input.altEn, input.altEs),
      caption: input.captionEn
        ? toLocalizedText(input.captionEn, input.captionEs)
        : null,
    })
    .select(IMAGE_COLUMNS)
    .single();

  if (error) {
    await removeFiles(supabase, [stored.data.storagePath]);
    return fail(fromDatabaseError(error));
  }

  return ok({ ...data, slot_key: input.slotKey });
}

// Deletes the row first and the file second. If the file removal fails,
// what's left is an orphaned file; the other order could leave a row
// pointing to a missing file, which shows as a broken image.
// Deleting a cover row clears the cover_image_id that points to it (ON
// DELETE SET NULL), in projects and in series.
export async function deleteImageById(
  supabase: TypedSupabaseClient,
  id: string,
): Promise<Result> {
  const { data, error } = await supabase
    .from('images')
    .delete()
    .eq('id', id)
    .select('storage_path')
    .maybeSingle();

  if (error) return fail(fromDatabaseError(error));
  if (!data) return fail('This image no longer exists. Reload the page.');

  await removeFiles(supabase, [data.storage_path]);

  return ok(undefined);
}

// Changes the texts of an image and, when a file comes with them, the
// image itself. The row stays the same, so whatever points to it (a slot
// in the text, a cover) keeps working.
//
// Same order as a cover: the new file goes up first and the old one is
// removed last, so no failure leaves the row without a file.
export async function updateImageById(
  supabase: TypedSupabaseClient,
  input: UpdateImageInput,
): Promise<Result> {
  const { data: current, error: readError } = await supabase
    .from('images')
    .select('storage_path')
    .eq('id', input.imageId)
    .maybeSingle();

  if (readError) return fail(fromDatabaseError(readError));
  if (!current) return fail('This image no longer exists. Reload the page.');

  const texts = {
    alt: toLocalizedText(input.altEn, input.altEs),
    caption: input.captionEn
      ? toLocalizedText(input.captionEn, input.captionEs)
      : null,
  };

  if (!input.file) {
    const { error } = await supabase
      .from('images')
      .update(texts)
      .eq('id', input.imageId);

    return error ? fail(fromDatabaseError(error)) : ok(undefined);
  }

  // Next to the old one, in the folder of its project.
  const folder = current.storage_path.slice(
    0,
    current.storage_path.lastIndexOf('/'),
  );
  const stored = await storeFile(supabase, input.file, folder);
  if (!stored.success) return stored;

  const { error } = await supabase
    .from('images')
    .update({
      ...texts,
      storage_path: stored.data.storagePath,
      width: stored.data.width,
      height: stored.data.height,
    })
    .eq('id', input.imageId);

  if (error) {
    await removeFiles(supabase, [stored.data.storagePath]);
    return fail(fromDatabaseError(error));
  }

  await removeFiles(supabase, [current.storage_path]);

  return ok(undefined);
}

// Uploads a new cover, links it to its project or series and then deletes
// the old one. Storage can't join a database transaction, so the order
// makes every failure leave at most an orphan, never an entry without a
// valid cover.
export async function replaceCover(
  supabase: TypedSupabaseClient,
  input: CoverImageInput,
) {
  const table = input.owner === 'series' ? 'series' : 'projects';

  const { data: owner, error: ownerError } = await supabase
    .from(table)
    .select('cover_image_id')
    .eq('id', input.ownerId)
    .is('deleted_at', null)
    .maybeSingle();

  if (ownerError) return fail(fromDatabaseError(ownerError));
  if (!owner) return fail(`This ${input.owner} no longer exists or is hidden.`);

  const stored = await storeFile(
    supabase,
    input.file,
    // Projects keep the folder their covers already have.
    input.owner === 'series'
      ? `covers/series/${input.ownerId}`
      : `covers/${input.ownerId}`,
  );
  if (!stored.success) return stored;

  // Covers have no project_id: their owner points at them instead.
  const { data: image, error: insertError } = await supabase
    .from('images')
    .insert({
      kind: 'cover',
      storage_path: stored.data.storagePath,
      width: stored.data.width,
      height: stored.data.height,
      alt: toLocalizedText(input.altEn, input.altEs),
    })
    .select(IMAGE_COLUMNS)
    .single();

  if (insertError) {
    await removeFiles(supabase, [stored.data.storagePath]);
    return fail(fromDatabaseError(insertError));
  }

  const { error: linkError } = await supabase
    .from(table)
    .update({ cover_image_id: image.id })
    .eq('id', input.ownerId);

  if (linkError) {
    await deleteImageById(supabase, image.id);
    return fail(fromDatabaseError(linkError));
  }

  // The new cover is live; a failure here only leaves the old one orphaned.
  if (owner.cover_image_id) {
    const removed = await deleteImageById(supabase, owner.cover_image_id);
    if (!removed.success) {
      console.error('Could not delete the previous cover', removed.error);
    }
  }

  return ok(image);
}

// Deletes the own covers of some parts, so they show the one of their
// series. The rows go in a single statement: either all of them or none.
export async function removeCoversOfParts(
  supabase: TypedSupabaseClient,
  input: RemovePartCoversInput,
): Promise<Result> {
  const { data: series, error: seriesError } = await supabase
    .from('series')
    .select('cover_image_id')
    .eq('id', input.seriesId)
    .is('deleted_at', null)
    .maybeSingle();

  if (seriesError) return fail(fromDatabaseError(seriesError));
  // Checked here too: without it, the parts would end up with no cover.
  if (!series?.cover_image_id) {
    return fail('This series has no cover to share. Reload the page.');
  }

  const { data: parts, error: partsError } = await supabase
    .from('projects')
    .select('cover_image_id')
    .eq('series_id', input.seriesId)
    .in('id', input.partIds)
    // Never the image of the series itself.
    .neq('cover_image_id', series.cover_image_id);

  if (partsError) return fail(fromDatabaseError(partsError));

  const coverIds = parts.flatMap((part) => part.cover_image_id ?? []);
  if (coverIds.length === 0) return ok(undefined);

  const { data: removed, error } = await supabase
    .from('images')
    .delete()
    .in('id', coverIds)
    .select('storage_path');

  if (error) return fail(fromDatabaseError(error));

  await removeFiles(
    supabase,
    removed.map((image) => image.storage_path),
  );

  return ok(undefined);
}
