import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { listProjectsForAdmin } from '@/lib/content/projects/queries';
import { createClient } from '@/lib/supabase/server';
import { ProjectList } from './projects/_components/project-list';

export default async function AdminProjectsPage() {
  const supabase = await createClient();
  const projects = await listProjectsForAdmin(supabase);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Projects</h1>
        {/* Base UI pattern: render prop instead of asChild */}
        <Button
          nativeButton={false}
          render={<Link href="/admin/projects/new" />}
        >
          New project
        </Button>
      </div>

      {projects.length === 0 ? (
        <p className="text-center text-muted-foreground">No projects yet.</p>
      ) : (
        <ProjectList projects={projects} />
      )}
    </div>
  );
}
