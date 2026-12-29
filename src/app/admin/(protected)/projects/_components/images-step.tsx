'use client';

import { useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { ImageDialog } from '@/app/admin/(protected)/_components/image-dialog';
import { uploadContentImage } from '@/app/admin/(protected)/images/actions';
import type { ProjectImage } from '@/lib/content/images/queries';
import type { ProjectFormData } from '@/lib/content/projects/mappers';
import { ContentImageCard, MissingImageCard } from './content-image-card';
import { ProjectCoverCard } from './project-cover-card';
import type { SlotUse } from './slot-use';

type ImagesStepProps = {
  project: ProjectFormData;
  images: ProjectImage[];
  // What the text uses right now, saved or not.
  slotUses: SlotUse[];
  onSaved: () => void;
};

// Step 4: the cover and the images of the text. Everything here saves on
// its own, apart from the rest of the form.
export function ImagesStep({
  project,
  images,
  slotUses,
  onSaved,
}: ImagesStepProps) {
  // The slot being uploaded: '' for an image the text doesn't use yet.
  const [slotToUpload, setSlotToUpload] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const findImage = (slot: string) =>
    images.find((image) => image.slot_key === slot);
  const isUsed = (image: ProjectImage) =>
    slotUses.some((use) => use.slot === image.slot_key);
  const missingCount = slotUses.filter((use) => !findImage(use.slot)).length;

  function openUpload(slot: string) {
    setSlotToUpload(slot);
    setIsUploading(true);
  }

  return (
    <div className="grid items-start gap-8 md:grid-cols-[17rem_minmax(0,1fr)]">
      <ProjectCoverCard
        projectId={project.id}
        cover={project.cover}
        series={project.series}
        onSaved={onSaved}
      />

      <section aria-label="Images of the text" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="font-semibold">Images of the text</h2>
          <p className="text-xs text-muted-foreground">
            {slotUses.length === 0
              ? 'The text uses no images'
              : missingCount === 0
                ? `${slotUses.length} used, all uploaded`
                : `${slotUses.length} used, ${missingCount} to upload`}
          </p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {/* In reading order: uploading one fills its own place. */}
          {slotUses.map(({ slot, languages }) => {
            const image = findImage(slot);
            return image ? (
              <ContentImageCard key={slot} image={image} />
            ) : (
              <MissingImageCard
                key={slot}
                slot={slot}
                languages={languages}
                onUpload={() => openUpload(slot)}
              />
            );
          })}
          {images
            .filter((image) => !isUsed(image))
            .map((image) => (
              <ContentImageCard key={image.slot_key} image={image} />
            ))}
          <li>
            <button
              type="button"
              onClick={() => openUpload('')}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-full sm:min-h-52 sm:flex-col"
            >
              <PlusIcon className="size-5" aria-hidden="true" />
              Add another image
            </button>
          </li>
        </ul>
      </section>

      <ImageDialog
        open={isUploading}
        onOpenChange={setIsUploading}
        title={slotToUpload ? `Upload ${slotToUpload}` : 'Add an image'}
        description={
          slotToUpload
            ? 'It appears in the text as soon as it is uploaded.'
            : 'The text shows it with <ProjectImage slot="..." />.'
        }
        kind="content"
        initialFields={{ slotKey: slotToUpload }}
        saveLabel="Upload image"
        onSave={(file, fields) =>
          uploadContentImage({ file, projectId: project.id, ...fields })
        }
        onSaved={onSaved}
      />
    </div>
  );
}
