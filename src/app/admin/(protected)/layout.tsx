import type { ReactNode } from 'react';
import Link from 'next/link';
import { LogOutIcon } from 'lucide-react';
import { signOut } from '@/app/admin/actions';
import {
  AdminBottomNav,
  AdminTopNav,
} from '@/app/admin/(protected)/_components/admin-nav';
import ThemeToggle from '@/components/shared/theme-toggle';
import { Button } from '@/components/ui/button';
import { getAdminCounts } from '@/lib/content/admin-counts';
import { createClient } from '@/lib/supabase/server';

// Wraps every /admin route except /admin/login, which has no navigation.
// A server component: only the nav needs the browser (usePathname).
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();
  const counts = await getAdminCounts(supabase);

  return (
    // scrollbar-color is inherited, so every scrolling area inside the
    // admin (status chips, wide tables) gets the app's color from here.
    <div className="flex min-h-screen flex-col [scrollbar-color:var(--primary)_transparent]">
      <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-5 border-b bg-background px-4 md:px-6">
        <Link
          href="/admin"
          className="flex items-center gap-2 text-sm font-semibold"
        >
          <span
            aria-hidden="true"
            className="flex size-6 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground"
          >
            TJ
          </span>
          Technical Journal
          <span className="hidden font-normal text-muted-foreground md:inline">
            Admin
          </span>
        </Link>

        <AdminTopNav counts={counts} />

        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <form action={signOut} suppressHydrationWarning>
            <Button
              variant="ghost"
              size="icon"
              type="submit"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOutIcon className="size-4" />
            </Button>
          </form>
        </div>
      </header>

      {/* min-w-0: without it a flex child defaults to min-width:auto, so a
          long unwrapped line in the MDX editor would widen the page and
          cause horizontal scroll.
          pb-24: room for the fixed bottom bar, so it never covers the
          last button of a form on mobile. */}
      <main className="min-w-0 flex-1 p-4 pb-24 md:p-6">{children}</main>

      <AdminBottomNav />
    </div>
  );
}
