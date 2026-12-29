import { ImageUpIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ProjectImage } from '@/lib/content/images/queries';
import { getImagePublicUrl } from '@/lib/supabase/storage';

// Both cards are a row on mobile, where the list is read from top to
// bottom, and a tile in the grid from sm up.

export function ContentImageCard({ image }: { image: ProjectImage }) {
  return (
    <li className="flex items-center gap-3 overflow-hidden rounded-xl border p-2.5 sm:flex-col sm:items-stretch sm:gap-0 sm:p-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={getImagePublicUrl(image.storage_path)}
        alt={image.alt.en}
        loading="lazy"
        className="aspect-video w-24 shrink-0 rounded-lg bg-muted object-contain sm:w-full sm:rounded-none"
      />
      <div className="min-w-0 space-y-1 sm:p-3">
        <p className="truncate font-mono text-xs font-semibold">
          {image.slot_key}
        </p>
        <p className="line-clamp-2 text-xs text-muted-foreground">
          {image.caption?.en ?? image.alt.en}
        </p>
      </div>
    </li>
  );
}

// An image the text asks for and nobody has uploaded.
export function MissingImageCard({
  slot,
  languages,
  onUpload,
}: {
  slot: string;
  // Where the text uses it: "en", "es" or both.
  languages: string[];
  onUpload: () => void;
}) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-status-progress-dot bg-status-progress/50 p-3 sm:min-h-52 sm:flex-col sm:justify-center sm:text-center">
      <div className="min-w-0 space-y-1 sm:flex sm:w-full sm:flex-col sm:items-center">
        <ImageUpIcon
          aria-hidden="true"
          className="hidden size-6 text-status-progress-foreground sm:block"
        />
        <p className="max-w-full truncate font-mono text-xs font-semibold">
          {slot}
        </p>
        <p className="text-xs text-status-progress-foreground">
          Used in the text ({languages.join(', ')})
        </p>
      </div>
      <Button size="sm" onClick={onUpload} aria-label={`Upload ${slot}`}>
        Upload
      </Button>
    </li>
  );
}
