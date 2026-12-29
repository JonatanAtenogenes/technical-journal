'use client';

import { useState, useTransition } from 'react';
import {
  ImagePicker,
  type PickedImage,
} from '@/app/admin/(protected)/_components/image-picker';
import {
  deleteImage,
  updateImage,
  uploadCoverImage,
} from '@/app/admin/(protected)/images/actions';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Result } from '@/lib/content/result';
import type { SeriesFormData } from '@/lib/content/series/mappers';
import { getImagePublicUrl } from '@/lib/supabase/storage';

type SeriesCoverStepProps = {
  seriesId: string;
  cover: SeriesFormData['cover'];
  // Whether something here hasn't been saved, so leaving can ask first.
  onDirtyChange: (isDirty: boolean) => void;
  onSaved: () => void;
};

// Step 2: the cover its parts share. It saves on its own, apart from the
// details: a file can't wait in the form like a text does.
export function SeriesCoverStep({
  seriesId,
  cover,
  onDirtyChange,
  onSaved,
}: SeriesCoverStepProps) {
  const saved = { altEn: cover?.alt.en ?? '', altEs: cover?.alt.es ?? '' };
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [alt, setAlt] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isAltDirty = alt.altEn !== saved.altEn || alt.altEs !== saved.altEs;
  const canSave = picked !== null || (cover !== null && isAltDirty);

  function pick(image: PickedImage) {
    setPicked(image);
    setError(null);
    onDirtyChange(true);
  }

  function changeAlt(patch: Partial<typeof alt>) {
    const next = { ...alt, ...patch };
    setAlt(next);
    setError(null);
    onDirtyChange(
      picked !== null ||
        next.altEn !== saved.altEn ||
        next.altEs !== saved.altEs,
    );
  }

  function run(action: () => Promise<Result<unknown>>, onDone: () => void) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.success) {
          setError(result.error);
          return;
        }
        onDone();
        onDirtyChange(false);
        onSaved();
      } catch (caught) {
        // The network, or the server's size limit: both throw.
        console.error(caught);
        setError('Could not save the cover. Try again.');
      }
    });
  }

  function save() {
    // Trimmed like the server does, so the fields match what gets saved.
    const texts = { altEn: alt.altEn.trim(), altEs: alt.altEs.trim() };
    setAlt(texts);

    if (!texts.altEn) {
      setError('English alt text is required.');
      return;
    }

    if (picked) {
      run(
        () =>
          uploadCoverImage({
            file: picked.file,
            owner: 'series',
            ownerId: seriesId,
            ...texts,
          }),
        () => setPicked(null),
      );
    } else if (cover) {
      run(
        () => updateImage({ imageId: cover.id, ...texts }),
        () => {},
      );
    }
  }

  function remove() {
    if (!cover) return;
    run(
      () => deleteImage(cover.id),
      () => {
        setPicked(null);
        setAlt({ altEn: '', altEs: '' });
      },
    );
  }

  return (
    <div
      inert={isPending}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,42rem)_20rem] lg:gap-8"
    >
      <ImagePicker
        picked={picked}
        onPick={pick}
        currentUrl={cover && getImagePublicUrl(cover.storage_path)}
        title="Drop the cover here"
        hint="Converted to WebP · up to 5 MB · 1200×630 or wider"
      />

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="cover-alt-en">Alt text (English)</Label>
          <Input
            id="cover-alt-en"
            value={alt.altEn}
            onChange={(e) => changeAlt({ altEn: e.target.value })}
            placeholder="Describe the image"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cover-alt-es">Alt text (Spanish)</Label>
          <Input
            id="cover-alt-es"
            value={alt.altEs}
            onChange={(e) => changeAlt({ altEs: e.target.value })}
            placeholder="Describe la imagen"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={!canSave || isPending} onClick={save}>
            {isPending
              ? 'Saving...'
              : !picked && cover
                ? 'Save alt text'
                : cover
                  ? 'Replace cover'
                  : 'Upload cover'}
          </Button>
          {cover && (
            <RemoveCoverButton disabled={isPending} onRemove={remove} />
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="space-y-1 rounded-xl border bg-muted/40 p-4">
          <p className="text-sm font-semibold">Every part uses this cover</p>
          <p className="text-xs text-muted-foreground">
            A part can still have its own; that one wins. If a part leaves the
            series, it stops using it.
          </p>
        </div>
      </div>
    </div>
  );
}

function RemoveCoverButton({
  disabled,
  onRemove,
}: {
  disabled: boolean;
  onRemove: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            disabled={disabled}
            className="text-destructive hover:text-destructive"
          />
        }
      >
        Remove cover
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove this cover?</AlertDialogTitle>
          <AlertDialogDescription>
            The parts without their own cover will have none. The file is
            deleted, and this can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={onRemove}>Remove cover</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
