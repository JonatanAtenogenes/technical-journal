import CaseStudyHeader from '@/components/case-study/case-study-header';
import CaseStudyHero from '@/components/case-study/case-study-hero';
import TableOfContents from '@/components/case-study/table-of-contents';
import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeExpressiveCode from 'rehype-expressive-code';
import { expressiveCodeOptions } from '@/lib/mdx/expressive-code-config';
import { remarkAllowedTags } from '@/lib/mdx/allowed-tags';
import { getTableOfContents } from '@/lib/get-table-of-contents';
import ReadingProgress from '@/components/case-study/reading-progress';
import type { Locale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { getProject, getProjectSlugs } from '@/lib/content/projects/queries';
import { createStaticClient } from '@/lib/supabase/static';
import { createMdxComponents } from '@/components/mdx/project-image';
import { getContentImages } from '@/lib/content/images/queries';
import { setRequestLocale } from 'next-intl/server';
import PartNavigation from '@/components/case-study/part-navigation';
import { getPartNavigation } from '@/lib/content/series/queries';
import type { Metadata } from 'next';
import { localizedAlternates, localizedOpenGraph } from '@/lib/metadata';

type ProjectPageProps = {
  params: Promise<{ locale: Locale; slug: string }>;
};

// Pre-renders one static route per locale × project that actually exists
// in the database (and isn't hidden) — replaces the old hardcoded
// 5-project list from lib/projects.ts now that content lives in Supabase.
// dynamicParams stays at its default (true), so a project created after
// the last build still renders on first visit instead of 404ing.
//
// Uses the static (cookie-free) client — generateStaticParams runs at
// build time, with no HTTP request to read a session from.
export async function generateStaticParams() {
  const supabase = createStaticClient();
  const slugs = await getProjectSlugs(supabase);
  return routing.locales.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const result = await getProject(createStaticClient(), locale, slug);

  // The page turns a missing project into a 404; nothing to describe.
  if (!result) return {};

  return {
    title: result.project.title,
    description: result.project.description,
    alternates: localizedAlternates(`/projects/${slug}`, locale),
    openGraph: localizedOpenGraph(`/projects/${slug}`, locale, {
      title: result.project.title,
      description: result.project.description,
    }),
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  // Public page, no session needed — the static client here (not
  // server.ts's cookie-aware client) is what keeps this route statically
  // generated instead of Next.js silently opting it into dynamic rendering.
  const supabase = createStaticClient();
  const result = await getProject(supabase, locale, slug);

  if (!result) {
    notFound();
  }

  const { project, mdxContent, projectId, seriesId } = result;

  // Content images referenced inside this project's MDX via
  // <ProjectImage slot="..." /> — fetched once, resolved in-memory by
  // the components factory (see components/mdx/project-image.tsx).
  const contentImages = await getContentImages(supabase, projectId);

  // Only parts of a series get a way back to it and their neighbours.
  const partNavigation = seriesId
    ? await getPartNavigation(supabase, locale, seriesId, slug)
    : null;

  const tableOfContents = getTableOfContents(mdxContent);

  return (
    <>
      <CaseStudyHeader
        back={
          partNavigation
            ? {
                href: `/series/${partNavigation.seriesSlug}`,
                label: partNavigation.seriesTitle,
              }
            : undefined
        }
      />
      <main>
        <div className="border-b">
          <div className="container mx-auto px-4 py-16 md:py-20">
            <CaseStudyHero project={project} />
          </div>
        </div>

        <div className="container mx-auto grid grid-cols-1 gap-12 px-4 py-16 lg:grid-cols-[1fr_240px]">
          <aside className="lg:order-last">
            <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden">
              <TableOfContents items={tableOfContents} />
            </div>
          </aside>

          <article className="prose dark:prose-invert max-w-3xl">
            <MDXRemote
              source={mdxContent}
              components={createMdxComponents(contentImages, locale)}
              options={{
                mdxOptions: {
                  remarkPlugins: [remarkGfm, remarkAllowedTags],
                  rehypePlugins: [
                    [rehypeExpressiveCode, expressiveCodeOptions],
                    rehypeSlug,
                  ],
                },
              }}
            />
          </article>
        </div>

        {partNavigation && (
          <div className="container mx-auto px-4 pb-16">
            {/* Same width as the article column, aligned under it. */}
            <div className="max-w-3xl">
              <PartNavigation navigation={partNavigation} />
            </div>
          </div>
        )}

        <ReadingProgress items={tableOfContents} />
      </main>
    </>
  );
}
