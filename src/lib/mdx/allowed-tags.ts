// Our own components. A new one in createMdxComponents goes here too.
const COMPONENTS = ['ProjectImage'];

// Tags that only give shape to a text. Anything else is left out, so a
// text can't run code (script), load another site (iframe) or ask the
// reader for data (form, input).
const HTML_TAGS =
  'a abbr b blockquote br code del details div dd dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i ins kbd li mark ol p pre q s small span strong sub summary sup table tbody td tfoot th thead tr u ul'.split(
    ' ',
  );

// Without style or className: they could cover the whole page.
const HTML_ATTRIBUTES = ['href', 'title', 'id', 'open', 'colSpan', 'rowSpan'];

type MdxNode = {
  type: string;
  // null in a fragment: <>text</>
  name?: string | null;
  attributes?: { type: string; name?: string }[];
  children?: MdxNode[];
};

const isTag = (node: MdxNode) =>
  node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement';

type AllowedTagsOptions = {
  // Called once per removed tag, to tell the author about it.
  onRemove?: (tag: string) => void;
};

// Remark plugin: removes every tag that isn't in the lists above, with
// what it has inside. It works on the parsed text, so an example of a
// <script> in a code block stays.
//
// JavaScript ({...}, import, export) isn't handled here: next-mdx-remote
// already removes it.
export function remarkAllowedTags({ onRemove }: AllowedTagsOptions = {}) {
  function clean(node: MdxNode) {
    node.children = node.children?.filter((child) => {
      if (!isTag(child) || !child.name) return true;
      if (COMPONENTS.includes(child.name)) return true;

      if (!HTML_TAGS.includes(child.name)) {
        onRemove?.(child.name);
        return false;
      }

      child.attributes = child.attributes?.filter(
        ({ name }) => name !== undefined && HTML_ATTRIBUTES.includes(name),
      );
      return true;
    });

    node.children?.forEach(clean);
  }

  return clean;
}
