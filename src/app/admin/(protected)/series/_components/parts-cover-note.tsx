'use client';

import { useState, useTransition } from 'react';
import { removePartCovers } from '@/app/admin/(protected)/_actions/images';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type { SeriesFormData } from '@/lib/content/series/mappers';

type PartsCoverNoteProps = {
  seriesId: string;
  parts: SeriesFormData['parts'];
  // Without a cover to share, there's nothing the parts could use instead.
  hasCover: boolean;
  onSaved: () => void;
};

// Says which parts use the cover of the series, and offers to drop the
// covers of the ones that have their own.
export function PartsCoverNote({
  seriesId,
  parts,
  hasCover,
  onSaved,
}: PartsCoverNoteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const withOwnCover = parts.filter((part) => part.hasOwnCover);
  const canShare = hasCover && withOwnCover.length > 0;
  const isSingle = withOwnCover.length === 1;

  function handleOpenChange(next: boolean) {
    if (isPending) return;
    setError(null);
    setIsOpen(next);
  }

  function shareWithEveryPart() {
    setError(null);
    startTransition(async () => {
      try {
        // The parts on the list and no others: one could have got its own
        // cover since the page opened.
        const result = await removePartCovers({
          seriesId,
          partIds: withOwnCover.map((part) => part.id),
        });
        if (!result.success) return setError(result.error);
        onSaved();
        setIsOpen(false);
      } catch (caught) {
        console.error(caught);
        setError('Could not remove the covers. Try again.');
      }
    });
  }

  return (
    <div className="space-y-3 rounded-xl border bg-muted/40 p-4">
      <div className="space-y-1">
        <p className="text-sm font-semibold">
          {canShare
            ? `${withOwnCover.length} of ${parts.length} parts ${isSingle ? 'has its' : 'have their'} own cover`
            : hasCover
              ? 'Every part uses this cover'
              : 'Every part will use this cover'}
        </p>
        <p className="text-xs text-muted-foreground">
          {canShare
            ? `${isSingle ? 'It shows its' : 'They show their'} own instead of this one.`
            : 'A part can still have its own; that one wins. If a part leaves the series, it stops using it.'}
        </p>
      </div>

      {canShare && (
        <Button variant="outline" size="sm" onClick={() => setIsOpen(true)}>
          Use it in every part…
        </Button>
      )}

      <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Use this cover in every part?</AlertDialogTitle>
            <AlertDialogDescription>
              {isSingle
                ? "This part's own cover is deleted, and this can't be undone."
                : "These parts' own covers are deleted, and this can't be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <ul className="max-h-60 space-y-1.5 overflow-y-auto rounded-lg border p-3 text-sm">
            {withOwnCover.map((part) => (
              <li key={part.id} className="flex gap-2">
                {part.partNumber !== null && (
                  <span className="shrink-0 text-muted-foreground">
                    P{part.partNumber}
                  </span>
                )}
                <span className="min-w-0 break-words">{part.title}</span>
              </li>
            ))}
          </ul>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>
              {isSingle ? 'Keep it' : 'Keep them'}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isPending}
              onClick={shareWithEveryPart}
            >
              {isPending
                ? 'Deleting...'
                : isSingle
                  ? 'Delete 1 cover'
                  : `Delete ${withOwnCover.length} covers`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
