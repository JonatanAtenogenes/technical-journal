import 'server-only';
import { serialize } from 'next-mdx-remote/serialize';
import remarkGfm from 'remark-gfm';
import { remarkAllowedTags } from './allowed-tags';

// Compiles a text as the site does and says what's wrong with it, or null.
// An unreadable text would break the page, and even the build.
export async function checkMdx(source: string): Promise<string | null> {
  const removedTags = new Set<string>();

  try {
    await serialize(source, {
      mdxOptions: {
        remarkPlugins: [
          remarkGfm,
          [
            remarkAllowedTags,
            { onRemove: (tag: string) => removedTags.add(tag) },
          ],
        ],
      },
    });
  } catch (error) {
    // The first line only names the library, and an excerpt of the text
    // follows the message.
    const lines = error instanceof Error ? error.message.split('\n') : [];
    return `can't be read: ${lines[1] ?? 'unknown error'}`;
  }

  return removedTags.size > 0
    ? `has tags the site doesn't show: ${[...removedTags].map((tag) => `<${tag}>`).join(', ')}`
    : null;
}
