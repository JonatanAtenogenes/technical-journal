'use client';

import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { MoonIcon, SunIcon } from 'lucide-react';

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      variant={'ghost'}
      size={'icon'}
      // resolvedTheme is read at click time, so it's always the real
      // theme. The label stays neutral because the server can't know
      // the theme, and a theme-dependent label would cause a hydration
      // mismatch.
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      aria-label="Toggle theme"
    >
      {/* Icons switch through the .dark class (CSS), not React state,
          so server and client render the same markup. */}
      <SunIcon className="size-4 dark:hidden" />
      <MoonIcon className="hidden size-4 dark:block" />
    </Button>
  );
}
