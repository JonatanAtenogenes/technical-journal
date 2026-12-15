import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getProjectForEdit } from '@/lib/content/projects/queries';
import { listSeriesOptions } from '@/lib/content/series/queries';
import { ProjectForm } from '@/app/admin/(protected)/projects/_components/project-form';

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const [project, seriesOptions] = await Promise.all([
    getProjectForEdit(supabase, slug),
    listSeriesOptions(supabase),
  ]);

  if (!project) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Edit project</h1>
      <ProjectForm seriesOptions={seriesOptions} initialData={project} />
    </div>
  );
}
