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
import { cn } from '@/lib/utils';

// Entries as cards on mobile and as a table from md up. It only renders
// what it receives; filtering and sorting belong to each page.
export function ProjectList({
  projects,
  hideHeader = false,
}: {
  projects: AdminProjectListItem[];
  // Hides the column names on short lists. Screen readers still get them.
  hideHeader?: boolean;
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
      <div className="hidden overflow-hidden rounded-lg border bg-card md:block">
        {/* table-fixed: the widths come from <colgroup>, so columns don't
            move between pages and long titles are cut. The date waits for
            lg: on a tablet it would leave no room for the title. */}
        <Table className="table-fixed">
          <colgroup>
            <col />
            <col className="w-[28%]" />
            <col className="w-36" />
            <col className="hidden w-28 lg:table-column" />
            <col className="w-40" />
          </colgroup>
          <TableHeader
            className={cn(
              'bg-muted/50 [&_th]:h-9 [&_th]:text-xs [&_th]:text-muted-foreground',
              hideHeader && 'sr-only',
            )}
          >
            <TableRow className="hover:bg-transparent">
              <TableHead>Title</TableHead>
              <TableHead>Series</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Updated</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell className="truncate font-medium">
                  <Link
                    href={`/admin/projects/${project.slug}`}
                    title={project.title}
                    className="hover:underline"
                  >
                    {project.title}
                  </Link>
                </TableCell>
                <TableCell className="overflow-hidden">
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
                <TableCell className="hidden text-muted-foreground lg:table-cell">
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
