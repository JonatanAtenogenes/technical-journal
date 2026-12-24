import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Link } from '@/i18n/navigation';
import CaseStudyHeader from '@/components/case-study/case-study-header';
import ProjectCard from '@/components/home/project-card';
import { getTagIndex, MIN_TAG_READINGS } from '@/lib/content/tags/queries';
import { localizedAlternates, localizedOpenGraph } from '@/lib/metadata';

type TagPageProps = {
  params: Promise<{ locale: Locale; tag: string }>;
};

// The tag's page data, or null when the tag doesn't exist or has too few
// readings for a page. Shared by the page, its metadata and its params.
async function findTagPage(locale: Locale, slug: string) {
  const page = (await getTagIndex(locale)).get(slug);
  return page && page.readingCount >= MIN_TAG_READINGS ? page : null;
}

// One static route per locale × tag with a page.
export async function generateStaticParams() {
  const perLocale = await Promise.all(
    routing.locales.map(async (locale) => {
      const index = await getTagIndex(locale);
      return [...index.values()]
        .filter((page) => page.readingCount >= MIN_TAG_READINGS)
        .map((page) => ({ locale, tag: page.slug }));
    }),
  );
  return perLocale.flat();
}

export async function generateMetadata({
  params,
}: TagPageProps): Promise<Metadata> {
  const { locale, tag } = await params;
  const page = await findTagPage(locale, tag);
  if (!page) return {};

  const t = await getTranslations({ locale, namespace: 'tagPage' });
  const description = t('description', { tag: page.name });

  return {
    title: page.name,
    description,
    alternates: localizedAlternates(`/tags/${page.slug}`, locale),
    openGraph: localizedOpenGraph(`/tags/${page.slug}`, locale, {
      title: page.name,
      description,
    }),
  };
}

export default async function TagPage({ params }: TagPageProps) {
  const { locale, tag } = await params;
  setRequestLocale(locale);

  const page = await findTagPage(locale, tag);
  if (!page) notFound();

  const t = await getTranslations('tagPage');
  const tSeries = await getTranslations('seriesDetail');

  return (
    <>
      <CaseStudyHeader />
      <main>
        <div className="border-b">
          <div className="container mx-auto px-4 py-16 md:py-20">
            <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              {t('eyebrow')}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
              {page.name}
            </h1>
            <p className="mt-4 text-muted-foreground">
              {t('readings', { count: page.readingCount })}
            </p>
          </div>
        </div>

        <div className="container mx-auto flex flex-col gap-16 px-4 py-16">
          {page.series.map((group) => (
            <section key={group.slug} className="flex flex-col gap-8">
              <h2 className="text-xl font-semibold tracking-tight">
                <Link
                  href={`/series/${group.slug}`}
                  className="hover:underline"
                >
                  {group.title}
                </Link>
              </h2>
              {group.parts.map(({ project, partNumber }) => (
                <div key={project.slug} className="flex flex-col gap-2">
                  {partNumber !== null && (
                    <span className="text-sm font-medium text-muted-foreground">
                      {tSeries('partLabel', { number: partNumber })}
                    </span>
                  )}
                  <ProjectCard project={project} />
                </div>
              ))}
            </section>
          ))}

          {page.standalone.length > 0 && (
            <section className="flex flex-col gap-8">
              <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                {t('projects')}
              </h2>
              {page.standalone.map((project) => (
                <ProjectCard key={project.slug} project={project} />
              ))}
            </section>
          )}
        </div>
      </main>
    </>
  );
}
