import { notFound } from 'next/navigation';
import { ExternalLinkIcon } from 'lucide-react';
import { ExportButton } from '@/app/admin/(protected)/_components/export-button';
import { Button } from '@/components/ui/button';
import { getProjectForEdit } from '@/lib/content/projects/queries';
import { listSeriesOptions } from '@/lib/content/series/queries';
import { listKnownTags } from '@/lib/content/tags/queries';
import { getCurrentYear } from '@/lib/format-admin-date';
import { createClient } from '@/lib/supabase/server';
import { getBackLink } from '../_components/form-page-header';
import { HideProjectButton } from '../_components/hide-project-button';
import { ProjectForm } from '../_components/project-form';
import { getContentImages } from '@/lib/content/images/queries';

// Creating a project lands here with ?created, to go on with its images.
export default async function EditProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string | string[] }>;
}) {
  const [{ slug }, { created }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();

  const [project, seriesOptions, knownTags] = await Promise.all([
    getProjectForEdit(supabase, slug),
    listSeriesOptions(supabase),
    listKnownTags(supabase),
  ]);

  if (!project) notFound();

  const images = await getContentImages(supabase, project.id);
  const title = project.en.title || project.meta.slug;
  const series = seriesOptions.find(
    (option) => option.id === project.meta.series_id,
  );

  return (
    <div className="mx-auto max-w-6xl">
      <ProjectForm
        title={title}
        back={getBackLink(series)}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={
                <a
                  href={`/en/projects/${project.meta.slug}`}
                  target="_blank"
                  rel="noreferrer"
                />
              }
            >
              <ExternalLinkIcon data-icon="inline-start" />
              Open on the site
            </Button>
            <ExportButton
              scope={{ kind: 'project', slug: project.meta.slug }}
              label="Export"
              size="sm"
            />
            <HideProjectButton projectId={project.id} projectTitle={title} />
          </>
        }
        seriesOptions={seriesOptions}
        knownTags={knownTags}
        currentYear={getCurrentYear()}
        initialData={project}
        images={images}
        justCreated={created !== undefined}
      />
    </div>
  );
}
