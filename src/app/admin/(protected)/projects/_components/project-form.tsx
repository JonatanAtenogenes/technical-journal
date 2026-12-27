'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  createProject,
  updateProject,
} from '@/app/admin/(protected)/projects/actions';
import type { CreateProjectInput } from '@/lib/content/projects/schema';
import { BasicInfoStep } from './basic-info-step';
import { BodyStep } from './body-step';
import { DetailsStep } from './details-step';
import { parseTags, type LinkEntry, type LocaleContent } from './form-values';
import { HideProjectButton } from './hide-project-button';

const emptyLocaleContent: LocaleContent = {
  title: '',
  description: '',
  category: '',
  part_tags: [],
  mdx_content: '',
};

type ProjectFormProps = {
  seriesOptions: { id: string; label: string }[];
  // Create mode only: values the form starts with. Series and part come
  // set when it's opened from a "next part" shortcut. All can be changed.
  defaults?: { startYear: number; seriesId?: string; partNumber?: number };
  // When provided, the form runs in edit mode: fields are pre-filled,
  // submit calls updateProject instead of createProject, and a delete
  // button is shown. Absent (create mode) means an empty form.
  initialData?: {
    id: string;
    meta: CreateProjectInput['meta'];
    en: LocaleContent;
    es: LocaleContent;
    cover: {
      id: string;
      storage_path: string;
      width: number | null;
      height: number | null;
      alt: { en?: string; es?: string } | null;
    } | null;
  };
};

const STEPS = [
  { label: 'Basic info' },
  { label: 'Content details' },
  { label: 'Body content' },
] as const;

