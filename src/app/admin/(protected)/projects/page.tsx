import Link from 'next/link';
import { ChevronLeftIcon, PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getAdminListPage,
  getSeriesFilterOptions,
  parseAdminListParams,
} from '@/lib/content/projects/admin-list';
import { listProjectsForAdmin } from '@/lib/content/projects/queries';
import { createClient } from '@/lib/supabase/server';
import { ProjectFilters } from './_components/project-filters';
import { ProjectList } from './_components/project-list';
import { ProjectPagination } from './_components/project-pagination';
import { StatusChips } from './_components/status-chips';

export default async function AllEntriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseAdminListParams(await searchParams);
  const supabase = await createClient();
  const projects = await listProjectsForAdmin(supabase);
  const list = getAdminListPage(projects, params);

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
        <Button
          nativeButton={false}
          render={<Link href="/admin/projects/new" />}
        >
          <PlusIcon data-icon="inline-start" />
          New project
        </Button>
      </div>

      <ProjectFilters
        params={params}
        seriesOptions={getSeriesFilterOptions(projects)}
      />
      <StatusChips
        params={params}
        allCount={list.allCount}
        counts={list.counts}
      />

      {list.total === 0 ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-muted-foreground">
            No entries match these filters.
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
          <ProjectList projects={list.items} />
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
