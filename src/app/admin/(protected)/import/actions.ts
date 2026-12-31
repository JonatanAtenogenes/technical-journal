'use server';

import { refresh } from 'next/cache';
import {
  createContentImage,
  replaceCover,
} from '@/lib/content/images/commands';
import {
  contentImageSchema,
  coverImageSchema,
} from '@/lib/content/images/schema';
import { fail, fromZodError, ok, type Result } from '@/lib/content/result';
import {
  checkImport,
  describeIssue,
  findTextProblem,
} from '@/lib/content/transfer/check-import';
import {
  createProjectFromFile,
  createSeriesFromFile,
} from '@/lib/content/transfer/commands';
import type { ImportRow } from '@/lib/content/transfer/format';
import {
  importContentSchema,
  importProjectSchema,
  importSeriesSchema,
} from '@/lib/content/transfer/schema';
import { revalidatePublicSite } from '@/lib/revalidate-public-site';
import { requireAdmin } from '@/lib/supabase/require-admin';

// Only reads: says what an import would do.
export async function previewImport(
  input: unknown,
): Promise<Result<ImportRow[]>> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = importContentSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  return ok(await checkImport(auth.supabase, parsed.data));
}

// The browser calls these for every entry and image of the files. Each one
// checks everything again: what the preview said isn't proof of anything.
//
// None of them revalidates the site. finishImport does it once, after the
// last one, instead of regenerating it for every image.

export async function importSeries(
  input: unknown,
): Promise<Result<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = importSeriesSchema.safeParse(input);
  if (!parsed.success) return fail(describeIssue(parsed.error));

  return createSeriesFromFile(auth.supabase, parsed.data);
}

export async function importProject(
  input: unknown,
): Promise<Result<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = importProjectSchema.safeParse(input);
  if (!parsed.success) return fail(describeIssue(parsed.error));

  const problem = await findTextProblem(parsed.data);
  if (problem) return fail(problem);

  return createProjectFromFile(auth.supabase, parsed.data);
}

export async function importCover(input: unknown): Promise<Result<unknown>> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = coverImageSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  return replaceCover(auth.supabase, parsed.data);
}

export async function importContentImage(
  input: unknown,
): Promise<Result<unknown>> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = contentImageSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  return createContentImage(auth.supabase, parsed.data);
}

// Shows the new entries on the site and updates the counts of the menu.
export async function finishImport(): Promise<void> {
  const auth = await requireAdmin();
  if (!auth) return;

  revalidatePublicSite();
  refresh();
}
