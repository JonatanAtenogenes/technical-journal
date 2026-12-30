'use server';

import { compileMDX } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import type { ReactNode } from 'react';
import {
  ContentImage,
  createMdxComponents,
} from '@/components/mdx/project-image';
import { remarkAllowedTags } from '@/lib/mdx/allowed-tags';
import { requireAdmin } from '@/lib/supabase/require-admin';
import { getContentImages } from '@/lib/content/images/queries';

type PreviewResult =
  // removedTags: tags of the text that the site doesn't show.
  | { content: ReactNode; removedTags: string[]; error?: undefined }
  | { content?: undefined; removedTags?: undefined; error: string };

// Reuses the same remark/rehype pipeline as the public site's MDX
// rendering (see Database Schema doc: next-mdx-remote/rsc, remark-gfm,
// rehype-slug). rehype-expressive-code is intentionally left out here —
// it needs its theme CSS loaded on the page to render correctly, which
// the admin panel doesn't load. Code blocks preview as plain <pre><code>
// instead of the site's syntax-highlighted version. Everything else
// (headings, lists, tables, links, blockquotes) renders exactly as it
// will on the public site.
//
// Returns the compiled JSX directly instead of a rendered HTML string:
// Next.js doesn't allow react-dom/server in a module reachable from a
// Client Component (see the "importing a component that imports
// react-dom/server" build error), and Server Actions can return React
// elements natively over the RSC protocol, so there's no need for it.
export async function renderMdxPreview(
  mdxContent: string,
  // Undefined while creating a new project (no id yet, no images can
  // exist). Any <ProjectImage> tags render as "missing" placeholders
  // in that case, rather than the preview failing outright.
  projectId?: string,
  locale: 'en' | 'es' = 'en',
): Promise<PreviewResult> {
  // Compiling MDX can execute code on the server, so verify the caller
  // before doing any work
  const auth = await requireAdmin();
  if (!auth) {
    return { error: 'Not authorized.' };
  }
  const { supabase } = auth;

  if (!mdxContent.trim()) {
    return { content: null, removedTags: [] };
  }

  try {
    const images: ContentImage[] = projectId
      ? await getContentImages(supabase, projectId)
      : [];

    const removedTags = new Set<string>();
    const { content } = await compileMDX({
      source: mdxContent,
      options: {
        mdxOptions: {
          remarkPlugins: [
            remarkGfm,
            [
              remarkAllowedTags,
              { onRemove: (tag: string) => removedTags.add(tag) },
            ],
          ],
          rehypePlugins: [rehypeSlug],
        },
      },
      components: createMdxComponents(images, locale),
    });

    return { content, removedTags: [...removedTags] };
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : 'Failed to render MDX preview.',
    };
  }
}
