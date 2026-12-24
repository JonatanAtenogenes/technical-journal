'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircleIcon, SearchIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  adminListHref,
  SORT_LABELS,
  STANDALONE,
  type AdminListParams,
  type AdminListSort,
} from '@/lib/content/projects/admin-list';
import type { ProjectStatus } from '@/lib/content/projects/constants';
import { StatusChips } from './status-chips';

const SEARCH_DELAY_MS = 300;

// Base UI selects need a value for every option, "no filter" included.
const ALL_SERIES = '_all';

const SORT_ITEMS = Object.entries(SORT_LABELS).map(([value, label]) => ({
  value,
  label,
}));

type ProjectFiltersProps = {
  params: AdminListParams;
  seriesOptions: { value: string; label: string }[];
  allCount: number;
  counts: Record<ProjectStatus, number>;
};

// The URL is the source of truth: these controls only change it, and the
// server page filters. Only the search text has state of its own, because
// it can't wait for the server on every key.
export function ProjectFilters({
  params,
  seriesOptions,
  allCount,
  counts,
}: ProjectFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(params.q);
  // Last search this component put in the URL.
  const [sentSearch, setSentSearch] = useState(params.q);

  // The search changed from outside (back button, "Clear filters"), so
  // the input follows it. While our own change is still loading the URL
  // is just behind, and following it would erase what's being typed.
  if (!isPending && params.q !== sentSearch) {
    setSentSearch(params.q);
    setSearch(params.q);
  }

  useEffect(() => {
    const q = search.trim();
    if (q === sentSearch) return;

    const timer = setTimeout(() => {
      setSentSearch(q);
      // replace, not push: going back shouldn't undo the search letter
      // by letter.
      startTransition(() => {
        router.replace(adminListHref(params, { q }), { scroll: false });
      });
    }, SEARCH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [search, sentSearch, params, router]);

  function changeFilter(changes: Partial<AdminListParams>) {
    // Includes the text not sent yet, so choosing a filter right after
    // typing doesn't lose it.
    const q = search.trim();
    setSentSearch(q);
    startTransition(() => {
      router.push(adminListHref(params, { q, ...changes }), { scroll: false });
    });
  }

  const seriesItems = [
    { value: ALL_SERIES, label: 'All' },
    ...seriesOptions,
    { value: STANDALONE, label: 'Standalone' },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-2 md:flex">
        <div className="relative col-span-2 md:w-80">
          {isPending ? (
            <LoaderCircleIcon className="absolute top-2.5 left-3 size-4 animate-spin text-muted-foreground" />
          ) : (
            <SearchIcon className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          )}
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or slug"
            aria-label="Search by title or slug"
            className="pl-9"
          />
        </div>

        <Select
          value={params.series ?? ALL_SERIES}
          onValueChange={(value) =>
            changeFilter({ series: value === ALL_SERIES ? null : value })
          }
          items={seriesItems}
        >
          {/* min-w-0: a long series title is cut, not pushed off screen */}
          <SelectTrigger
            aria-label="Series"
            className="w-full min-w-0 md:w-auto md:max-w-72"
          >
            <span className="text-muted-foreground">Series:</span>
            <SelectValue className="truncate" />
          </SelectTrigger>
          <SelectContent>
            {seriesItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={params.sort}
          onValueChange={(value) =>
            changeFilter({ sort: (value ?? 'updated') as AdminListSort })
          }
          items={SORT_ITEMS}
        >
          <SelectTrigger
            aria-label="Sort by"
            className="w-full min-w-0 md:w-auto"
          >
            <span className="text-muted-foreground">Sort:</span>
            <SelectValue className="truncate" />
          </SelectTrigger>
          <SelectContent>
            {SORT_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <StatusChips
        params={params}
        allCount={allCount}
        counts={counts}
        onSelect={(status) => changeFilter({ status })}
      />
    </>
  );
}
