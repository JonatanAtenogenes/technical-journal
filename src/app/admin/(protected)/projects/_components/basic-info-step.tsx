'use client';

import { useState } from 'react';
import { PlusIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  LINK_ICON_LABELS,
  LINK_ICONS,
  type ProjectStatus,
} from '@/lib/content/projects/constants';
import { CoverImageUploader, type CoverImage } from './cover-image-uploader';
import type { LinkEntry, MetaValues, SeriesCategory } from './form-values';
import { StatusField } from './status-field';
import { TagInput } from './tag-input';
import { toTagKey } from '@/lib/content/tags/standard';

// Select item value for "no series". The form state keeps '' for that
// case; this sentinel only exists so the option can be picked in the UI.
const NO_SERIES = 'none';

// Base UI's <Select.Value> renders the raw value by default, not the
// matching item's label — passing `items` to <Select> tells it which
// label corresponds to each value once something is selected.
const ICON_ITEMS = LINK_ICONS.map((icon) => ({
  label: LINK_ICON_LABELS[icon],
  value: icon,
}));

export type SeriesOption = {
  id: string;
  label: string;
  // Only while creating: the number a new part would take, and the
  // category of the last one.
  nextPart?: number;
  category?: SeriesCategory;
};

type BasicInfoStepProps = {
  value: MetaValues;
  onChange: (patch: Partial<MetaValues>) => void;
  seriesOptions: SeriesOption[];
  knownTags: string[];
  currentYear: number;
  // Cover upload needs an existing project row (FK), so it's only
  // available in edit mode. projectId is undefined while creating.
  projectId?: string;
  initialCover: CoverImage | null;
};

// Step 1: everything that doesn't change between languages.
export function BasicInfoStep({
  value,
  onChange,
  seriesOptions,
  knownTags,
  currentYear,
  projectId,
  initialCover,
}: BasicInfoStepProps) {
  // Whether the end year was put there by the status, not typed.
  const [endYearFilled, setEndYearFilled] = useState(false);

  // A tag nobody uses yet is allowed, but marked: it may be a typo.
  const knownKeys = new Set(knownTags.map(toTagKey));
  const isNewTag = (tag: string) => !knownKeys.has(toTagKey(tag));

  function handleSeriesChange(id: string | null) {
    if (!id || id === NO_SERIES) {
      onChange({ seriesId: '', partNumber: '' });
      return;
    }
    const nextPart = seriesOptions.find((series) => series.id === id)?.nextPart;
    onChange({
      seriesId: id,
      // While editing there is no next part: the number stays as it is.
      ...(nextPart !== undefined && { partNumber: String(nextPart) }),
    });
  }

  function handleStatusChange(status: ProjectStatus) {
    if (status === 'completed' && !value.endYear) {
      setEndYearFilled(true);
      onChange({ status, endYear: String(currentYear) });
    } else if (status !== 'completed' && endYearFilled) {
      // Undo only what the status had filled in.
      setEndYearFilled(false);
      onChange({ status, endYear: '' });
    } else {
      onChange({ status });
    }
  }

  function updateLink(index: number, patch: Partial<LinkEntry>) {
    onChange({
      links: value.links.map((link, i) =>
        i === index ? { ...link, ...patch } : link,
      ),
    });
  }

  return (
    <section className="max-w-4xl space-y-6">
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:gap-x-8">
        {/* flex: the select adds a hidden input, and space-y would leave a
            gap for it. */}
        <div className="col-span-2 flex flex-col gap-2 md:col-span-1">
          <Label htmlFor="series">Series</Label>
          <Select
            value={value.seriesId || NO_SERIES}
            onValueChange={handleSeriesChange}
            items={[
              { label: 'Standalone project', value: NO_SERIES },
              ...seriesOptions.map((s) => ({ label: s.label, value: s.id })),
            ]}
          >
            <SelectTrigger id="series" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_SERIES}>Standalone project</SelectItem>
              {seriesOptions.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {value.seriesId && (
          <div className="col-span-2 space-y-2 md:col-span-1">
            <Label htmlFor="part_number">Part number</Label>
            <Input
              id="part_number"
              type="number"
              min={1}
              value={value.partNumber}
              onChange={(e) => onChange({ partNumber: e.target.value })}
            />
          </div>
        )}

        {/* md:col-start-1: starts its own row also when there's no part
            number next to the series. */}
        <div className="col-span-2 space-y-2 md:col-span-1 md:col-start-1">
          <Label htmlFor="slug">Slug</Label>
          {/* The box is this div: next to the prefix, the input starts
              where the prefix ends, whatever the font. */}
          <div className="flex h-9 items-center rounded-3xl border border-transparent bg-input/50 pl-3 text-base transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30 md:text-sm">
            <span aria-hidden="true" className="text-muted-foreground">
              /projects/
            </span>
            <input
              id="slug"
              value={value.slug}
              onChange={(e) => onChange({ slug: e.target.value })}
              placeholder="my-project"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              className="h-full min-w-0 flex-1 rounded-r-3xl bg-transparent pr-3 pl-0.5 outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="col-span-2 md:col-span-1">
          <StatusField value={value.status} onChange={handleStatusChange} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="start_year">Start year</Label>
          <Input
            id="start_year"
            type="number"
            value={value.startYear}
            onChange={(e) => onChange({ startYear: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="end_year">End year</Label>
          <Input
            id="end_year"
            type="number"
            value={value.endYear}
            onChange={(e) => {
              setEndYearFilled(false);
              onChange({ endYear: e.target.value });
            }}
            placeholder="Only when it ends"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tags">Tags</Label>
        <TagInput
          id="tags"
          isMarked={isNewTag}
          placeholder="Kotlin, Room, Testing"
          value={value.tags}
          onChange={(tags) => onChange({ tags })}
          knownTags={knownTags}
        />
        <p className="text-xs text-muted-foreground">
          3 to 6. Technologies by their official name, or a topic from the
          standard.
        </p>
      </div>

      <div className="space-y-2">
        <Label>Links</Label>
        {value.links.map((link, i) => (
          <div key={i} className="flex flex-wrap gap-2 md:flex-nowrap">
            <Select
              value={link.icon}
              onValueChange={(icon) => icon && updateLink(i, { icon })}
              items={ICON_ITEMS}
            >
              <SelectTrigger
                aria-label="Link type"
                className="flex-1 md:w-32 md:flex-none"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ICON_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {/* On mobile the address takes its own row, below the type. */}
            <Input
              type="url"
              aria-label="Link address"
              placeholder="https://..."
              value={link.url}
              onChange={(e) => updateLink(i, { url: e.target.value })}
              className="order-1 basis-full md:order-0 md:basis-auto"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remove link"
              onClick={() =>
                onChange({ links: value.links.filter((_, j) => j !== i) })
              }
            >
              <XIcon />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex"
          onClick={() =>
            onChange({ links: [...value.links, { url: '', icon: 'github' }] })
          }
        >
          <PlusIcon data-icon="inline-start" />
          Add link
        </Button>
      </div>

      {projectId ? (
        <CoverImageUploader projectId={projectId} initialCover={initialCover} />
      ) : (
        <p className="text-sm text-muted-foreground">
          The cover is added after saving the project.
        </p>
      )}
    </section>
  );
}
