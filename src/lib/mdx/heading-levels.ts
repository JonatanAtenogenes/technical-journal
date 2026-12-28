import remarkParse from 'remark-parse';
import { unified } from 'unified';

// Level of every heading of an MDX body, in order: [1, 2, 2, 1]. Read from
// the parsed document, so a "# comment" in a code block doesn't count.
export function getHeadingLevels(source: string): number[] {
  return unified()
    .use(remarkParse)
    .parse(source)
    .children.flatMap((node) => (node.type === 'heading' ? [node.depth] : []));
}
