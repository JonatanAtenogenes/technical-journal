'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { unstable_rethrow, useRouter } from 'next/navigation';
import {
  createProject,
  updateProject,
} from '@/app/admin/(protected)/projects/actions';
import { Button } from '@/components/ui/button';
import { projectDraftKey } from '@/lib/constants/storage-keys';
import type { CreateProjectInput } from '@/lib/content/projects/schema';
import { BasicInfoStep, type SeriesOption } from './basic-info-step';
import { BodyStep } from './body-step';
import type { CoverImage } from './cover-image-uploader';
import { DetailsStep } from './details-step';
import { DiscardChangesDialog } from './discard-changes-dialog';
import { FormFooter } from './form-footer';
import { FormPageHeader } from './form-page-header';
import { FormSteps } from './form-steps';
import {
  getStepError,
  replaceCategory,
  toEditValues,
  toNewValues,
  toProjectInput,
  type FormLocale,
  type FormValues,
  type LocaleContent,
  type MetaValues,
  type SeriesCategory,
  type StepError,
} from './form-values';
import { useFormDraft } from './use-form-draft';

type ProjectFormProps = {
  seriesOptions: SeriesOption[];
  knownTags: string[];
  currentYear: number;
  title: string;
  // The link above the title. Cancel goes to the same place.
  back: { href: string; label: string };
  // Buttons next to the title.
  actions?: ReactNode;
  // Create mode only: set when the form is opened from a "next part"
  // shortcut. Everything can be changed.
  defaults?: {
    seriesId?: string;
    partNumber?: number;
    category?: SeriesCategory;
  };
  // When provided, the form runs in edit mode: fields are pre-filled and
  // saving calls updateProject instead of createProject.
  initialData?: CreateProjectInput & { id: string; cover: CoverImage | null };
  // Edit mode only: slots of the images the project already has.
  uploadedSlots?: string[];
};

const STEPS = ['Basic info', 'Content details', 'Body'] as const;

export function ProjectForm({
  seriesOptions,
  knownTags,
  currentYear,
  title,
  back,
  actions,
  defaults,
  initialData,
  uploadedSlots,
}: ProjectFormProps) {
  const router = useRouter();
  const isEditMode = Boolean(initialData);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  // Shared by the steps: going from details to body keeps the language.
  const [locale, setLocale] = useState<FormLocale>('en');
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  const saved = initialData
    ? toEditValues(initialData)
    : toNewValues({ startYear: currentYear, ...defaults });
  const { values, setValues, isDirty, isRestored, clearDraft, keepDraft } =
    useFormDraft(
      projectDraftKey(initialData?.id ?? `new:${defaults?.seriesId ?? ''}`),
      saved,
    );

  // Saving an edit stays on this page and brings the project again from the
  // server: from there on, the form shows those values. Other refreshes,
  // like uploading a cover, must not touch what's being written.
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

  const isLastStep = step === STEPS.length - 1;
  const series = seriesOptions.find((s) => s.id === values.meta.seriesId);

  function change(patch: Partial<FormValues>) {
    setValues((prev) => ({ ...(prev ?? values), ...patch }));
    // The message was about what just changed, or will show up again.
    setError(null);
  }

  function changeContent(target: FormLocale, patch: Partial<LocaleContent>) {
    change({ [target]: { ...values[target], ...patch } });
  }

  function changeMeta(patch: Partial<MetaValues>) {
    const meta = { ...values.meta, ...patch };
    if (isEditMode || meta.seriesId === values.meta.seriesId) {
      change({ meta });
      return;
    }

    // Another series while creating: its category comes with it.
    const next = seriesOptions.find((s) => s.id === meta.seriesId);
    const withCategory = (target: FormLocale) => ({
      ...values[target],
      category: replaceCategory(
        values[target].category,
        series?.category?.[target],
        next?.category?.[target],
      ),
    });
    change({ meta, en: withCategory('en'), es: withCategory('es') });
  }

  function showStep(next: number, problem?: StepError) {
    setError(problem?.message ?? null);
    if (problem?.locale) setLocale(problem.locale);
    if (next !== step) {
      setStep(next);
      window.scrollTo({ top: 0 });
    }
  }

  // Editing moves freely between steps. Creating can always go back, but
  // stops at the first step on the way that isn't done.
  function goTo(target: number) {
    if (!isEditMode) {
      for (let i = step; i < target; i++) {
        const stepError = getStepError(i, values);
        if (stepError) return showStep(i, stepError);
      }
    }
    showStep(target);
  }

  function save() {
    // Saving works from any step, so all of them are checked. The first
    // one with a problem opens, with its error.
    for (let i = 0; i < STEPS.length; i++) {
      const stepError = getStepError(i, values);
      if (stepError) return showStep(i, stepError);
    }

    setError(null);
    setSaveState('saving');
    // Before the request, because success can leave the page. If it fails,
    // the draft goes back.
    clearDraft();
    startTransition(async () => {
      try {
        const input = toProjectInput(values);
        const result = initialData
          ? await updateProject(initialData.id, initialData.meta.slug, input)
          : await createProject(input);
        if (result && !result.success) handleSaveError(result.error);
      } catch (caught) {
        // A redirect (new project, new slug) also arrives as an error of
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

  return (
    // pb-20: room for the fixed footer.
    <div className="space-y-6 pb-20">
      {/* Here and not in the page: the chip follows the fields. */}
      <FormPageHeader
        title={title}
        series={series ?? null}
        partNumber={values.meta.partNumber}
        back={back}
        actions={actions}
      />

      <FormSteps
        labels={STEPS}
        current={step}
        isEditMode={isEditMode}
        onSelect={goTo}
      />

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
        {step === 0 && (
          <BasicInfoStep
            value={values.meta}
            onChange={changeMeta}
            seriesOptions={seriesOptions}
            knownTags={knownTags}
            currentYear={currentYear}
            projectId={initialData?.id}
            initialCover={initialData?.cover ?? null}
          />
        )}

        {step === 1 && (
          <DetailsStep
            values={values}
            onChange={changeContent}
            locale={locale}
            onLocaleChange={setLocale}
            seriesCategory={series?.category}
          />
        )}

        {step === 2 && (
          <BodyStep
            values={values}
            onChange={changeContent}
            locale={locale}
            onLocaleChange={setLocale}
            projectId={initialData?.id}
            uploadedSlots={uploadedSlots}
          />
        )}
      </div>

      <FormFooter
        error={error}
        status={
          isPending
            ? null
            : isDirty
              ? 'Unsaved changes'
              : saveState === 'saved'
                ? 'Saved'
                : null
        }
        start={
          <>
            <Button
              variant="ghost"
              disabled={isPending}
              onClick={() => (isDirty ? setIsDiscardOpen(true) : leave())}
            >
              Cancel
            </Button>
            {!isEditMode && step > 0 && (
              <Button variant="outline" onClick={() => goTo(step - 1)}>
                Back
              </Button>
            )}
          </>
        }
        end={
          isEditMode || isLastStep ? (
            <Button disabled={isPending} onClick={save}>
              {isPending
                ? 'Saving...'
                : isEditMode
                  ? 'Save changes'
                  : 'Save project'}
            </Button>
          ) : (
            <Button onClick={() => goTo(step + 1)}>
              Next: {STEPS[step + 1]}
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
