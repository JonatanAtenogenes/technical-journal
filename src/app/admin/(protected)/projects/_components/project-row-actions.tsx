'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  DownloadIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  EyeOffIcon,
  PencilIcon,
} from 'lucide-react';
import { useExport } from '@/app/admin/(protected)/_components/use-export';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { HideProjectDialog } from './hide-project-button';

type ProjectRowActionsProps = {
  project: { id: string; slug: string; title: string };
  // "buttons": all visible, for the desktop table.
  // "menu": behind a single button, for the mobile cards.
  variant: 'buttons' | 'menu';
};

export function ProjectRowActions({
  project,
  variant,
}: ProjectRowActionsProps) {
  const [hideOpen, setHideOpen] = useState(false);
  const { startExport, exportNotice } = useExport({
    kind: 'project',
    slug: project.slug,
  });

  const editHref = `/admin/projects/${project.slug}`;
  // The admin shows English titles, so it opens the English page.
  const publicHref = `/en/projects/${project.slug}`;

  return (
    <>
      {variant === 'buttons' ? (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            nativeButton={false}
            render={<a href={publicHref} target="_blank" rel="noreferrer" />}
            aria-label={`Open ${project.title} on the site`}
            title="Open on the site"
          >
            <ExternalLinkIcon />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href={editHref} />}
          >
            Edit
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setHideOpen(true)}
            aria-label={`Hide ${project.title}`}
            title="Hide"
          >
            <EyeOffIcon />
          </Button>
        </div>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-lg"
                aria-label={`Actions for ${project.title}`}
              />
            }
          >
            <EllipsisIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem render={<Link href={editHref} />}>
              <PencilIcon />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              render={<a href={publicHref} target="_blank" rel="noreferrer" />}
            >
              <ExternalLinkIcon />
              Open on the site
            </DropdownMenuItem>
            <DropdownMenuItem onClick={startExport}>
              <DownloadIcon />
              Export
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setHideOpen(true)}>
              <EyeOffIcon />
              Hide
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Outside the menu: inside it, closing the menu would unmount the
          dialog that was just opened, or the export message. */}
      {exportNotice}
      <HideProjectDialog
        projectId={project.id}
        projectTitle={project.title}
        from="list"
        open={hideOpen}
        onOpenChange={setHideOpen}
      />
    </>
  );
}
