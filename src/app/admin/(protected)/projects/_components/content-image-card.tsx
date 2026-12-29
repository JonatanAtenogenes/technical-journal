'use client';

import { useState } from 'react';
import {
  CheckIcon,
  CopyIcon,
  EllipsisIcon,
  ImageUpIcon,
  Trash2Icon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ProjectImage } from '@/lib/content/images/queries';
import { getImagePublicUrl } from '@/lib/supabase/storage';
import { cn } from '@/lib/utils';

const COPIED_MS = 2000;

type ContentImageCardProps = {
  image: ProjectImage;
  // Where the text uses it: "en", "es" or both. Empty when it doesn't.
  languages: string[];
  onEdit: () => void;
  onReplace: () => void;
  onDelete: () => void;
};

// Both cards are a row on mobile, where the list is read from top to
// bottom, and a tile in the grid from sm up.

export function ContentImageCard({
  image,
  languages,
  onEdit,
  onReplace,
  onDelete,
}: ContentImageCardProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  );
  const slot = image.slot_key;
  const tag = `<ProjectImage slot="${slot}" />`;
  const isUsed = languages.length > 0;

  async function copyTag() {
    try {
      // Browsers only offer the clipboard over https or localhost: opening
      // the admin from a phone by IP ends in the catch.
      await navigator.clipboard.writeText(tag);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), COPIED_MS);
    } catch {
      setCopyState('failed');
    }
  }

  return (
    <li className="flex flex-col gap-2.5 overflow-hidden rounded-xl border p-2.5 sm:gap-0 sm:p-0">
      <div className="flex items-center gap-3 sm:flex-col sm:items-stretch sm:gap-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={getImagePublicUrl(image.storage_path)}
          alt={image.alt.en}
          loading="lazy"
          className="aspect-video w-24 shrink-0 rounded-lg bg-muted object-contain sm:w-full sm:rounded-none"
        />
        <div className="min-w-0 space-y-1 sm:p-3 sm:pb-2">
          <p className="truncate font-mono text-xs font-semibold">{slot}</p>
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {image.caption?.en ?? image.alt.en}
          </p>
          <p
            className={cn(
              'inline-block rounded-full px-2 py-0.5 text-xs font-medium',
              isUsed
                ? 'bg-status-completed text-status-completed-foreground'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {isUsed ? `In the text (${languages.join(', ')})` : 'Not used'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:mt-auto sm:p-3 sm:pt-0">
        <Button
          variant="outline"
          size="sm"
          onClick={onEdit}
          aria-label={`Edit ${slot}`}
        >
          Edit
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onReplace}
          aria-label={`Replace ${slot}`}
        >
          Replace
        </Button>
        <span
          role="status"
          className="ml-auto flex items-center gap-1 text-xs text-muted-foreground"
        >
          {copyState === 'copied' && (
            <>
              <CheckIcon className="size-3.5" aria-hidden="true" />
              Copied
            </>
          )}
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`More actions for ${slot}`}
              />
            }
          >
            <EllipsisIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={copyTag}>
              <CopyIcon />
              Copy tag
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              <Trash2Icon />
              Delete…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Selectable, so it can still be copied by hand. */}
      {copyState === 'failed' && (
        <p className="text-xs text-muted-foreground sm:px-3 sm:pb-3">
          Could not copy. The tag is{' '}
          <code className="break-all text-foreground select-all">{tag}</code>
        </p>
      )}
    </li>
  );
}

// An image the text asks for and nobody has uploaded.
export function MissingImageCard({
  slot,
  languages,
  onUpload,
}: {
  slot: string;
  languages: string[];
  onUpload: () => void;
}) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-status-progress-dot bg-status-progress/50 p-3 sm:min-h-52 sm:flex-col sm:justify-center sm:text-center">
      <div className="min-w-0 space-y-1 sm:flex sm:w-full sm:flex-col sm:items-center">
        <ImageUpIcon
          aria-hidden="true"
          className="hidden size-6 text-status-progress-foreground sm:block"
        />
        <p className="max-w-full truncate font-mono text-xs font-semibold">
          {slot}
        </p>
        <p className="text-xs text-status-progress-foreground">
          Used in the text ({languages.join(', ')})
        </p>
      </div>
      <Button size="sm" onClick={onUpload} aria-label={`Upload ${slot}`}>
        Upload
      </Button>
    </li>
  );
}
