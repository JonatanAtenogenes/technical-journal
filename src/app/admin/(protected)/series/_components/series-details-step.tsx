'use client';

import { LanguageTabs } from '@/app/admin/(protected)/projects/_components/language-tabs';
import { SlugInput } from '@/app/admin/(protected)/projects/_components/slug-input';
import { TagInput } from '@/app/admin/(protected)/projects/_components/tag-input';
import {
  hasRequiredDetails,
  type FormLocale,
} from '@/app/admin/(protected)/projects/_components/form-values';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { CreateSeriesInput } from '@/lib/content/series/schema';
import { toTagKey } from '@/lib/content/tags/standard';

type SeriesDetailsStepProps = {
  values: CreateSeriesInput;
  onChange: (patch: Partial<CreateSeriesInput>) => void;
  locale: FormLocale;
  onLocaleChange: (locale: FormLocale) => void;
  knownTags: string[];
};

// Step 1: the texts, the address and the tags of the series.
export function SeriesDetailsStep({
  values,
  onChange,
  locale,
  onLocaleChange,
  knownTags,
}: SeriesDetailsStepProps) {
  const { meta } = values;
  const content = values[locale];

  // A tag nobody uses yet is allowed, but marked: it may be a typo.
  const knownKeys = new Set(knownTags.map(toTagKey));
  const isNewTag = (tag: string) => !knownKeys.has(toTagKey(tag));

  function changeContent(patch: Partial<typeof content>) {
    onChange({ [locale]: { ...content, ...patch } });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        <LanguageTabs
          value={locale}
          onChange={onLocaleChange}
          complete={{
            en: hasRequiredDetails(values.en),
            es: hasRequiredDetails(values.es),
          }}
          aside={
            <p className="hidden text-xs text-muted-foreground sm:block">
              Title and description are required in both.
            </p>
          }
        >
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={content.title}
                onChange={(e) => changeContent({ title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={content.description}
                onChange={(e) => changeContent({ description: e.target.value })}
                rows={3}
              />
            </div>
          </div>
        </LanguageTabs>

        <div className="space-y-2">
          <Label htmlFor="slug">Slug</Label>
          <SlugInput
            id="slug"
            value={meta.slug}
            onChange={(slug) => onChange({ meta: { ...meta, slug } })}
            prefix="/series/"
            placeholder="home-server"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tags">Tags</Label>
          <TagInput
            id="tags"
            value={meta.tags}
            onChange={(tags) => onChange({ meta: { ...meta, tags } })}
            knownTags={knownTags}
            isMarked={isNewTag}
            placeholder="Kotlin, Room"
          />
        </div>
      </div>

      <div>
        <aside className="space-y-3 rounded-xl border bg-muted/40 p-4">
          <h2 className="text-sm font-semibold">How the card will look</h2>
          <div className="space-y-2 rounded-lg border bg-card p-4">
            <p className="font-semibold break-words">
              {content.title || 'Title'}
            </p>
            <p className="text-sm break-words text-muted-foreground">
              {content.description || 'Description'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {meta.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
