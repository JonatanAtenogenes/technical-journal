import Link from 'next/link';
import StatusBadge from '@/components/shared/status-badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PROJECT_STATUS_LABELS } from '@/lib/content/projects/constants';
import type { AdminProjectListItem } from '@/lib/content/projects/mappers';
import { formatAdminDate } from '@/lib/format-admin-date';
import { PartChip } from './part-chip';
import { ProjectRowActions } from './project-row-actions';

// Entries as cards on mobile and as a table from md up. It only renders
// what it receives; filtering and sorting belong to each page.
export function ProjectList({
  projects,
}: {
  projects: AdminProjectListItem[];
}) {
  return (
    <>
      {/* Mobile */}
      <ul className="flex flex-col gap-2 md:hidden">
        {projects.map((project) => (
          <li
            key={project.id}
            className="flex items-center gap-2 rounded-lg border bg-card py-2.5 pr-1 pl-3.5"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/admin/projects/${project.slug}`}
                  className="truncate text-sm font-medium"
                >
                  {project.title}
                </Link>
                <StatusBadge
                  status={project.status}
                  label={PROJECT_STATUS_LABELS[project.status]}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <PartChip
                  series={project.series}
                  partNumber={project.partNumber}
                />
                <span className="shrink-0 text-muted-foreground">
                  {formatAdminDate(project.updatedAt)}
                </span>
              </div>
            </div>
            <ProjectRowActions project={project} variant="menu" />
          </li>
        ))}
      </ul>

      {/* Desktop. The wrapper is what gets hidden: Table adds its own
          scroll container around the <table>. */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Series</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                {/* max-w-0 + w-full: the title takes the free space and is
                    cut with an ellipsis instead of widening the table. */}
                <TableCell className="w-full max-w-0 truncate font-medium">
                  <Link
                    href={`/admin/projects/${project.slug}`}
                    title={project.title}
                    className="hover:underline"
                  >
                    {project.title}
                  </Link>
                </TableCell>
                <TableCell>
                  <PartChip
                    series={project.series}
                    partNumber={project.partNumber}
                  />
                </TableCell>
                <TableCell>
                  <StatusBadge
                    status={project.status}
                    label={PROJECT_STATUS_LABELS[project.status]}
                  />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatAdminDate(project.updatedAt)}
                </TableCell>
                <TableCell>
                  <ProjectRowActions project={project} variant="buttons" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
