import 'server-only';
import type { TypedSupabaseClient } from '@/lib/supabase/types';
import { fail, fromDatabaseError, ok, type Result } from '@/lib/content/result';
import type { CreateSeriesInput } from './schema';

// Creates a series (no id) or updates one (with id), together with both
// translations, in one transaction (public.save_series). Expects input
// already validated with createSeriesSchema.
export async function saveSeries(
  supabase: TypedSupabaseClient,
  input: CreateSeriesInput,
  id?: string,
): Promise<Result<{ id: string }>> {
  const { meta, en, es } = input;

  const { data, error } = await supabase.rpc('save_series', {
    p_id: id,
    p_slug: meta.slug,
    p_tags: meta.tags,
    p_translations: [
      { locale: 'en', title: en.title, description: en.description },
      { locale: 'es', title: es.title, description: es.description },
    ],
  });

  if (error) return fail(fromDatabaseError(error));

  return ok({ id: data });
}

// Hides a visible series. trg_cascade_series_soft_delete hides its visible
// parts in the same statement, so they disappear from the site together.
export async function hideSeries(
  supabase: TypedSupabaseClient,
  id: string,
): Promise<Result> {
  const { data, error } = await supabase
    .from('series')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .is('deleted_at', null)
    .select('id');

  if (error) return fail(fromDatabaseError(error));

  if (data.length === 0) {
    return fail('This series no longer exists or is already hidden.');
  }

  return ok(undefined);
}

// Brings a hidden series back, together with the parts that were hidden
// with it (trg_cascade_series_soft_delete, in the same statement).
export async function restoreSeries(
  supabase: TypedSupabaseClient,
  id: string,
): Promise<Result> {
  const { data, error } = await supabase
    .from('series')
    .update({ deleted_at: null })
    .eq('id', id)
    .not('deleted_at', 'is', null)
    .select('id');

  if (error) return fail(fromDatabaseError(error));

  if (data.length === 0) {
    return fail('This series no longer exists or is already visible.');
  }

  return ok(undefined);
}
