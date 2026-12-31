import Link from 'next/link';
import { ChevronLeftIcon, PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getAdminListPage,
  getSeriesFilterOptions,
  parseAdminListParams,
} from '@/lib/content/projects/admin-list';
import {
  listHiddenProjects,
  listProjectsForAdmin,
} from '@/lib/content/projects/queries';
import { createClient } from '@/lib/supabase/server';
import { HiddenProjectList } from './_components/hidden-project-list';
import { ProjectFilters } from './_components/project-filters';
import { ProjectList } from './_components/project-list';
import { ProjectPagination } from './_components/project-pagination';
import { ExportButton } from '@/app/admin/(protected)/_components/export-button';

export default async function AllEntriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseAdminListParams(await searchParams);
  const supabase = await createClient();
  const [visible, hidden] = await Promise.all([
    listProjectsForAdmin(supabase),
    listHiddenProjects(supabase),
  ]);
  const projects = [...visible, ...hidden];
  const list = getAdminListPage(projects, params);
  const showsHidden = params.status === 'hidden';

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeftIcon className="size-4" />
            Projects
          </Link>
          <h1 className="text-2xl font-semibold">All entries</h1>
        </div>
        <div className="flex shrink-0 gap-2">
          <ExportButton scope={{ kind: 'all' }} label="Export all" compact />
          <Button
            nativeButton={false}
            render={<Link href="/admin/projects/new" />}
          >
            <PlusIcon data-icon="inline-start" />
            New project
          </Button>
        </div>
      </div>

      <ProjectFilters
        params={params}
        seriesOptions={getSeriesFilterOptions(projects)}
        allCount={list.allCount}
        counts={list.counts}
      />

      {list.total === 0 ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-muted-foreground">
            {showsHidden && hidden.length === 0
              ? 'Nothing is hidden.'
              : 'No entries match these filters.'}
          </p>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin/projects" />}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          {showsHidden ? (
            <HiddenProjectList projects={list.items} />
          ) : (
            <ProjectList projects={list.items} />
          )}
          <ProjectPagination
            params={params}
            page={list.page}
            pageCount={list.pageCount}
            from={list.from}
            to={list.to}
            total={list.total}
          />
        </>
      )}
    </div>
  );
}