export function ProjectForm({
  seriesOptions,
  defaults,
  initialData,
}: ProjectFormProps) {
  const isEditMode = Boolean(initialData);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  // --- Locale-independent fields (step 1) ---
  const [slug, setSlug] = useState(initialData?.meta.slug ?? '');
  const [status, setStatus] = useState<
    'completed' | 'in-progress' | 'paused' | 'archived'
  >(initialData?.meta.status ?? 'in-progress');
  const [startYear, setStartYear] = useState(
    (initialData?.meta.start_year ?? defaults?.startYear)?.toString() ?? '',
  );
  const [endYear, setEndYear] = useState(
    initialData?.meta.end_year?.toString() ?? '',
  );
  const [seriesId, setSeriesId] = useState<string>(
    initialData?.meta.series_id ?? defaults?.seriesId ?? '',
  );
  const [partNumber, setPartNumber] = useState(
    (initialData?.meta.part_number ?? defaults?.partNumber)?.toString() ?? '',
  );
  const [tagsInput, setTagsInput] = useState(
    initialData?.meta.tags.join(', ') ?? '',
  ); // comma-separated
  // The icon is optional in the data but the select always needs a value.
  // external-link is also what the public page shows for a link without
  // one. The old label is dropped, so saving a project clears it.
  const [links, setLinks] = useState<LinkEntry[]>(
    initialData?.meta.links.map((link) => ({
      url: link.url,
      icon: link.icon ?? 'external-link',
    })) ?? [],
  );

  // --- Per-locale content (steps 2 and 3) ---
  const [en, setEn] = useState<LocaleContent>(
    initialData?.en ?? emptyLocaleContent,
  );
  const [es, setEs] = useState<LocaleContent>(
    initialData?.es ?? emptyLocaleContent,
  );

  function addLink() {
    setLinks((prev) => [...prev, { url: '', icon: 'github' }]);
  }

  function updateLink(index: number, patch: Partial<LinkEntry>) {
    setLinks((prev) =>
      prev.map((link, i) => (i === index ? { ...link, ...patch } : link)),
    );
  }

  function removeLink(index: number) {
    setLinks((prev) => prev.filter((_, i) => i !== index));
  }

  // Lightweight per-step validation — just enough to stop someone from
  // reaching the content step with no slug, not a full re-implementation
  // of the Zod schema (that still runs server-side on submit).
  function validateStep(current: number): string | null {
    if (current === 0) {
      if (!slug.trim()) return 'Slug is required.';
      if (!startYear.trim()) return 'Start year is required.';
    }
    if (current === 1) {
      if (!en.title.trim() || !en.description.trim()) {
        return 'English title and description are required.';
      }
      if (!es.title.trim() || !es.description.trim()) {
        return 'Spanish title and description are required.';
      }
    }
    return null;
  }

  function goNext() {
    const validationError = validateStep(step);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setError(null);
    setStep((s) => Math.max(s - 1, 0));
  }

  function submitForm() {
    setError(null);

    // Defensive: only send series_id if it actually looks like a UUID.
    // Guards against an empty-but-not-"" value ever reaching the server
    // and failing Zod's .uuid() check with an unhelpful message.
    const UUID_RE =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const sanitizedSeriesId = UUID_RE.test(seriesId) ? seriesId : undefined;

    const input: CreateProjectInput = {
      meta: {
        slug,
        status,
        // validateStep(0) guarantees a value; Zod re-checks it on the server.
        start_year: Number(startYear),
        end_year: endYear ? Number(endYear) : undefined,
        series_id: sanitizedSeriesId,
        part_number:
          sanitizedSeriesId && partNumber ? Number(partNumber) : undefined,
        tags: parseTags(tagsInput),
        links,
      },
      en,
      es,
    };

    startTransition(async () => {
      const result = isEditMode
        ? await updateProject(initialData!.id, input)
        : await createProject(input);
      // Both actions redirect on success, so reaching this line means
      // an error was returned instead of NEXT_REDIRECT being thrown.
      if (result && !result.success) {
        setError(result.error);
      }
    });
  }

  // Kept only as a fallback for native form submission (e.g. pressing
  // Enter). The actual "Save"/"Create" button below no longer relies on
  // type="submit" — see the note on isLastStep flip further down.
  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    if (!isLastStep) {
      return;
    }
    submitForm();
  }

  const isLastStep = step === STEPS.length - 1;

  return (
    <form onSubmit={handleSubmit} className="max-w-5xl space-y-6">
      <StepIndicator currentStep={step} />

      {step === 0 && (
        <BasicInfoStep
          slug={slug}
          setSlug={setSlug}
          status={status}
          setStatus={setStatus}
          startYear={startYear}
          setStartYear={setStartYear}
          endYear={endYear}
          setEndYear={setEndYear}
          seriesId={seriesId}
          setSeriesId={setSeriesId}
          partNumber={partNumber}
          setPartNumber={setPartNumber}
          tagsInput={tagsInput}
          setTagsInput={setTagsInput}
          links={links}
          addLink={addLink}
          updateLink={updateLink}
          removeLink={removeLink}
          seriesOptions={seriesOptions}
          projectId={initialData?.id}
          initialCover={initialData?.cover ?? null}
        />
      )}

      {step === 1 && (
        <DetailsStep en={en} setEn={setEn} es={es} setEs={setEs} />
      )}

      {step === 2 && (
        <BodyStep
          en={en}
          setEn={setEn}
          es={es}
          setEs={setEs}
          projectId={initialData?.id}
        />
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" onClick={goBack}>
              Back
            </Button>
          )}
          {isEditMode && isLastStep && (
            <HideProjectButton
              projectId={initialData!.id}
              projectTitle={en.title || slug}
            />
          )}
        </div>

        {isLastStep ? (
          <Button type="button" disabled={isPending} onClick={submitForm}>
            {isPending
              ? isEditMode
                ? 'Saving...'
                : 'Creating...'
              : isEditMode
                ? 'Save changes'
                : 'Create project'}
          </Button>
        ) : (
          <Button type="button" onClick={goNext}>
            Next
          </Button>
        )}
      </div>
    </form>
  );
}

function StepIndicator({ currentStep }: { currentStep: number }) {
  return (
    <ol className="flex items-center gap-2 text-sm">
      {STEPS.map((s, i) => (
        <li key={s.label} className="flex items-center gap-2">
          <span
            className={cn(
              'flex size-6 shrink-0 items-center justify-center rounded-full border text-xs',
              i === currentStep &&
                'border-primary bg-primary text-primary-foreground',
              i < currentStep && 'border-primary text-primary',
              i > currentStep && 'text-muted-foreground',
            )}
          >
            {i + 1}
          </span>
          <span
            className={cn(
              'hidden sm:inline',
              i === currentStep ? 'font-medium' : 'text-muted-foreground',
            )}
          >
            {s.label}
          </span>
          {i < STEPS.length - 1 && (
            <span className="mx-1 h-px w-4 bg-border sm:w-8" />
          )}
        </li>
      ))}
    </ol>
  );
}
