import {
  finishImport,
  importContentImage,
  importCover,
  importProject,
  importSeries,
} from '@/app/admin/(protected)/import/actions';
import type { Result } from '@/lib/content/result';
import { prepareImage } from '@/lib/images/to-webp';
import type { ImportRow } from './format';
import type { ReadFiles } from './read-files';
import type { ImportProject, ImportSeries } from './schema';

const MIME_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
};

export type EntryUpdate = {
  // partial: created, but some of its images didn't go up.
  outcome: 'importing' | 'done' | 'partial' | 'failed';
  note: string;
};

export const isCreated = (outcome: string) =>
  outcome === 'done' || outcome === 'partial';

const LOST_CONNECTION = 'The connection failed. Choose the file again to retry';

// Creates the entries one by one, in the order of the preview: a series
// before its parts. An entry that fails doesn't stop the next ones, and
// an image that fails doesn't undo its entry.
export async function runImport(
  { content, images }: ReadFiles,
  rows: ImportRow[],
  onUpdate: (row: ImportRow, update: EntryUpdate) => void,
): Promise<void> {
  let hasCreated = false;

  for (const row of rows) {
    onUpdate(row, { outcome: 'importing', note: 'Saving the texts…' });

    // The server validates it again. The type is only true because the
    // preview said this entry is fine.
    const entry = (row.kind === 'series' ? content.series : content.projects)[
      row.index
    ] as ImportSeries | ImportProject;

    const created = await (
      row.kind === 'series' ? importSeries(entry) : importProject(entry)
    ).catch(toFailure);
    if (!created.success) {
      onUpdate(row, { outcome: 'failed', note: created.error });
      continue;
    }

    const uploads = listUploads(row, entry, created.data.id, images);
    const errors: string[] = [];
    for (const [index, { name, upload }] of uploads.entries()) {
      onUpdate(row, {
        outcome: 'importing',
        note: `Uploading image ${index + 1} of ${uploads.length}…`,
      });
      const uploaded = await upload().catch(toFailure);
      if (!uploaded.success) errors.push(`${name}: ${uploaded.error}`);
    }

    onUpdate(
      row,
      errors.length > 0
        ? { outcome: 'partial', note: `Not uploaded: ${errors.join('; ')}` }
        : // What the preview said about its images is still true.
          { outcome: 'done', note: row.kind === 'series' ? '' : row.note },
    );
    hasCreated = true;
  }

  if (hasCreated) await finishImport();
}

function toFailure(error: unknown) {
  console.error(error);
  return { success: false as const, error: LOST_CONNECTION };
}

type Upload = { name: string; upload: () => Promise<Result<unknown>> };

// The images of the entry that came in the files.
function listUploads(
  { kind }: ImportRow,
  entry: ImportSeries | ImportProject,
  ownerId: string,
  images: ReadFiles['images'],
): Upload[] {
  const uploads: Upload[] = [];

  const { cover } = entry;
  const coverData = cover && images.get(cover.file);
  if (cover && coverData) {
    uploads.push({
      name: 'Cover',
      upload: () =>
        send(cover.file, coverData, (file) =>
          importCover({
            file,
            owner: kind,
            ownerId,
            altEn: cover.alt.en,
            altEs: cover.alt.es,
          }),
        ),
    });
  }

  for (const image of 'images' in entry ? (entry.images ?? []) : []) {
    const data = images.get(image.file);
    if (!data) continue;

    uploads.push({
      name: image.slot,
      upload: () =>
        send(image.file, data, (file) =>
          importContentImage({
            file,
            projectId: ownerId,
            slotKey: image.slot,
            altEn: image.alt.en,
            altEs: image.alt.es,
            captionEn: image.caption?.en,
            captionEs: image.caption?.es,
          }),
        ),
    });
  }

  return uploads;
}

// Through prepareImage, like any other upload: a PNG becomes a WebP and a
// file that isn't an image stops here.
async function send(
  path: string,
  data: Uint8Array<ArrayBuffer>,
  upload: (file: File) => Promise<Result<unknown>>,
): Promise<Result<unknown>> {
  const name = path.split('/').pop() ?? path;
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  const file = new File([data], name, { type: MIME_TYPES[extension] });

  const prepared = await prepareImage(file);
  return 'error' in prepared
    ? { success: false, error: prepared.error }
    : upload(prepared.file);
}
