import remarkParse from 'remark-parse';
import { unified } from 'unified';

type MarkdownNode = { type: string; value?: string; children?: MarkdownNode[] };

// <ProjectImage slot="name" />, with double or single quotes.
const IMAGE_TAG = /<ProjectImage\b[^>]*?\bslot\s*=\s*["']([^"']+)["']/g;

// Slots used by an MDX body, in order and without repeats. It reads the
// parsed document instead of searching the text: an entry that explains
// <ProjectImage /> inside a code block isn't using that image.
export function getImageSlots(source: string): string[] {
  // MDX comments aren't Markdown, so the parser would read a tag inside
  // one as a real tag.
  const withoutComments = source.replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const slots = new Set<string>();

  function visit(node: MarkdownNode) {
    // The Markdown parser sees a JSX tag as HTML. Code has its own types.
    if (node.type === 'html' && node.value) {
      for (const match of node.value.matchAll(IMAGE_TAG)) slots.add(match[1]);
    }
    node.children?.forEach(visit);
  }

  visit(unified().use(remarkParse).parse(withoutComments) as MarkdownNode);
  return [...slots];
}
