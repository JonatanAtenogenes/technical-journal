'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  DownloadIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  EyeOffIcon,
} from 'lucide-react';
import { useExport } from '@/app/admin/(protected)/_components/use-export';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { HideSeriesDialog } from './hide-series-dialog';

type SeriesActionsProps = {
  series: { id: string; slug: string; title: string };
  partCount: number;
};

// Edit is always visible. The others are buttons on desktop and go
// behind a menu on mobile, where they don't fit next to the title.
export function SeriesActions({ series, partCount }: SeriesActionsProps) {
  const [hideOpen, setHideOpen] = useState(false);
  const { isExporting, startExport, exportNotice } = useExport({
    kind: 'series',
    slug: series.slug,
  });

  // Without visible parts the public page doesn't exist (404).
  const publicHref = partCount > 0 ? `/en/series/${series.slug}` : null;

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {publicHref && (
        <Button
          variant="ghost"
          size="icon"
          className="hidden md:inline-flex"
          nativeButton={false}
          render={<a href={publicHref} target="_blank" rel="noreferrer" />}
          aria-label={`Open ${series.title} on the site`}
          title="Open on the site"
        >
          <ExternalLinkIcon />
        </Button>
      )}

      <Button
        variant="outline"
        className="hidden md:inline-flex"
        onClick={startExport}
        disabled={isExporting}
      >
        <DownloadIcon data-icon="inline-start" />
        Export
      </Button>

      <Button
        variant="outline"
        nativeButton={false}
        render={<Link href={`/admin/series/${series.slug}/edit`} />}
      >
        Edit series
      </Button>

      <Button
        variant="ghost"
        className="hidden text-destructive hover:text-destructive md:inline-flex"
        onClick={() => setHideOpen(true)}
      >
        Hide series…
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-lg"
              className="md:hidden"
              aria-label={`More actions for ${series.title}`}
            />
          }
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {publicHref && (
            <DropdownMenuItem
              render={<a href={publicHref} target="_blank" rel="noreferrer" />}
            >
              <ExternalLinkIcon />
              Open on the site
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={startExport}>
            <DownloadIcon />
            Export
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setHideOpen(true)}
          >
            <EyeOffIcon />
            Hide series…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Outside the menu, so closing it doesn't unmount the dialog or
          the export message. */}
      {exportNotice}
      <HideSeriesDialog
        seriesId={series.id}
        seriesTitle={series.title}
        partCount={partCount}
        open={hideOpen}
        onOpenChange={setHideOpen}
      />
    </div>
  );
}
