'use client';

import { useState, useTransition } from 'react';
import { softDeleteProject } from '../actions';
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
import { unstable_rethrow } from 'next/navigation';

type HideProjectDialogProps = {
  projectId: string;
  projectTitle: string;
  // Where it was opened from: decides if the action leaves the page.
  from: 'list' | 'editor';
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Only the dialog, without a trigger: each place opens it from its own
// control (row icon, mobile menu item, button in the form).
export function HideProjectDialog({
  projectId,
  projectTitle,
  from,
  open,
  onOpenChange,
}: HideProjectDialogProps) {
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
        const result = await softDeleteProject(projectId, from);
        // From the editor, success redirects and nothing below runs.
        if (result?.success === false) {
          setError(result.error);
        } else {
          onOpenChange(false);
        }
      } catch (caught) {
        // The redirect also arrives here, as an error of Next.js: it has to
        // go on its way.
        unstable_rethrow(caught);
        console.error(caught);
        setError('Could not hide the project. Try again.');
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hide &quot;{projectTitle}&quot;?</AlertDialogTitle>
          <AlertDialogDescription>
            It disappears from the site. Nothing is deleted: it stays under
            Hidden, in All entries, and can be restored from there.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={isPending}>
            {isPending ? 'Hiding...' : 'Hide project'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// Labeled button for the edit form.
export function HideProjectButton({
  projectId,
  projectTitle,
}: {
  projectId: string;
  projectTitle: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="text-destructive"
        onClick={() => setOpen(true)}
      >
        Hide…
      </Button>
      <HideProjectDialog
        projectId={projectId}
        projectTitle={projectTitle}
        from="editor"
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
