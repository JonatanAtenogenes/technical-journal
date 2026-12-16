import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DeleteProjectButton } from './projects/_components/delete-project-button';
import { listProjectsForAdmin } from '@/lib/content/projects/queries';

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

      {projects.length === 0 && (
        <p className="text-center text-muted-foreground">No projects yet.</p>
      )}

      {/* Mobile: stacked cards, one per project. Hidden from md up. */}
      <div className="flex flex-col gap-3 md:hidden">
        {projects.map((project) => (
          <div key={project.id} className="rounded-lg border p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <span className="font-medium">{project.title}</span>
              <Badge variant="outline">{project.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{project.slug}</p>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-muted-foreground">
                {project.seriesSlug ?? 'No series'} ·{' '}
                {new Date(project.updatedAt).toLocaleDateString()}
              </span>
              {/* Base UI pattern: render prop instead of asChild */}
              <Button
                nativeButton={false}
                render={<Link href={`/admin/projects/${project.slug}`} />}
                variant="ghost"
                size="sm"
              >
                Edit
              </Button>
              <DeleteProjectButton
                projectId={project.id}
                projectTitle={project.title}
                variant="icon"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: full table. Hidden below md. */}
      <Table className="hidden md:table">
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>Series</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((project) => (
            <TableRow key={project.id}>
              <TableCell className="font-medium">{project.title}</TableCell>
              <TableCell className="text-muted-foreground">
                {project.slug}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {project.seriesSlug ?? '—'}
              </TableCell>
              <TableCell>
                <Badge variant="outline">{project.status}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {new Date(project.updatedAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-right">
                {/* Base UI pattern: render prop instead of asChild */}
                <Button
                  nativeButton={false}
                  render={<Link href={`/admin/projects/${project.slug}`} />}
                  variant="ghost"
                  size="sm"
                >
                  Edit
                </Button>
                <DeleteProjectButton
                  projectId={project.id}
                  projectTitle={project.title}
                  variant="icon"
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
