'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { createProjectSchema } from '@/lib/content/projects/schema';
import {
  hideProject,
  restoreProject,
  saveProject,
} from '@/lib/content/projects/commands';
import { fail, fromZodError, ok, type Result } from '@/lib/content/result';
import { deleteHidden } from '@/lib/content/delete-hidden';
import { requireAdmin } from '@/lib/supabase/require-admin';
import { revalidatePublicSite } from '@/lib/revalidate-public-site';

// Server actions are public HTTP endpoints: whatever the form's types say,
// the input arrives as unknown and is checked here before anything else.

// Goes on to the images, which need the project to exist first.
export async function createProject(input: unknown): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const saved = await saveProject(auth.supabase, parsed.data);
  if (!saved.success) return saved;

  revalidatePublicSite();
  redirect(`/admin/projects/${parsed.data.meta.slug}?created`);
}

// Stays on the page, so saving halfway through the body keeps the step and
// the language. Only a new slug leaves: the page's own address changed.
export async function updateProject(
  projectId: string,
  // Slug of the page the form is on.
  currentSlug: string,
  input: unknown,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const saved = await saveProject(auth.supabase, parsed.data, projectId);
  if (!saved.success) return saved;

  revalidatePublicSite();
  const { slug } = parsed.data.meta;
  if (slug !== currentSlug) redirect(`/admin/projects/${slug}`);

  refresh();
  return ok(undefined);
}

// The editor has to leave: its project no longer exists for the admin. A
// list stays where it is and only reloads its data, so hiding a row keeps
// the current page and filters.
export async function softDeleteProject(
  projectId: string,
  from: 'list' | 'editor',
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const hidden = await hideProject(auth.supabase, projectId);
  if (!hidden.success) return hidden;

  revalidatePublicSite();
  if (from === 'editor') redirect('/admin');

  refresh();
  return hidden;
}

export async function restoreHiddenProject(projectId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const restored = await restoreProject(auth.supabase, projectId);
  if (!restored.success) return restored;

  revalidatePublicSite();
  refresh();
  return restored;
}

// Nothing to revalidate: what's hidden isn't on the site.
export async function deleteHiddenProject(projectId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const deleted = await deleteHidden(auth.supabase, 'project', projectId);
  if (deleted.success) refresh();
  return deleted;
}
