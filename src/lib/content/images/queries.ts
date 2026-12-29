import 'server-only';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import { throwQueryError } from '@/lib/content/errors';

// slot_key is nullable in the images table because covers don't use it,
// but images_content_requires_slot_key_check guarantees it for content
// images. Postgres knows that; the generated types can't, so this guard
// carries the guarantee into TypeScript after a `kind = 'content'` query.
function hasSlotKey<T extends { slot_key: string | null }>(
  image: T,
): image is T & { slot_key: string } {
  return image.slot_key !== null;
}

// Content images of one project, for the MDX components factory.
// Used by the public project page, the admin preview and the Images step.
export async function getContentImages(
  supabase: TypedSupabaseClient,
  projectId: string,
) {
  const { data, error } = await supabase
    .from('images')
    .select('id, slot_key, storage_path, width, height, alt, caption')
    .eq('project_id', projectId)
    .eq('kind', 'content')
    // Without an order, an image would move after editing it.
    .order('slot_key');

  if (error) throwQueryError('Failed to load content images', error);

  return data.filter(hasSlotKey);
}

export type ProjectImage = Awaited<ReturnType<typeof getContentImages>>[number];

// Every content image, in display order, for the admin images page.
// project_id is included so the page can group them by project.
export async function listContentImages(supabase: TypedSupabaseClient) {
  const { data, error } = await supabase
    .from('images')
    .select('id, storage_path, slot_key, width, height, alt, project_id')
    .eq('kind', 'content')
    .order('position', { ascending: true, nullsFirst: false });

  if (error) throwQueryError('Failed to load content images', error);

  return data.filter(hasSlotKey);
}
