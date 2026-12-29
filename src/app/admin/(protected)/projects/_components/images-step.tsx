'use client';

import { useState, type ComponentProps } from 'react';
import { PlusIcon } from 'lucide-react';
import { ImageDialog } from '@/app/admin/(protected)/_components/image-dialog';
import {
  updateImage,
  uploadContentImage,
} from '@/app/admin/(protected)/_actions/images';
import type { ProjectImage } from '@/lib/content/images/queries';
import type { ProjectFormData } from '@/lib/content/projects/mappers';
import { getImagePublicUrl } from '@/lib/supabase/storage';
import { ContentImageCard, MissingImageCard } from './content-image-card';
import { DeleteImageDialog } from './delete-image-dialog';
import { ProjectCoverCard } from './project-cover-card';
import { getSlotUses, type SlotUse } from './slot-use';

type ImagesStepProps = {
  project: ProjectFormData;
  images: ProjectImage[];
  // What the text uses right now, saved or not.
  slotUses: SlotUse[];
  onSaved: () => void;
};

// What the dialog is open for.
type DialogTarget =
  // slot: '' for an image the text doesn't use yet.
  | { mode: 'upload'; slot: string }
  | { mode: 'edit' | 'replace'; image: ProjectImage };

function getLanguages(uses: SlotUse[], slot: string): string[] {
  return uses.find((use) => use.slot === slot)?.languages ?? [];
}

// Step 4: the cover and the images of the text. Everything here saves on
// its own, apart from the rest of the form.
export function ImagesStep({
  project,
  images,
  slotUses,
  onSaved,
}: ImagesStepProps) {
  // Open or not goes apart from the target, which has to stay while the
  // dialog closes.
  const [target, setTarget] = useState<DialogTarget>({
    mode: 'upload',
    slot: '',
  });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<ProjectImage | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const findImage = (slot: string) =>
    images.find((image) => image.slot_key === slot);
  const missingCount = slotUses.filter((use) => !findImage(use.slot)).length;
  const unusedImages = images.filter(
    (image) => getLanguages(slotUses, image.slot_key).length === 0,
  );

  function openDialog(next: DialogTarget) {
    setTarget(next);
    setIsDialogOpen(true);
  }

  function renderCard(image: ProjectImage) {
    return (
      <ContentImageCard
        key={image.slot_key}
        image={image}
        languages={getLanguages(slotUses, image.slot_key)}
        onEdit={() => openDialog({ mode: 'edit', image })}
        onReplace={() => openDialog({ mode: 'replace', image })}
        onDelete={() => {
          setToDelete(image);
          setIsDeleteOpen(true);
        }}
      />
    );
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
              renderCard(image)
            ) : (
              <MissingImageCard
                key={slot}
                slot={slot}
                languages={languages}
                onUpload={() => openDialog({ mode: 'upload', slot })}
              />
            );
          })}
          {unusedImages.map(renderCard)}
          <li>
            <button
              type="button"
              onClick={() => openDialog({ mode: 'upload', slot: '' })}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-full sm:min-h-52 sm:flex-col"
            >
              <PlusIcon className="size-5" aria-hidden="true" />
              Add another image
            </button>
          </li>
        </ul>
      </section>

      <ImageDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        kind="content"
        onSaved={onSaved}
        {...getDialogProps(target, project.id)}
      />

      {toDelete && (
        <DeleteImageDialog
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
          image={{ id: toDelete.id, slot: toDelete.slot_key }}
          usedIn={getLanguages(slotUses, toDelete.slot_key)}
          savedIn={getLanguages(
            getSlotUses(project.en.mdx_content, project.es.mdx_content),
            toDelete.slot_key,
          )}
          onDeleted={onSaved}
        />
      )}
    </div>
  );
}

// The same dialog uploads, edits and replaces: only the words, the values
// it starts with and the action change.
function getDialogProps(
  target: DialogTarget,
  projectId: string,
): Pick<
  ComponentProps<typeof ImageDialog>,
  | 'title'
  | 'description'
  | 'initialFields'
  | 'currentUrl'
  | 'requiresNewFile'
  | 'saveLabel'
  | 'onSave'
> {
  if (target.mode === 'upload') {
    return {
      title: target.slot ? `Upload ${target.slot}` : 'Add an image',
      description: target.slot
        ? 'It appears in the text as soon as it is uploaded.'
        : 'The text shows it with <ProjectImage slot="..." />.',
      initialFields: { slotKey: target.slot },
      saveLabel: 'Upload image',
      onSave: (file, fields) =>
        uploadContentImage({ file, projectId, ...fields }),
    };
  }

  const { image, mode } = target;
  const isReplacing = mode === 'replace';

  return {
    title: `${isReplacing ? 'Replace' : 'Edit'} ${image.slot_key}`,
    description: isReplacing
      ? 'The text keeps the same slot. The current file is deleted.'
      : 'The alt text describes the image; the caption shows below it.',
    initialFields: {
      slotKey: image.slot_key,
      altEn: image.alt.en ?? '',
      altEs: image.alt.es ?? '',
      captionEn: image.caption?.en ?? '',
      captionEs: image.caption?.es ?? '',
    },
    currentUrl: getImagePublicUrl(image.storage_path),
    requiresNewFile: isReplacing,
    saveLabel: isReplacing ? 'Replace image' : 'Save',
    onSave: (file, fields) =>
      updateImage({ imageId: image.id, file: file ?? undefined, ...fields }),
  };
}
