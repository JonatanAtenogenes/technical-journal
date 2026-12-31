'use client';

import {
  useDeferredValue,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { unstable_rethrow, useRouter } from 'next/navigation';
import { CheckIcon } from 'lucide-react';
import {
  createProject,
  updateProject,
} from '@/app/admin/(protected)/projects/actions';
import { Button } from '@/components/ui/button';
import { projectDraftKey } from '@/lib/constants/storage-keys';
import type { ProjectImage } from '@/lib/content/images/queries';
import type { ProjectFormData } from '@/lib/content/projects/mappers';
import { BasicInfoStep, type SeriesOption } from './basic-info-step';
import { BodyStep } from './body-step';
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
import { ImagesStep } from './images-step';
import { getSlotUses } from './slot-use';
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
  initialData?: ProjectFormData;
  // Edit mode only: the images the project already has.
  images?: ProjectImage[];
  // Right after creating it: opens on the images.
  justCreated?: boolean;
};

const STEPS = ['Basic info', 'Details', 'Body', 'Images'] as const;
const BODY = 2;
const IMAGES = 3;

export function ProjectForm({
  seriesOptions,
  knownTags,
  currentYear,
  title,
  back,
  actions,
  defaults,
  initialData,
  images = [],
  justCreated = false,
}: ProjectFormProps) {
  const router = useRouter();
  const isEditMode = Boolean(initialData);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(justCreated ? IMAGES : 0);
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

  const series = seriesOptions.find((s) => s.id === values.meta.seriesId);

  // Reads both bodies: deferred, typing goes first.
  const enBody = useDeferredValue(values.en.mdx_content);
  const esBody = useDeferredValue(values.es.mdx_content);
  const slotUses = useMemo(() => getSlotUses(enBody, esBody), [enBody, esBody]);
  const uploadedSlots = images.map((image) => image.slot_key);
  const missingImages = slotUses.filter(
    (use) => !uploadedSlots.includes(use.slot),
  ).length;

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
      if (target === IMAGES) {
        return showStep(BODY, {
          message: 'Save the project first: its images need it to exist.',
        });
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

  // Images save on their own: there's nothing for Save to do, unless the
  // other steps were left with changes.
  const isDone = step === IMAGES && !isDirty;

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
        // While creating, none can be uploaded yet.
        missing={isEditMode ? [0, 0, 0, missingImages] : undefined}
      />

      {justCreated && step === IMAGES && (
        <p className="flex items-center gap-2 rounded-lg bg-status-completed px-3.5 py-2.5 text-sm text-status-completed-foreground">
          <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
          Project saved. Upload its images, or leave them for later.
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
        {step === 0 && (
          <BasicInfoStep
            value={values.meta}
            onChange={changeMeta}
            seriesOptions={seriesOptions}
            knownTags={knownTags}
            currentYear={currentYear}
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

        {step === BODY && (
          <BodyStep
            values={values}
            onChange={changeContent}
            locale={locale}
            onLocaleChange={setLocale}
            projectId={initialData?.id}
            uploadedSlots={isEditMode ? uploadedSlots : undefined}
          />
        )}

        {step === IMAGES && initialData && (
          <ImagesStep
            project={initialData}
            images={images}
            slotUses={slotUses}
            onSaved={() => setSaveState('saved')}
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
                : isDone
                  ? 'Images save right away'
                  : null
        }
        start={
          <>
            {!isDone && (
              <Button
                variant="ghost"
                disabled={isPending}
                onClick={() => (isDirty ? setIsDiscardOpen(true) : leave())}
              >
                Cancel
              </Button>
            )}
            {!isEditMode && step > 0 && (
              <Button variant="outline" onClick={() => goTo(step - 1)}>
                Back
              </Button>
            )}
          </>
        }
        end={
          isDone ? (
            <Button onClick={leave}>Done</Button>
          ) : isEditMode || step === BODY ? (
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
