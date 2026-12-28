'use client';

import { useState, useTransition, type ReactNode } from 'react';
import Link from 'next/link';
import {
  createProject,
  updateProject,
} from '@/app/admin/(protected)/projects/actions';
import { Button } from '@/components/ui/button';
import type { CreateProjectInput } from '@/lib/content/projects/schema';
import { BasicInfoStep, type SeriesOption } from './basic-info-step';
import { BodyStep } from './body-step';
import type { CoverImage } from './cover-image-uploader';
import { DetailsStep } from './details-step';
import { FormFooter } from './form-footer';
import { FormPageHeader } from './form-page-header';
import { FormSteps } from './form-steps';
import {
  getStepError,
  toEditValues,
  toNewValues,
  toProjectInput,
  type FormValues,
} from './form-values';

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
  // shortcut. Both can be changed.
  defaults?: { seriesId?: string; partNumber?: number };
  // When provided, the form runs in edit mode: fields are pre-filled and
  // saving calls updateProject instead of createProject.
  initialData?: CreateProjectInput & { id: string; cover: CoverImage | null };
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
}: ProjectFormProps) {
  const isEditMode = Boolean(initialData);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FormValues>(() =>
    initialData
      ? toEditValues(initialData)
      : toNewValues({ startYear: currentYear, ...defaults }),
  );

  const isLastStep = step === STEPS.length - 1;
  const { meta, en, es } = values;

  function change(patch: Partial<FormValues>) {
    setValues((prev) => ({ ...prev, ...patch }));
    // The message was about what just changed, or will show up again.
    setError(null);
  }

  function showStep(next: number, message: string | null = null) {
    setError(message);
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
    startTransition(async () => {
      const input = toProjectInput(values);
      const result = initialData
        ? await updateProject(initialData.id, input)
        : await createProject(input);
      // Both actions redirect on success, so reaching this line means
      // an error was returned instead of NEXT_REDIRECT being thrown.
      if (result && !result.success) setError(result.error);
    });
  }

  return (
    // pb-20: room for the fixed footer.
    <div className="space-y-6 pb-20">
      {/* Here and not in the page: the chip follows the fields. */}
      <FormPageHeader
        title={title}
        series={seriesOptions.find((s) => s.id === meta.seriesId) ?? null}
        partNumber={meta.partNumber}
        back={back}
        actions={actions}
      />

      <FormSteps
        labels={STEPS}
        current={step}
        isEditMode={isEditMode}
        onSelect={goTo}
      />

      {step === 0 && (
        <BasicInfoStep
          value={meta}
          onChange={(patch) => change({ meta: { ...meta, ...patch } })}
          seriesOptions={seriesOptions}
          knownTags={knownTags}
          currentYear={currentYear}
          projectId={initialData?.id}
          initialCover={initialData?.cover ?? null}
        />
      )}

      {step === 1 && (
        <DetailsStep
          en={en}
          setEn={(en) => change({ en })}
          es={es}
          setEs={(es) => change({ es })}
        />
      )}

      {step === 2 && (
        <BodyStep
          en={en}
          setEn={(en) => change({ en })}
          es={es}
          setEs={(es) => change({ es })}
          projectId={initialData?.id}
        />
      )}

      <FormFooter
        error={error}
        start={
          <>
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href={back.href} />}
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
    </div>
  );
}
