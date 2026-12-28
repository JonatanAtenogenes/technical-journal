'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toTagKey } from '@/lib/content/tags/standard';
import { CardPreview } from './card-preview';
import {
  hasRequiredDetails,
  type FormLocale,
  type FormValues,
  type LocaleContent,
  type SeriesCategory,
} from './form-values';
import { LanguageTabs } from './language-tabs';
import { TagInput } from './tag-input';

type DetailsStepProps = {
  values: FormValues;
  onChange: (locale: FormLocale, patch: Partial<LocaleContent>) => void;
  locale: FormLocale;
  onLocaleChange: (locale: FormLocale) => void;
  // Category of the last part of the chosen series, if any.
  seriesCategory?: SeriesCategory;
};

// Step 2: everything about the project's content except the MDX body itself.
export function DetailsStep({
  values,
  onChange,
  locale,
  onLocaleChange,
  seriesCategory,
}: DetailsStepProps) {
  const content = values[locale];
  const change = (patch: Partial<LocaleContent>) => onChange(locale, patch);

  const tagKeys = new Set(values.meta.tags.map(toTagKey));
  const isRepeated = (tag: string) => tagKeys.has(toTagKey(tag));
  const repeated = content.part_tags.filter(isRepeated);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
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
              onChange={(e) => change({ title: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              value={content.category ?? ''}
              onChange={(e) => change({ category: e.target.value })}
            />
            {content.category &&
              content.category === seriesCategory?.[locale] && (
                <p className="text-xs text-muted-foreground">
                  Filled in from the last part: a series uses the same one.
                </p>
              )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={content.description}
              onChange={(e) => change({ description: e.target.value })}
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              1 or 2 sentences · {content.description.length} characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="part_tags">Part tags</Label>
            {/* key: what's half typed stays in its language. */}
            <TagInput
              key={locale}
              id="part_tags"
              value={content.part_tags}
              onChange={(part_tags) => change({ part_tags })}
              isMarked={isRepeated}
              placeholder={
                locale === 'en'
                  ? 'Sync queue, Conflict resolution'
                  : 'Cola de sincronización, Resolución de conflictos'
              }
            />
            {repeated.length > 0 ? (
              <p className="text-xs text-status-progress-foreground">
                Already in the tags: {repeated.join(', ')}.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                What this entry introduced or solved. Translated, and not
                repeated from the tags.
              </p>
            )}
          </div>
        </div>
      </LanguageTabs>

      <div>
        <CardPreview meta={values.meta} content={content} />
      </div>
    </div>
  );
}
