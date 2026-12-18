'use server';

import { redirect } from 'next/navigation';
import { createSeriesSchema } from '@/lib/content/series/schema';
import { hideSeries, saveSeries } from '@/lib/content/series/commands';
import { fail, fromZodError, type Result } from '@/lib/content/result';
import { requireAdmin } from '@/lib/supabase/require-admin';
import { revalidatePublicSite } from '@/lib/revalidate-public-site';

// Same shape as the project actions: check the session, validate the
// unknown input, run the command, then revalidate and redirect.

export async function createSeries(input: unknown): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = createSeriesSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const saved = await saveSeries(auth.supabase, parsed.data);
  if (!saved.success) return saved;

  revalidatePublicSite();
  redirect(`/admin/series/${parsed.data.meta.slug}`);
}

export async function updateSeries(
  seriesId: string,
  input: unknown,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = createSeriesSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const saved = await saveSeries(auth.supabase, parsed.data, seriesId);
  if (!saved.success) return saved;

  revalidatePublicSite();
  redirect(`/admin/series/${parsed.data.meta.slug}`);
}

export async function softDeleteSeries(seriesId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const hidden = await hideSeries(auth.supabase, seriesId);
  if (!hidden.success) return hidden;

  revalidatePublicSite();
  redirect('/admin/series');
}
