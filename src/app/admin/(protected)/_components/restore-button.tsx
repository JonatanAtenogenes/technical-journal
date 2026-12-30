'use client';

import { useState, useTransition } from 'react';
import { RotateCcwIcon } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type { Result } from '@/lib/content/result';

type RestoreButtonProps = {
  kind: 'project' | 'series';
  title: string;
  // What comes back, for the confirmation.
  description: string;
  // Server action, with the id already bound.
  restore: () => Promise<Result>;
};

// Asks first, like hiding does: restoring publishes the entry again.
export function RestoreButton({
  kind,
  title,
  description,
  restore,
}: RestoreButtonProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    // Closing mid-request would hide its error.
    if (isPending) return;
    setError(null);
    setOpen(next);
  }

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      try {
        // On success the item leaves the list, and this dialog with it.
        const result = await restore();
        if (!result.success) setError(result.error);
      } catch (caught) {
        console.error(caught);
        setError(`Could not restore the ${kind}. Try again.`);
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <Button variant="outline" size="sm" aria-label={`Restore ${title}`} />
        }
      >
        <RotateCcwIcon data-icon="inline-start" />
        Restore
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Restore &quot;{title}&quot;?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={isPending}>
            {isPending ? 'Restoring...' : `Restore ${kind}`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
