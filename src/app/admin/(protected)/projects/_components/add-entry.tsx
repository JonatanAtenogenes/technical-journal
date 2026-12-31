import Link from 'next/link';
import { PlusIcon, UploadIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

type AddEntryProps = {
  shortcuts: { slug: string; title: string; nextPart: number }[];
};

// "New project" plus a shortcut to the next part of the latest series.
// On mobile the shortcuts are rows of a single card; from md up each one
// is its own card, next to "New project".
export function AddEntry({ shortcuts }: AddEntryProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Add an entry</h2>
        <ImportButton size="sm" className="hidden md:inline-flex" />
      </div>

      <div className="grid gap-2 md:grid-cols-4 md:gap-3">
        <Link
          href="/admin/projects/new"
          className="flex items-center gap-3 rounded-lg bg-primary p-3.5 text-primary-foreground transition-colors hover:bg-primary/80 md:flex-col md:items-start md:p-4"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15 md:size-8">
            <PlusIcon className="size-4.5" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-semibold">New project</span>
            <span className="block text-xs opacity-80">
              Standalone, or pick a series in the form
            </span>
          </span>
        </Link>

        {shortcuts.length > 0 && (
          // md:contents removes this box from the layout, so its links
          // become cells of the grid above.
          <div className="divide-y overflow-hidden rounded-lg border bg-card md:contents">
            {shortcuts.map((series) => (
              <Link
                key={series.slug}
                href={`/admin/projects/new?series=${series.slug}`}
                className="flex min-h-12 items-center gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-muted md:flex-col md:items-start md:rounded-lg md:border md:bg-card md:p-4 md:hover:bg-muted"
              >
                <span className="shrink-0 rounded-md bg-status-completed px-1.5 py-0.5 text-xs font-semibold text-status-completed-foreground">
                  Part {series.nextPart}
                </span>
                <span className="min-w-0 flex-1 md:w-full">
                  <span className="block truncate text-sm font-medium md:text-base md:font-semibold">
                    {series.title}
                  </span>
                  <span className="hidden text-xs text-muted-foreground md:block">
                    Next part
                  </span>
                </span>
                <PlusIcon
                  className="size-4 text-muted-foreground md:hidden"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        )}
      </div>

      <ImportButton size="lg" className="w-full md:hidden" />
    </section>
  );
}

// Shown twice: next to the heading on desktop, under the shortcuts on
// mobile.
function ImportButton({
  size,
  className,
}: {
  size: 'sm' | 'lg';
  className: string;
}) {
  return (
    <Button
      variant="outline"
      size={size}
      className={className}
      nativeButton={false}
      render={<Link href="/admin/import" />}
    >
      <UploadIcon data-icon="inline-start" />
      Import
    </Button>
  );
}
