import Link from 'next/link';
import { RestoreButton } from '@/app/admin/(protected)/_components/restore-button';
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
import { deleteHiddenProject, restoreHiddenProject } from '../actions';
import { DeleteForeverButton } from '@/app/admin/(protected)/_components/delete-forever-button';
import { PartChip } from './part-chip';

// Hidden entries: cards on mobile and a table from md up, like the normal
// list. Titles aren't links, because a hidden entry has no page to open.
export function HiddenProjectList({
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
            className="space-y-2 rounded-lg border bg-card px-3.5 py-3"
          >
            <TitleAndSlug project={project} />
            <div className="text-xs">
              <PartChip
                series={project.series}
                partNumber={project.partNumber}
              />
            </div>
            <div className="flex min-h-8 items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                Hidden {formatHiddenDate(project)}
              </span>
              <RowActions project={project} />
            </div>
          </li>
        ))}
      </ul>

      {/* Desktop */}
      <div className="hidden overflow-hidden rounded-lg border bg-card md:block">
        <Table className="table-fixed">
          <colgroup>
            <col />
            <col className="w-[24%]" />
            <col className="hidden w-36 lg:table-column" />
            <col className="w-28" />
            <col className="w-44" />
          </colgroup>
          <TableHeader className="bg-muted/50 [&_th]:h-9 [&_th]:text-xs [&_th]:text-muted-foreground">
            <TableRow className="hover:bg-transparent">
              <TableHead>Title</TableHead>
              <TableHead>Series</TableHead>
              <TableHead className="hidden lg:table-cell">Status</TableHead>
              <TableHead>Hidden</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell>
                  <TitleAndSlug project={project} />
                </TableCell>
                <TableCell className="overflow-hidden">
                  <PartChip
                    series={project.series}
                    partNumber={project.partNumber}
                  />
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <StatusBadge
                    status={project.status}
                    label={PROJECT_STATUS_LABELS[project.status]}
                  />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatHiddenDate(project)}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <RowActions project={project} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

type RowProps = { project: AdminProjectListItem };

// The slug too: it tells apart an old version from the one that replaced
// it, and it stays taken while the entry is hidden.
function TitleAndSlug({ project }: RowProps) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium" title={project.title}>
        {project.title}
      </p>
      <p className="truncate text-xs text-muted-foreground">{project.slug}</p>
    </div>
  );
}

function RowActions({ project }: RowProps) {
  return (
    <div className="flex items-center gap-1.5">
      <DeleteForeverButton
        kind="project"
        title={project.title}
        slug={project.slug}
        deleteForever={deleteHiddenProject.bind(null, project.id)}
      />
      <RestoreAction project={project} />
    </div>
  );
}

// A part can't come back on its own to a series that's hidden too.
function RestoreAction({ project }: RowProps) {
  if (project.series?.isHidden) {
    return (
      <Link
        href="/admin/series?status=hidden"
        className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        Its series is hidden
      </Link>
    );
  }

  return (
    <RestoreButton
      kind="project"
      title={project.title}
      description="It goes back to the site and to the lists, as it was."
      restore={restoreHiddenProject.bind(null, project.id)}
    />
  );
}

function formatHiddenDate({ hiddenAt }: AdminProjectListItem): string {
  return hiddenAt ? formatAdminDate(hiddenAt) : '';
}
