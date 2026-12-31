import { MAX_IMAGE_BYTES } from '@/lib/content/images/constants';
import {
  TRANSFER_FORMAT,
  TRANSFER_JSON,
  TRANSFER_VERSION,
  type ImportContent,
} from './format';

const MB = 1024 * 1024;
// The texts go to the server in one request, which allows 5 MB.
const MAX_TEXT_BYTES = 4 * MB;
// What a .zip may take once open. A tiny one can hide gigabytes.
const MAX_OPEN_BYTES = 300 * MB;
const IMAGE_FILE = /^images\/.+\.(png|jpe?g|webp|gif|avif)$/i;

export type ReadFiles = {
  content: ImportContent;
  // They stay in the browser until their entry exists.
  images: Map<string, Uint8Array<ArrayBuffer>>;
  // Files that couldn't be used, with the reason.
  problems: { name: string; reason: string }[];
};

// Opens the chosen .zip and .json files and joins what they have. A file
// that can't be read doesn't stop the rest.
export async function readImportFiles(chosen: File[]): Promise<ReadFiles> {
  const series: unknown[] = [];
  const projects: unknown[] = [];
  const images: ReadFiles['images'] = new Map();
  const problems: ReadFiles['problems'] = [];

  let textBytes = 0;

  for (const file of chosen) {
    try {
      const { json, images: found } = file.name.toLowerCase().endsWith('.zip')
        ? await openZip(file)
        : { json: await file.text(), images: [] };

      const size = new Blob([json]).size;
      if (textBytes + size > MAX_TEXT_BYTES) {
        throw new Problem('It has too much text: one import takes up to 4 MB');
      }

      const entries = parseEntries(json);
      textBytes += size;
      series.push(...entries.series);
      projects.push(...entries.projects);
      // The first one stays, like the entry it belongs to.
      for (const [path, data] of found) {
        if (!images.has(path)) images.set(path, data);
      }
    } catch (error) {
      if (!(error instanceof Problem)) console.error(error);
      problems.push({
        name: file.name,
        reason:
          error instanceof Problem ? error.message : "It couldn't be opened",
      });
    }
  }

  return {
    content: { series, projects, files: [...images.keys()] },
    images,
    problems,
  };
}

// A reason written for the author. Any other error is a bug or a broken
// file, and only its generic message is shown.
class Problem extends Error {}

async function openZip(file: File) {
  const { strFromU8, unzipSync } = await import('fflate');

  let openBytes = 0;
  const found = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    // Runs before opening each file: only what an export has gets in.
    filter: ({ name, originalSize }) => {
      const isWanted =
        name === TRANSFER_JSON ||
        // A bigger image couldn't be uploaded anyway.
        (IMAGE_FILE.test(name) && originalSize <= MAX_IMAGE_BYTES);
      if (!isWanted) return false;

      openBytes += originalSize;
      if (openBytes > MAX_OPEN_BYTES) throw new Problem('It is too big');
      return true;
    },
  });

  const { [TRANSFER_JSON]: json, ...images } = found;
  if (!json) throw new Problem(`It doesn't have ${TRANSFER_JSON}`);

  return { json: strFromU8(json), images: Object.entries(images) };
}

// Only what the file says about itself. The entries are checked one by
// one in the server.
function parseEntries(json: string) {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Problem("It isn't valid JSON");
  }

  const file = (data ?? {}) as Record<string, unknown>;
  if (file.format !== TRANSFER_FORMAT) {
    throw new Problem("It isn't an export of this journal");
  }
  if (file.version !== TRANSFER_VERSION) {
    throw new Problem(`Its version isn't supported: ${String(file.version)}`);
  }

  // One of them can be left out in a file written by hand.
  const { series = [], projects = [] } = file;
  if (!Array.isArray(series) || !Array.isArray(projects)) {
    throw new Problem('"series" and "projects" have to be lists');
  }
  if (series.length + projects.length === 0) {
    throw new Problem('It has no entries');
  }
  return { series, projects } as { series: unknown[]; projects: unknown[] };
}
