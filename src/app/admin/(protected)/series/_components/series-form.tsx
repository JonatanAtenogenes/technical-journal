'use client';

import { useState, useTransition } from 'react';
import { unstable_rethrow, useRouter } from 'next/navigation';
import { CheckIcon } from 'lucide-react';
import { DiscardChangesDialog } from '@/app/admin/(protected)/projects/_components/discard-changes-dialog';
import { FormFooter } from '@/app/admin/(protected)/projects/_components/form-footer';
import { FormPageHeader } from '@/app/admin/(protected)/projects/_components/form-page-header';
import { FormSteps } from '@/app/admin/(protected)/projects/_components/form-steps';
import {
  hasRequiredDetails,
  type FormLocale,
} from '@/app/admin/(protected)/projects/_components/form-values';
import { useFormDraft } from '@/app/admin/(protected)/projects/_components/use-form-draft';
import {
  createSeries,
  updateSeries,
} from '@/app/admin/(protected)/series/actions';
import { Button } from '@/components/ui/button';
import { seriesDraftKey } from '@/lib/constants/storage-keys';
import type { SeriesFormData } from '@/lib/content/series/mappers';
import type { CreateSeriesInput } from '@/lib/content/series/schema';
import { SeriesDetailsStep } from './series-details-step';
import { SeriesCoverStep } from './series-cover-step';

type SeriesFormProps = {
  title: string;
  // The link above the title. Cancel and Done go to the same place.
  back: { href: string; label: string };
  knownTags: string[];
  // When provided, the form runs in edit mode.
  initialData?: SeriesFormData;
  // Right after creating it: opens on the cover, with a notice.
  justCreated?: boolean;
  startOnCover?: boolean;
};

const STEPS = ['Details', 'Cover'] as const;
const DETAILS = 0;
const COVER = 1;

const NEW_SERIES: CreateSeriesInput = {
  meta: { slug: '', tags: [] },
  en: { title: '', description: '' },
  es: { title: '', description: '' },
};

export function SeriesForm({
  title,
  back,
  knownTags,
  initialData,
  justCreated = false,
  startOnCover = justCreated,
}: SeriesFormProps) {
  const router = useRouter();
  const isEditMode = Boolean(initialData);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(startOnCover ? COVER : DETAILS);
  const [locale, setLocale] = useState<FormLocale>('en');
  const [isCoverDirty, setIsCoverDirty] = useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  // Only the details: the cover saves on its own.
  const saved: CreateSeriesInput = initialData
    ? { meta: initialData.meta, en: initialData.en, es: initialData.es }
    : NEW_SERIES;
  const { values, setValues, isDirty, isRestored, clearDraft, keepDraft } =
    useFormDraft(seriesDraftKey(initialData?.id ?? 'new'), saved);

  // Same as in the project form: once saved, the form shows what the
  // server returned. Uploading a cover also refreshes the page, and must
  // not touch what's being written.
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>(
    'idle',
  );
  const [lastData, setLastData] = useState(initialData);
  if (initialData !== lastData) {
    setLastData(initialData);
    if (saveState === 'saving') {
      setSaveState('saved');
      setValues(saved);
    }
  }

  function change(patch: Partial<CreateSeriesInput>) {
    setValues((prev) => ({ ...(prev ?? values), ...patch }));
    setError(null);
  }

  function goTo(target: number) {
    if (target === COVER && !isEditMode) {
      setError('Save the series first: its cover needs it to exist.');
      return;
    }
    setError(null);
    setStep(target);
  }

  function showDetailsError(message: string, target?: FormLocale) {
    setStep(DETAILS);
    if (target) setLocale(target);
    setError(message);
  }

  function save() {
    if (!hasRequiredDetails(values.en)) {
      showDetailsError('English title and description are required.', 'en');
      return;
    }
    if (!hasRequiredDetails(values.es)) {
      showDetailsError('Spanish title and description are required.', 'es');
      return;
    }
    if (!values.meta.slug.trim()) {
      showDetailsError('Slug is required.');
      return;
    }

    setError(null);
    setSaveState('saving');
    // Before the request, because success can leave the page. If it fails,
    // the draft goes back.
    clearDraft();
    startTransition(async () => {
      try {
        const result = initialData
          ? await updateSeries(initialData.id, initialData.meta.slug, values)
          : await createSeries(values);
        if (result && !result.success) handleSaveError(result.error);
      } catch (caught) {
        // A redirect (new series, new slug) also arrives as an error of
        // Next.js: it has to go on its way.
        unstable_rethrow(caught);
        console.error(caught);
        handleSaveError('Could not save. Your changes are still here.');
      }
    });
  }

  function handleSaveError(message: string) {
    keepDraft();
    setSaveState('idle');
    setError(message);
  }

  function leave() {
    clearDraft();
    router.push(back.href);
  }

  function askToLeave() {
    if (isDirty || isCoverDirty) setIsDiscardOpen(true);
    else leave();
  }

  // On the cover there's nothing for Save to do, unless the details were
  // left with changes.
  const isDone = step === COVER && !isDirty;

  return (
    // pb-20: room for the fixed footer.
    <div className="space-y-6 pb-20">
      <FormPageHeader title={title} back={back} />

      <FormSteps
        labels={STEPS}
        current={step}
        isEditMode={isEditMode}
        onSelect={goTo}
      />

      {justCreated && step === COVER && !initialData?.cover && (
        <p className="flex items-center gap-2 rounded-lg bg-status-completed px-3.5 py-2.5 text-sm text-status-completed-foreground">
          <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
          Series saved. Add a cover for its parts, or leave it for later.
        </p>
      )}

      {isRestored && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-status-progress px-3.5 py-2 text-sm text-status-progress-foreground">
          <p>Your unsaved changes are back.</p>
          <Button variant="ghost" size="sm" onClick={() => setValues(saved)}>
            Discard
          </Button>
        </div>
      )}

      {/* inert: nothing can be typed while saving, or it would be lost. */}
      <div inert={isPending}>
        {step === DETAILS && (
          <SeriesDetailsStep
            values={values}
            onChange={change}
            locale={locale}
            onLocaleChange={setLocale}
            knownTags={knownTags}
          />
        )}

        {/* Hidden instead of unmounted: a file already chosen would be lost
            when going back to the details. */}
        {initialData && (
          <div hidden={step !== COVER}>
            <SeriesCoverStep
              seriesId={initialData.id}
              cover={initialData.cover}
              parts={initialData.parts}
              onDirtyChange={setIsCoverDirty}
              onSaved={() => setSaveState('saved')}
            />
          </div>
        )}
      </div>

      <FormFooter
        error={error}
        status={
          isPending
            ? null
            : isDirty
              ? 'Unsaved changes'
              : isCoverDirty
                ? 'Cover not saved yet'
                : saveState === 'saved'
                  ? 'Saved'
                  : null
        }
        start={
          !isDone && (
            <Button variant="ghost" disabled={isPending} onClick={askToLeave}>
              Cancel
            </Button>
          )
        }
        end={
          isDone ? (
            <Button onClick={askToLeave}>Done</Button>
          ) : (
            <Button disabled={isPending} onClick={save}>
              {isPending
                ? 'Saving...'
                : isEditMode
                  ? 'Save changes'
                  : 'Save series'}
            </Button>
          )
        }
      />

      <DiscardChangesDialog
        open={isDiscardOpen}
        onOpenChange={setIsDiscardOpen}
        onDiscard={leave}
      />
    </div>
  );
}
