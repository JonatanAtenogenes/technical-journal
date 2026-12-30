'use client';

import { useId, useState, useTransition } from 'react';
import { Trash2Icon } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Result } from '@/lib/content/result';

type DeleteForeverButtonProps = {
  kind: 'project' | 'series';
  title: string;
  slug: string;
  // Parts deleted with a series.
  parts?: { id: string; partNumber: number | null; title: string }[];
  // Server action, with the id already bound.
  deleteForever: () => Promise<Result>;
};

// The only action of the admin that loses text, and there's no copy of it:
// it asks for the slug, so it can't be confirmed by reflex.
export function DeleteForeverButton({
  kind,
  title,
  slug,
  parts = [],
  deleteForever,
}: DeleteForeverButtonProps) {
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isConfirmed = typed.trim() === slug;

  function handleOpenChange(next: boolean) {
    // Closing mid-request would hide its error.
    if (isPending) return;
    setTyped('');
    setError(null);
    setOpen(next);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!isConfirmed || isPending) return;

    setError(null);
    startTransition(async () => {
      try {
        // On success the item leaves the list, and this dialog with it.
        const result = await deleteForever();
        if (!result.success) setError(result.error);
      } catch (caught) {
        console.error(caught);
        setError(`Could not delete the ${kind}. Try again.`);
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${title} permanently`}
            title="Delete permanently"
            className="text-destructive hover:text-destructive"
          />
        }
      >
        <Trash2Icon />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete &quot;{title}&quot; permanently?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {parts.length > 0
              ? 'The series and all its parts are deleted, with their texts and images.'
              : 'Its texts and images are deleted.'}{' '}
            This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {parts.length > 0 && (
          <ul className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border p-3 text-sm">
            {parts.map((part) => (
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
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor={inputId} className="block leading-normal">
              Type{' '}
              <span className="font-mono break-all select-all">{slug}</span> to
              confirm
            </Label>
            <Input
              id={inputId}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={isPending}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Keep it</AlertDialogCancel>
            <Button
              type="submit"
              variant="destructive"
              disabled={!isConfirmed || isPending}
            >
              {isPending ? 'Deleting...' : `Delete ${kind}`}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
