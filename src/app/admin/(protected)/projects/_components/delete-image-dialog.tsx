'use client';

import { useState, useTransition } from 'react';
import { deleteImage } from '@/app/admin/(protected)/_actions/images';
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

type DeleteImageDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  image: { id: string; slot: string };
  // Languages that use it in the form, and in what the site shows now.
  usedIn: string[];
  savedIn: string[];
  onDeleted: () => void;
};

// Asks before deleting an image of the text, and says what it would break.
export function DeleteImageDialog({
  open,
  onOpenChange,
  image,
  usedIn,
  savedIn,
  onDeleted,
}: DeleteImageDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    if (isPending) return;
    setError(null);
    onOpenChange(next);
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await deleteImage(image.id);
        if (!result.success) return setError(result.error);
        onDeleted();
        onOpenChange(false);
      } catch (caught) {
        console.error(caught);
        setError('Could not delete the image. Try again.');
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {image.slot}?</AlertDialogTitle>
          <AlertDialogDescription>
            {usedIn.length > 0
              ? `The text uses it (${usedIn.join(', ')}), so the page will show a missing image there.`
              : savedIn.length > 0
                ? 'The site still uses it: your changes to the text are not saved yet. Save them first, or the page will show a missing image.'
                : 'The text does not use it.'}{' '}
            The file is deleted, and this can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Keep it</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={remove}
          >
            {isPending ? 'Deleting...' : 'Delete image'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
