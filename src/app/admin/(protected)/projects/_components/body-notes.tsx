import { CheckIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getHeadingLevels } from '@/lib/mdx/heading-levels';
import { getImageSlots } from '@/lib/mdx/image-slots';

// Changing the language on the site keeps the reading position by heading
// number, so both bodies need the same headings at the same levels.
export function HeadingsNote({
  en,
  es,
  className,
}: {
  en: string;
  es: string;
  className?: string;
}) {
  // Nothing to compare until both are written.
  if (!en.trim() || !es.trim()) return null;

  const enLevels = getHeadingLevels(en);
  const esLevels = getHeadingLevels(es);

  const longest = Math.max(enLevels.length, esLevels.length);
  let firstDifference = 0;
  while (
    firstDifference < longest &&
    enLevels[firstDifference] === esLevels[firstDifference]
  ) {
    firstDifference++;
  }
  const matches = firstDifference === longest;

  return (
    <p
      className={cn(
        'text-xs',
        matches ? 'text-muted-foreground' : 'text-status-progress-foreground',
        className,
      )}
    >
      {matches
        ? 'Same headings in both languages'
        : `Headings differ from number ${firstDifference + 1}`}{' '}
      · EN {enLevels.length}, ES {esLevels.length}
    </p>
  );
}

// Images the body asks for: green when uploaded, amber when missing.
export function SlotsNote({
  source,
  uploadedSlots,
}: {
  source: string;
  // Undefined while creating: nothing can be uploaded yet.
  uploadedSlots?: string[];
}) {
  const slots = getImageSlots(source);
  if (slots.length === 0) return null;

  const isUploaded = (slot: string) => uploadedSlots?.includes(slot) ?? false;

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
      Images in this body:
      {slots.map((slot) => (
        <code
          key={slot}
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5',
            isUploaded(slot)
              ? 'bg-status-completed text-status-completed-foreground'
              : 'bg-status-progress text-status-progress-foreground',
          )}
        >
          {isUploaded(slot) && (
            <CheckIcon className="size-3" aria-label="Uploaded" />
          )}
          {slot}
        </code>
      ))}
      {!slots.every(isUploaded) && (
        <span>
          {uploadedSlots
            ? 'The ones in amber are missing.'
            : 'You upload them after saving.'}
        </span>
      )}
    </div>
  );
}

// Tags the site leaves out, so a missing piece of text has an explanation.
export function RemovedTagsNote({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;

  return (
    <p className="rounded-lg bg-status-progress px-3 py-2 text-xs break-words text-status-progress-foreground">
      Left out of the site, with what they have inside:{' '}
      {tags.map((tag) => `<${tag}>`).join(', ')}. To show a tag as an example,
      write it as code.
    </p>
  );
}
