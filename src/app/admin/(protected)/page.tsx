import Link from 'next/link';
import { ArrowRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getNextPartShortcuts,
  needsAttention,
} from '@/lib/content/projects/admin-list';
import { listProjectsForAdmin } from '@/lib/content/projects/queries';
import { createClient } from '@/lib/supabase/server';
import { AddEntry } from './projects/_components/add-entry';
import { ProjectList } from './projects/_components/project-list';
import { AttentionNotice } from '@/app/admin/(protected)/projects/_components/attention-notice';

const RECENT_COUNT = 5;

// Start page of the admin, made for adding more than for editing. The
// full list, with search and filters, lives in /admin/projects.
export default async function AdminHomePage() {
  const supabase = await createClient();
  const projects = await listProjectsForAdmin(supabase);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-baseline gap-2.5">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <span className="text-sm text-muted-foreground">
          {projects.length} entries
        </span>
      </div>

      <AddEntry shortcuts={getNextPartShortcuts(projects)} />
      <AttentionNotice count={projects.filter(needsAttention).length} />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Recently updated</h2>
          {projects.length > 0 && (
            <SeeAllButton
              count={projects.length}
              variant="ghost"
              className="hidden text-status-completed-foreground md:inline-flex"
            />
          )}
        </div>

        {projects.length === 0 ? (
          <p className="text-muted-foreground">No entries yet.</p>
        ) : (
          <>
            {/* The query returns them last updated first. */}
            <ProjectList
              projects={projects.slice(0, RECENT_COUNT)}
              hideHeader
            />
            <SeeAllButton
              count={projects.length}
              variant="outline"
              className="h-11 w-full md:hidden"
            />
          </>
        )}
      </section>
    </div>
  );
}

// Shown twice: next to the heading on desktop, under the list on mobile,
// where it's closer to the thumb.
function SeeAllButton({
  count,
  variant,
  className,
}: {
  count: number;
  variant: 'ghost' | 'outline';
  className: string;
}) {
  return (
    <Button
      variant={variant}
      className={className}
      nativeButton={false}
      render={<Link href="/admin/projects" />}
    >
      See all {count} entries
      <ArrowRightIcon data-icon="inline-end" />
    </Button>
  );
}
