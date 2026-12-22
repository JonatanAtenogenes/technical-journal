'use client';

import { useEffect } from 'react';
import { hasLocale, useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { TAB_LOCALE } from '@/lib/constants/storage-keys';

// Module state, not component state: the component remounts whenever the
// [locale] segment changes, but this module lives as long as the document.
let historyNavigationPath: string | null = null;
let initialLoadChecked = false;

// Registered once per document, in the capture phase, so it runs before
// Next.js handles the same popstate. Next.js renders the previous page
// synchronously inside its own listener, which unmounts this component;
// a listener added from an effect would be removed before being called.
if (typeof window !== 'undefined') {
  window.addEventListener(
    'popstate',
    () => {
      historyNavigationPath = window.location.pathname;
    },
    { capture: true },
  );
}

function readTabLocale() {
  const value = sessionStorage.getItem(TAB_LOCALE);
  return hasLocale(routing.locales, value) ? value : null;
}

// True when the page being shown was reached with back/forward.
function consumeHistoryNavigation() {
  // Full page load: the browser records how the document was reached.
  // Only the first check counts; later soft navigations share this entry.
  if (!initialLoadChecked) {
    initialLoadChecked = true;
    const [entry] = performance.getEntriesByType(
      'navigation',
    ) as PerformanceNavigationTiming[];
    if (entry?.type === 'back_forward') return true;
  }

  // Soft navigation: popstate stored the path it moved to. Comparing paths
  // ignores a popstate that only changed the hash (table of contents links).
  const isHistory = historyNavigationPath === window.location.pathname;
  historyNavigationPath = null;
  return isHistory;
}

// Keeps the locale the user chose when they go back or forward, while a
// link or typed URL still opens in its own locale. Renders nothing, and all
// of its work runs in the browser, so pages stay statically rendered.
export default function LocaleHistoryGuard() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const tabLocale = readTabLocale();
    const isHistory = consumeHistoryNavigation();

    if (isHistory && tabLocale && tabLocale !== locale) {
      // replace, not push: the old entry is rewritten in the tab's locale,
      // so going back over it again needs no correction.
      router.replace(pathname, { locale: tabLocale, scroll: false });
      return;
    }

    sessionStorage.setItem(TAB_LOCALE, locale);
  }, [locale, pathname, router]);

  // A page restored from the back/forward cache keeps its old state and
  // runs no effects, so it is checked when it is shown again.
  useEffect(() => {
    function handlePageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;

      const tabLocale = readTabLocale();
      if (tabLocale && tabLocale !== locale) {
        router.replace(pathname, { locale: tabLocale, scroll: false });
      }
    }

    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [locale, pathname, router]);

  return null;
}
