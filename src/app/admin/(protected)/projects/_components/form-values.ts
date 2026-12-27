import type { LinkIcon } from '@/lib/content/projects/constants';
import type { CreateProjectInput } from '@/lib/content/projects/schema';

// Shapes and helpers shared by the steps of the project form.

export type LocaleContent = CreateProjectInput['en'];

export type LinkEntry = { url: string; icon: LinkIcon };

// Splits a comma-separated input into trimmed, non-empty tags.
export function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}
