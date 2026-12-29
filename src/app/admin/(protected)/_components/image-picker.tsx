'use client';

import { useRef, useState, type DragEvent } from 'react';
import { ImageUpIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { IMAGE_MIME_TYPES } from '@/lib/content/images/constants';
import { prepareImage } from '@/lib/images/to-webp';
import { cn } from '@/lib/utils';

export type PickedImage = {
  // Already converted, ready to upload.
  file: File;
  previewUrl: string;
  originalSize: number;
};

type ImagePickerProps = {
  picked: PickedImage | null;
  onPick: (image: PickedImage) => void;
  // The image already uploaded, if any.
  currentUrl: string | null;
  title: string;
  hint: string;
  // cover crops it like the cards of the site; contain shows all of it.
  fit?: 'cover' | 'contain';
};

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Picks one image, dropped or from a file dialog, and converts it before
// handing it over. It doesn't upload: the form around it does.
export function ImagePicker({
  picked,
  onPick,
  currentUrl,
  title,
  hint,
  fit = 'cover',
}: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const url = picked?.previewUrl ?? currentUrl;

  async function pick(file: File | undefined) {
    if (!file || isConverting) return;

    setError(null);
    setIsConverting(true);
    const result = await prepareImage(file);
    setIsConverting(false);

    if ('error' in result) {
      setError(result.error);
      return;
    }

    if (picked) URL.revokeObjectURL(picked.previewUrl);
    onPick({
      file: result.file,
      previewUrl: URL.createObjectURL(result.file),
      originalSize: file.size,
    });
  }

  function handleDrop(event: DragEvent) {
    // Without this, the browser leaves the page to open the file.
    event.preventDefault();
    setIsDragging(false);
    void pick(event.dataTransfer.files[0]);
  }

  return (
    <div className="space-y-2">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'relative flex aspect-video flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border bg-muted/40 p-4 text-center',
          !url && 'border-dashed',
          isDragging && 'border-primary bg-status-completed',
        )}
      >
        {url ? (
          <>
            {/* Plain <img>: next/image can't load a file that is still in
                the browser. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt=""
              className={cn(
                'absolute inset-0 size-full',
                fit === 'cover' ? 'object-cover' : 'object-contain',
              )}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={isConverting}
              onClick={() => inputRef.current?.click()}
              className="absolute right-3 bottom-3 bg-background hover:bg-muted dark:bg-background dark:hover:bg-muted"
            >
              {isConverting ? 'Converting...' : 'Choose another'}
            </Button>
          </>
        ) : (
          <>
            <ImageUpIcon className="size-6 text-muted-foreground" />
            <p className="font-medium">{title}</p>
            <p className="text-xs text-muted-foreground">{hint}</p>
            <Button
              disabled={isConverting}
              onClick={() => inputRef.current?.click()}
              className="mt-1"
            >
              {isConverting ? 'Converting...' : 'Choose file'}
            </Button>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_MIME_TYPES.join(',')}
          aria-label={title}
          className="hidden"
          onChange={(event) => {
            void pick(event.target.files?.[0]);
            // So choosing the same file again still counts as a change.
            event.target.value = '';
          }}
        />
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        picked && (
          <p className="text-xs text-muted-foreground">
            {picked.file.size < picked.originalSize
              ? `Converted to WebP: ${formatSize(picked.originalSize)} → ${formatSize(picked.file.size)}`
              : `Kept as it is: ${formatSize(picked.file.size)}`}
          </p>
        )
      )}
    </div>
  );
}
