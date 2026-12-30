'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';

type FilterChipProps = {
  href: string;
  active: boolean;
  count: number;
  // Takes the place of the navigation on a normal click.
  onSelect?: () => void;
  className?: string;
  children: React.ReactNode;
};

// One filter of a list, with how many items it has. Always a link, so it
// can be opened in a new tab. A list with search text that isn't in the
// URL yet handles the normal click itself, through onSelect.
export function FilterChip({
  href,
  active,
  count,
  onSelect,
  className,
  children,
}: FilterChipProps) {
  return (
    <Link
      href={href}
      onNavigate={(event) => {
        if (!onSelect) return;
        event.preventDefault();
        onSelect();
      }}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium transition-colors hover:bg-muted',
        className,
        active &&
          'border-foreground bg-foreground text-background hover:bg-foreground',
      )}
    >
      {children}
      <span className={active ? 'opacity-70' : 'text-muted-foreground'}>
        {count}
      </span>
    </Link>
  );
}
