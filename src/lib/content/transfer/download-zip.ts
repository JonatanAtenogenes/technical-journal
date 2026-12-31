import type { Zippable } from 'fflate';
import { TRANSFER_JSON, type ExportBundle } from './format';

// At the same time. More would only make them wait for each other.
const PARALLEL_DOWNLOADS = 6;

// Builds the .zip in the browser, so the images go straight from Storage
// to the computer without passing through the server, and saves it.
// Returns the images that Storage no longer has. A lost connection throws
// instead: a backup with half of its images isn't one.
export async function downloadZip(
  bundle: ExportBundle,
  fileName: string,
  onProgress: (done: number, total: number) => void,
): Promise<string[]> {
  // Loaded on the first export, not with every page of the admin.
  const { strToU8, zipSync } = await import('fflate');

  const entries: Zippable = {
    [TRANSFER_JSON]: strToU8(JSON.stringify(bundle.content, null, 2)),
  };
  const missing: string[] = [];
  const pending = [...bundle.images];
  const total = pending.length;
  let done = 0;
  onProgress(done, total);

  async function downloadPending() {
    for (let image = pending.shift(); image; image = pending.shift()) {
      const response = await fetch(image.url, { cache: 'no-store' });
      if (response.ok) {
        const data = new Uint8Array(await response.arrayBuffer());
        // Level 0: images are already compressed.
        entries[image.file] = [data, { level: 0 }];
      } else if (response.status >= 500) {
        throw new Error(`Storage answered ${response.status}: ${image.url}`);
      } else {
        missing.push(image.file);
      }
      done += 1;
      onProgress(done, total);
    }
  }

  // Waits for all of them even if one fails: otherwise the rest would go on
  // reporting progress over the error message.
  const results = await Promise.allSettled(
    Array.from({ length: PARALLEL_DOWNLOADS }, () =>
      downloadPending().catch((error) => {
        // Nothing else to download: there won't be a file.
        pending.length = 0;
        throw error;
      }),
    ),
  );
  const failed = results.find((result) => result.status === 'rejected');
  if (failed) throw failed.reason;

  const zip = new Blob([zipSync(entries)], { type: 'application/zip' });
  const url = URL.createObjectURL(zip);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Not right away: some browsers read the file after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);

  return missing;
}
