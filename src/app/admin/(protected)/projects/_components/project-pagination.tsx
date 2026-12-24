import Link from 'next/link';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  adminListHref,
  type AdminListParams,
} from '@/lib/content/projects/admin-list';
import { cn } from '@/lib/utils';

type ProjectPaginationProps = {
  params: AdminListParams;
  // The page really shown, which can be lower than the one in the URL.
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
};

export function ProjectPagination({
  params,
  page,
  pageCount,
  from,
  to,
  total,
}: ProjectPaginationProps) {
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <p className="text-muted-foreground">
        {from}–{to} of {total}
      </p>

      {pageCount > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-1">
          <StepButton
            label="Previous page"
            href={page > 1 ? adminListHref(params, { page: page - 1 }) : null}
          >
            <ChevronLeftIcon />
          </StepButton>

          {/* Mobile: only the position. Numbers would be too small to tap. */}
          <span className="px-2 md:hidden">
            {page} / {pageCount}
          </span>

          {pages.map((number) => (
            <Button
              key={number}
              variant="ghost"
              size="icon-sm"
              nativeButton={false}
              render={<Link href={adminListHref(params, { page: number })} />}
              aria-label={`Page ${number}`}
              aria-current={number === page ? 'page' : undefined}
              className={cn(
                'hidden md:inline-flex',
                number === page &&
                  'bg-foreground text-background hover:bg-foreground hover:text-background dark:hover:bg-foreground',
              )}
            >
              {number}
            </Button>
          ))}

          <StepButton
            label="Next page"
            href={
              page < pageCount
                ? adminListHref(params, { page: page + 1 })
                : null
            }
          >
            <ChevronRightIcon />
          </StepButton>
        </nav>
      )}
    </div>
  );
}

// A link can't be disabled, so at either end it's a real disabled button.
function StepButton({
  label,
  href,
  children,
}: {
  label: string;
  href: string | null;
  children: React.ReactNode;
}) {
  if (!href) {
    return (
      <Button variant="ghost" size="icon" disabled aria-label={label}>
        {children}
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      nativeButton={false}
      render={<Link href={href} />}
      aria-label={label}
    >
      {children}
    </Button>
  );
}
