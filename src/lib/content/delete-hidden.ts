import 'server-only';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import { removeFiles } from '@/lib/content/images/commands';
import { fail, fromDatabaseError, ok, type Result } from '@/lib/content/result';

// Deletes a hidden project or series for good: texts, images and files. A
// series takes all its parts with it. The database functions refuse
// anything visible, and either delete every row or none.
//
// Files go last, like when deleting an image: if that fails, what's left
// is files nobody uses, not entries with broken images.
export async function deleteHidden(
  supabase: TypedSupabaseClient,
  kind: 'project' | 'series',
  id: string,
): Promise<Result> {
  const { data: storagePaths, error } =
    kind === 'project'
      ? await supabase.rpc('delete_hidden_project', { p_id: id })
      : await supabase.rpc('delete_hidden_series', { p_id: id });

  // no_data_found: the generic message is about hidden rows, and here it's
  // the opposite.
  if (error?.code === 'P0002') {
    return fail('It no longer exists or was restored. Reload the page.');
  }
  if (error) return fail(fromDatabaseError(error));

  if (storagePaths.length > 0) await removeFiles(supabase, storagePaths);

  return ok(undefined);
}
