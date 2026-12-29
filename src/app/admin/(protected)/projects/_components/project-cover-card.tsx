'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { ImageOffIcon } from 'lucide-react';
import { ImageDialog } from '@/app/admin/(protected)/_components/image-dialog';
import {
  deleteImage,
  updateImage,
  uploadCoverImage,
} from '@/app/admin/(protected)/_actions/images';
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
import type { ProjectFormData } from '@/lib/content/projects/mappers';
import { getImagePublicUrl } from '@/lib/supabase/storage';
import { cn } from '@/lib/utils';

type ProjectCoverCardProps = {
  projectId: string;
  cover: ProjectFormData['cover'];
  // null for a standalone project.
  series: ProjectFormData['series'];
  onSaved: () => void;
};

// The cover the entry shows on the site and where it comes from: its own,
// or the one of its series.
export function ProjectCoverCard({
  projectId,
  cover,
  series,
  onSaved,
}: ProjectCoverCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // The same rule toProject follows on the site.
  const shown = cover ?? series?.cover;

  function remove() {
    if (!cover) return;
    setIsRemoving(false);
    setError(null);
    startTransition(async () => {
      try {
        const result = await deleteImage(cover.id);
        if (result.success) onSaved();
        else setError(result.error);
      } catch (caught) {
        console.error(caught);
        setError('Could not remove the cover. Try again.');
      }
    });
  }

  return (
    <section aria-label="Cover" className="space-y-3">
      <h2 className="font-semibold">Cover</h2>

      {/* A row on mobile, so the images below stay in view. */}
      <div className="flex items-start gap-3 overflow-hidden rounded-xl border p-2.5 md:block md:p-0">
        <div className="flex aspect-video w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground md:w-full md:rounded-none">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={getImagePublicUrl(shown.storage_path)}
              alt=""
              className="size-full object-cover"
            />
          ) : (
            <ImageOffIcon className="size-7" />
          )}
        </div>

        <div className="min-w-0 space-y-3 md:p-3">
          <div className="space-y-1.5">
            <span
              className={cn(
                'inline-block rounded-full px-2 py-0.5 text-xs font-medium',
                shown
                  ? 'bg-status-completed text-status-completed-foreground'
                  : 'bg-status-progress text-status-progress-foreground',
              )}
            >
              {cover
                ? 'Its own cover'
                : shown
                  ? 'Using the series cover'
                  : 'No cover'}
            </span>
            {series && !cover && (
              <p className="text-xs text-muted-foreground">
                {shown
                  ? 'Every part shows it unless it has its own.'
                  : 'Neither this part nor its series has one.'}{' '}
                <Link
                  href={`/admin/series/${series.slug}/edit?step=cover`}
                  className="font-medium text-foreground underline underline-offset-3"
                >
                  Series cover
                </Link>
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={shown ? 'outline' : 'default'}
              size="sm"
              disabled={isPending}
              onClick={() => setIsEditing(true)}
            >
              {cover
                ? 'Edit cover'
                : shown
                  ? 'Use its own cover'
                  : 'Upload cover'}
            </Button>
            {cover && (
              <Button
                variant="ghost"
                size="sm"
                disabled={isPending}
                className="text-destructive hover:text-destructive"
                onClick={() => setIsRemoving(true)}
              >
                {isPending
                  ? 'Removing...'
                  : series?.cover
                    ? 'Use the series cover'
                    : 'Remove'}
              </Button>
            )}
          </div>

          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>

      <ImageDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        title={cover ? 'Edit cover' : 'Upload cover'}
        description="Shown on the cards of the site. 1200×630 or wider."
        kind="cover"
        initialFields={{
          altEn: cover?.alt.en ?? '',
          altEs: cover?.alt.es ?? '',
        }}
        currentUrl={cover && getImagePublicUrl(cover.storage_path)}
        saveLabel={cover ? 'Save cover' : 'Upload cover'}
        onSave={async (file, { altEn, altEs }) => {
          if (file) {
            return uploadCoverImage({
              file,
              owner: 'project',
              ownerId: projectId,
              altEn,
              altEs,
            });
          }
          return updateImage({ imageId: cover?.id, altEn, altEs });
        }}
        onSaved={onSaved}
      />

      <AlertDialog open={isRemoving} onOpenChange={setIsRemoving}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {series?.cover ? 'Use the series cover?' : 'Remove this cover?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {series?.cover
                ? 'Its own cover is deleted and it shows the one of its series.'
                : 'The file is deleted and the entry is left without a cover.'}{' '}
              This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Delete cover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
