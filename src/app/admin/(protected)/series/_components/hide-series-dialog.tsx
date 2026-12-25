'use client';

import { useState, useTransition } from 'react';
import { softDeleteSeries } from '../actions';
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

type HideSeriesDialogProps = {
  seriesId: string;
  seriesTitle: string;
  partCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Only the dialog, like the one for projects: the button on desktop and
// the menu item on mobile open the same one.
export function HideSeriesDialog({
  seriesId,
  seriesTitle,
  partCount,
  open,
  onOpenChange,
}: HideSeriesDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    // Closing mid-request would hide its error.
    if (isPending) return;
    setError(null);
    onOpenChange(next);
  }

  function handleConfirm() {
    startTransition(async () => {
      try {
        // Success redirects to the list, so only a failure returns.
        const result = await softDeleteSeries(seriesId);
        if (result?.success === false) setError(result.error);
      } catch (caught) {
        console.error(caught);
        setError('Could not hide the series. Try again.');
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hide &quot;{seriesTitle}&quot;?</AlertDialogTitle>
          <AlertDialogDescription>
            {partCount > 0 &&
              `Its ${partCount === 1 ? 'part is' : `${partCount} parts are`} hidden with it. `}
            Nothing is deleted: it can be restored later from the database.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={isPending}>
            {isPending ? 'Hiding...' : 'Hide series'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
