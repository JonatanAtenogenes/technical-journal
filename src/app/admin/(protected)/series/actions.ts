'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSeriesSchema } from '@/lib/content/series/schema';
import {
  hideSeries,
  restoreSeries,
  saveSeries,
} from '@/lib/content/series/commands';
import { fail, fromZodError, ok, type Result } from '@/lib/content/result';
import { deleteHidden } from '@/lib/content/delete-hidden';
import { requireAdmin } from '@/lib/supabase/require-admin';
import { revalidatePublicSite } from '@/lib/revalidate-public-site';

// Same shape as the project actions: check the session, validate the
// unknown input, run the command, then revalidate.

// Goes on to the cover, which needs the series to exist first.
export async function createSeries(input: unknown): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = createSeriesSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const saved = await saveSeries(auth.supabase, parsed.data);
  if (!saved.success) return saved;

  revalidatePublicSite();
  redirect(`/admin/series/${parsed.data.meta.slug}/edit?created`);
}

// Stays on the page, like updateProject. Only a new slug leaves: the
// page's own address changed.
export async function updateSeries(
  seriesId: string,
  // Slug of the page the form is on.
  currentSlug: string,
  input: unknown,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = createSeriesSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const saved = await saveSeries(auth.supabase, parsed.data, seriesId);
  if (!saved.success) return saved;

  revalidatePublicSite();
  const { slug } = parsed.data.meta;
  if (slug !== currentSlug) redirect(`/admin/series/${slug}/edit`);

  refresh();
  return ok(undefined);
}

export async function softDeleteSeries(seriesId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const hidden = await hideSeries(auth.supabase, seriesId);
  if (!hidden.success) return hidden;

  revalidatePublicSite();
  redirect('/admin/series');
}

export async function restoreHiddenSeries(seriesId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const restored = await restoreSeries(auth.supabase, seriesId);
  if (!restored.success) return restored;

  revalidatePublicSite();
  refresh();
  return restored;
}

// Nothing to revalidate: what's hidden isn't on the site.
export async function deleteHiddenSeries(seriesId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const deleted = await deleteHidden(auth.supabase, 'series', seriesId);
  if (deleted.success) refresh();
  return deleted;
}
