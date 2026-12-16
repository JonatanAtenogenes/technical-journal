import { createClient } from '@/lib/supabase/server';
import { listSeriesOptions } from '@/lib/content/series/queries';
import { ProjectForm } from '@/app/admin/(protected)/projects/_components/project-form';

export default async function NewProjectPage() {
  const supabase = await createClient();
  const seriesOptions = await listSeriesOptions(supabase);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">New project</h1>
      <ProjectForm seriesOptions={seriesOptions} />
    </div>
  );
}
