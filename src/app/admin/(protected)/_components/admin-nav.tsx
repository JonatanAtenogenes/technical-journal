'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ImageIcon, LayersIcon, LayoutGridIcon } from 'lucide-react';
import type { AdminCounts } from '@/lib/content/admin-counts';
import { cn } from '@/lib/utils';

const LINKS = [
  {
    href: '/admin',
    label: 'Projects',
    icon: LayoutGridIcon,
    count: 'projects',
  },
  { href: '/admin/series', label: 'Series', icon: LayersIcon, count: 'series' },
  // Temporary: goes away when images move into the project form (6.E).
  { href: '/admin/images', label: 'Images', icon: ImageIcon, count: null },
] as const;

// Projects lives at /admin but its other pages hang from /admin/projects,
// so it can't use the same prefix check as the rest: every admin route
// starts with /admin.
function isActive(pathname: string, href: string): boolean {
  if (href === '/admin') {
    return pathname === '/admin' || pathname.startsWith('/admin/projects');
  }
  return pathname.startsWith(href);
}

// Tabs inside the top bar. Hidden below md, where AdminBottomNav is used.
export function AdminTopNav({ counts }: { counts: AdminCounts }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin sections" className="hidden h-full gap-1 md:flex">
      {LINKS.map((link) => {
        const active = isActive(pathname, link.href);
        const count = link.count ? counts[link.count] : null;

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-1.5 border-b-2 px-2.5 text-sm font-medium transition-colors',
              active
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {link.label}
            {count !== null && (
              <span className="text-xs text-muted-foreground">{count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

// The create and edit pages, whose footer takes the place of the bottom
// bar on mobile.
function isForm(pathname: string): boolean {
  return (
    pathname.startsWith('/admin/projects/') ||
    pathname === '/admin/series/new' ||
    /^\/admin\/series\/[^/]+\/edit$/.test(pathname)
  );
}

// Fixed bar at the bottom of the screen, within thumb reach. Hidden from
// md up.
export function AdminBottomNav() {
  const pathname = usePathname();

  if (isForm(pathname)) return null;

  return (
    <nav
      aria-label="Admin sections"
      className="fixed inset-x-0 bottom-0 z-40 flex h-16 border-t bg-background md:hidden"
    >
      {LINKS.map((link) => {
        const active = isActive(pathname, link.href);
        const Icon = link.icon;

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors',
              // Not text-primary: on the dark theme it's too dim for text.
              active
                ? 'text-status-completed-foreground'
                : 'text-muted-foreground',
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
