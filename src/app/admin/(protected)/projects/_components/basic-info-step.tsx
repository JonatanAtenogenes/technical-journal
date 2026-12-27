'use client';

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
import { LINK_ICONS } from '@/lib/content/projects/constants';
import { CoverImageUploader } from './cover-image-uploader';
import type { LinkEntry } from './form-values';

// Base UI's <Select.Value> renders the raw value by default, not the
// matching item's label — passing `items` to <Select> tells it which
// label corresponds to each value once something is selected.
const STATUS_ITEMS = [
  { label: 'Completed', value: 'completed' },
  { label: 'In progress', value: 'in-progress' },
  { label: 'Paused', value: 'paused' },
  { label: 'Archived', value: 'archived' },
];

const ICON_ITEMS = LINK_ICONS.map((icon) => ({ label: icon, value: icon }));

// Select item value for "no series". The form state keeps '' for that
// case; this sentinel only exists so the option can be picked in the UI.
const NO_SERIES = 'none';

// Step 1: everything that doesn't change between languages.
export function BasicInfoStep({
  slug,
  setSlug,
  status,
  setStatus,
  startYear,
  setStartYear,
  endYear,
  setEndYear,
  seriesId,
  setSeriesId,
  partNumber,
  setPartNumber,
  tagsInput,
  setTagsInput,
  links,
  addLink,
  updateLink,
  removeLink,
  seriesOptions,
  projectId,
  initialCover,
}: {
  slug: string;
  setSlug: (v: string) => void;
  status: 'completed' | 'in-progress' | 'paused' | 'archived';
  setStatus: (v: 'completed' | 'in-progress' | 'paused' | 'archived') => void;
  startYear: string;
  setStartYear: (v: string) => void;
  endYear: string;
  setEndYear: (v: string) => void;
  seriesId: string;
  setSeriesId: (v: string) => void;
  partNumber: string;
  setPartNumber: (v: string) => void;
  tagsInput: string;
  setTagsInput: (v: string) => void;
  links: LinkEntry[];
  addLink: () => void;
  updateLink: (index: number, patch: Partial<LinkEntry>) => void;
  removeLink: (index: number) => void;
  seriesOptions: { id: string; label: string }[];
  // Cover upload needs an existing project row (FK), so it's only
  // available in edit mode. projectId is undefined while creating.
  projectId?: string;
  initialCover: {
    id: string;
    storage_path: string;
    width: number | null;
    height: number | null;
    alt: { en?: string; es?: string } | null;
  } | null;
}) {
  return (
    <section className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="slug">Slug</Label>
          <Input
            id="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="my-project"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select
            value={status}
            onValueChange={(v) => setStatus(v as typeof status)}
            items={STATUS_ITEMS}
          >
            <SelectTrigger id="status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="in-progress">In progress</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="start_year">Start year</Label>
          <Input
            id="start_year"
            type="number"
            value={startYear}
            onChange={(e) => setStartYear(e.target.value)}
            placeholder="2025"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="end_year">
            End year (optional, leave empty if ongoing)
          </Label>
          <Input
            id="end_year"
            type="number"
            value={endYear}
            onChange={(e) => setEndYear(e.target.value)}
            placeholder="2026"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="series">Series (optional)</Label>
          <Select
            value={seriesId || NO_SERIES}
            onValueChange={(value) =>
              setSeriesId(!value || value === NO_SERIES ? '' : value)
            }
            items={[
              { label: 'Standalone project', value: NO_SERIES },
              ...seriesOptions.map((s) => ({ label: s.label, value: s.id })),
            ]}
          >
            <SelectTrigger id="series">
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

        {seriesId && (
          <div className="space-y-2">
            <Label htmlFor="part_number">Part number</Label>
            <Input
              id="part_number"
              type="number"
              min={1}
              value={partNumber}
              onChange={(e) => setPartNumber(e.target.value)}
              placeholder="1"
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="tags">
          Tags (comma-separated, affects home filtering)
        </Label>
        <Input
          id="tags"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="nextjs, supabase, typescript"
        />
      </div>

      {/* Links repeater */}
      <div className="space-y-2">
        <Label>Links</Label>
        <div className="space-y-2">
          {links.map((link, i) => (
            <div key={i} className="flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="https://..."
                value={link.url}
                onChange={(e) => updateLink(i, { url: e.target.value })}
                className="flex-1"
              />
              <Select
                value={link.icon}
                onValueChange={(v) => v && updateLink(i, { icon: v })}
                items={ICON_ITEMS}
              >
                <SelectTrigger className="sm:w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LINK_ICONS.map((icon) => (
                    <SelectItem key={icon} value={icon}>
                      {icon}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeLink(i)}
              >
                Remove
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addLink}>
            Add link
          </Button>
        </div>
      </div>

      {projectId ? (
        <CoverImageUploader projectId={projectId} initialCover={initialCover} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Cover image: save the project first, then come back here to add one.
        </p>
      )}
    </section>
  );
}
