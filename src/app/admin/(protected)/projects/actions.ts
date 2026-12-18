'use server';

import { redirect } from 'next/navigation';
import { createProjectSchema } from '@/lib/content/projects/schema';
import { hideProject, saveProject } from '@/lib/content/projects/commands';
import { fail, fromZodError, type Result } from '@/lib/content/result';
import { requireAdmin } from '@/lib/supabase/require-admin';
import { revalidatePublicSite } from '@/lib/revalidate-public-site';

// Server actions are public HTTP endpoints: whatever the form's types say,
// the input arrives as unknown and is checked here before anything else.

export async function createProject(input: unknown): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const saved = await saveProject(auth.supabase, parsed.data);
  if (!saved.success) return saved;

  revalidatePublicSite();
  redirect(`/admin/projects/${parsed.data.meta.slug}`);
}

export async function updateProject(
  projectId: string,
  input: unknown,
): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const saved = await saveProject(auth.supabase, parsed.data, projectId);
  if (!saved.success) return saved;

  revalidatePublicSite();
  redirect(`/admin/projects/${parsed.data.meta.slug}`);
}

export async function softDeleteProject(projectId: string): Promise<Result> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const hidden = await hideProject(auth.supabase, projectId);
  if (!hidden.success) return hidden;

  revalidatePublicSite();
  redirect('/admin');
}
