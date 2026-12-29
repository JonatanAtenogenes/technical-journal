'use client';

import { useState, useTransition } from 'react';
import { unstable_rethrow } from 'next/navigation';
import {
  ImagePicker,
  type PickedImage,
} from '@/app/admin/(protected)/_components/image-picker';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Result } from '@/lib/content/result';

export type ImageFields = {
  slotKey: string;
  altEn: string;
  altEs: string;
  captionEn: string;
  captionEs: string;
};

const NO_FIELDS: ImageFields = {
  slotKey: '',
  altEn: '',
  altEs: '',
  captionEn: '',
  captionEs: '',
};

type ImageDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  // Content images have a caption and a slot; covers have neither.
  kind: 'cover' | 'content';
  initialFields?: Partial<ImageFields>;
  // The image already uploaded, if any. Without one, a file is required.
  currentUrl?: string | null;
  // To replace an image: the current one shows, but it doesn't count.
  requiresNewFile?: boolean;
  saveLabel: string;
  // file: null when only the texts changed.
  onSave: (file: File | null, fields: ImageFields) => Promise<Result<unknown>>;
  onSaved: () => void;
};

// Picks a file and writes its texts, for covers and content images alike.
export function ImageDialog(props: ImageDialogProps) {
  const [isPending, startTransition] = useTransition();
  const { open, onOpenChange } = props;

  return (
    <Dialog
      open={open}
      // Closing halfway through an upload would hide how it ended.
      onOpenChange={(next) => !isPending && onOpenChange(next)}
      // A click outside would lose the file and the texts.
      disablePointerDismissal
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        {/* Its own component: it unmounts when the dialog closes, so it
            opens clean every time. */}
        <ImageDialogForm
          {...props}
          isPending={isPending}
          startTransition={startTransition}
        />
      </DialogContent>
    </Dialog>
  );
}

function ImageDialogForm({
  onOpenChange,
  title,
  description,
  kind,
  initialFields,
  currentUrl = null,
  requiresNewFile = false,
  saveLabel,
  onSave,
  onSaved,
  isPending,
  startTransition,
}: ImageDialogProps & {
  isPending: boolean;
  startTransition: (action: () => Promise<void>) => void;
}) {
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [fields, setFields] = useState({ ...NO_FIELDS, ...initialFields });
  const [error, setError] = useState<string | null>(null);

  const isContent = kind === 'content';
  // A slot that comes from the text can't change here, or they wouldn't
  // match.
  const isSlotFixed = Boolean(initialFields?.slotKey);

  function change(patch: Partial<ImageFields>) {
    setFields((prev) => ({ ...prev, ...patch }));
    setError(null);
  }

  function save() {
    if (!picked && (requiresNewFile || !currentUrl)) {
      return setError(
        requiresNewFile
          ? 'Choose the new image first.'
          : 'Choose an image first.',
      );
    }
    if (isContent && !fields.slotKey.trim()) {
      return setError('The slot is required: the text finds it by that name.');
    }
    if (!fields.altEn.trim()) return setError('English alt text is required.');

    setError(null);
    startTransition(async () => {
      try {
        const result = await onSave(picked?.file ?? null, fields);
        if (!result.success) return setError(result.error);
        onSaved();
        onOpenChange(false);
      } catch (caught) {
        unstable_rethrow(caught);
        // The network, or the server's size limit: both throw.
        console.error(caught);
        setError('Could not save the image. Try again.');
      }
    });
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-8">{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      <div inert={isPending} className="min-w-0 space-y-4">
        <ImagePicker
          picked={picked}
          onPick={(image) => {
            setPicked(image);
            setError(null);
          }}
          currentUrl={currentUrl}
          title="Drop the image here"
          hint="Converted to WebP · up to 5 MB"
          fit={isContent ? 'contain' : 'cover'}
        />

        {isContent && !isSlotFixed && (
          <Field
            id="image-slot"
            label="Slot"
            value={fields.slotKey}
            onChange={(slotKey) => change({ slotKey })}
            placeholder="sync-sequence"
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="image-alt-en"
            label="Alt text (English)"
            value={fields.altEn}
            onChange={(altEn) => change({ altEn })}
            placeholder="Describe the image"
          />
          <Field
            id="image-alt-es"
            label="Alt text (Spanish)"
            value={fields.altEs}
            onChange={(altEs) => change({ altEs })}
            placeholder="Describe la imagen"
          />
          {isContent && (
            <>
              <Field
                id="image-caption-en"
                label="Caption (English)"
                value={fields.captionEn}
                onChange={(captionEn) => change({ captionEn })}
                placeholder="Optional, shown below"
              />
              <Field
                id="image-caption-es"
                label="Caption (Spanish)"
                value={fields.captionEs}
                onChange={(captionEs) => change({ captionEs })}
                placeholder="Opcional, va debajo"
              />
            </>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </Button>
        <Button disabled={isPending} onClick={save}>
          {isPending ? 'Saving...' : saveLabel}
        </Button>
      </DialogFooter>
    </>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
