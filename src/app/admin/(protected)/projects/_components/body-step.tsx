'use client';

import {
  useDeferredValue,
  useEffect,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { useTheme } from 'next-themes';
import CodeMirror, { EditorView } from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { githubLight, githubDark } from '@uiw/codemirror-theme-github';
import { renderMdxPreview } from '@/app/admin/(protected)/projects/preview-actions';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { HeadingsNote, RemovedTagsNote, SlotsNote } from './body-notes';
import type { FormLocale, FormValues, LocaleContent } from './form-values';
import { LanguageTabs } from './language-tabs';

const PREVIEW_DELAY_MS = 600;

// Outside the component: a new array on every render would make CodeMirror
// reconfigure itself on every key.
// lineWrapping: without it, a single long line of MDX can push the whole
// page into horizontal scroll (see the min-w-0 note in the admin layout).
const EDITOR_EXTENSIONS = [markdown(), EditorView.lineWrapping];

// Both panes share the height, and on desktop it follows the window.
const PANE_HEIGHT = 'h-[60dvh] min-h-80 lg:h-[calc(100dvh-26rem)] lg:min-h-96';

type BodyStepProps = {
  values: Pick<FormValues, 'en' | 'es'>;
  onChange: (locale: FormLocale, patch: Partial<LocaleContent>) => void;
  locale: FormLocale;
  onLocaleChange: (locale: FormLocale) => void;
  // Both undefined until the project is saved once.
  projectId?: string;
  uploadedSlots?: string[];
};

// Step 3: the MDX body, on its own so CodeMirror only mounts once the
// earlier steps are filled in. Editor and preview side by side on desktop,
// one at a time on mobile.
export function BodyStep({
  values,
  onChange,
  locale,
  onLocaleChange,
  projectId,
  uploadedSlots,
}: BodyStepProps) {
  const [mobileView, setMobileView] = useState<'write' | 'preview'>('write');

  // The notes parse the whole body: deferred, typing goes first.
  const en = useDeferredValue(values.en.mdx_content);
  const es = useDeferredValue(values.es.mdx_content);

  return (
    <LanguageTabs
      value={locale}
      onChange={onLocaleChange}
      complete={{ en: en.trim() !== '', es: es.trim() !== '' }}
      aside={
        <>
          <Tabs
            value={mobileView}
            onValueChange={setMobileView}
            className="lg:hidden"
          >
            <TabsList>
              <TabsTrigger value="write" className="max-sm:px-2.5">
                Write
              </TabsTrigger>
              <TabsTrigger value="preview" className="max-sm:px-2.5">
                Preview
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <HeadingsNote en={en} es={es} className="hidden lg:block" />
        </>
      }
    >
      <div className="space-y-3">
        {/* key: each language has its own undo history and preview. */}
        <BodyEditor
          key={locale}
          value={values[locale].mdx_content}
          onChange={(mdx_content) => onChange(locale, { mdx_content })}
          projectId={projectId}
          locale={locale}
          mobileView={mobileView}
        />
        <SlotsNote
          source={locale === 'en' ? en : es}
          uploadedSlots={uploadedSlots}
        />
        <HeadingsNote en={en} es={es} className="lg:hidden" />
      </div>
    </LanguageTabs>
  );
}

// MDX editor + live preview. The editor follows the app's theme
// (next-themes), and the preview is debounced and compiled server-side
// through the exact same remark/rehype pipeline as the public site — see
// preview-actions.ts for what's included and what's approximated.
function BodyEditor({
  value,
  onChange,
  projectId,
  locale,
  mobileView,
}: {
  value: string;
  onChange: (value: string) => void;
  projectId?: string;
  locale: FormLocale;
  mobileView: 'write' | 'preview';
}) {
  const { resolvedTheme } = useTheme();
  const [preview, setPreview] = useState<{
    content?: ReactNode;
    removedTags?: string[];
    error?: string;
  }>({});
  const [isPreviewPending, startPreviewTransition] = useTransition();

  useEffect(() => {
    // Debounced: avoids compiling the MDX on every keystroke.
    const timeout = setTimeout(() => {
      startPreviewTransition(async () => {
        setPreview(await renderMdxPreview(value, projectId, locale));
      });
    }, PREVIEW_DELAY_MS);

    return () => clearTimeout(timeout);
  }, [value, projectId, locale]);

  // Both panes stay mounted and mobile only hides one. React preloads the
  // images of the preview as soon as it arrives from the server: if it
  // weren't on the page, the browser would warn that they were never used.
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div
        className={cn(
          PANE_HEIGHT,
          'min-w-0 overflow-hidden rounded-xl border',
          mobileView !== 'write' && 'max-lg:hidden',
        )}
      >
        <CodeMirror
          value={value}
          height="100%"
          className="h-full"
          theme={resolvedTheme === 'dark' ? githubDark : githubLight}
          extensions={EDITOR_EXTENSIONS}
          onChange={onChange}
        />
      </div>

      <section
        aria-label="Preview"
        className={cn(
          PANE_HEIGHT,
          'min-w-0 space-y-3 overflow-y-auto rounded-xl border p-5',
          mobileView !== 'preview' && 'max-lg:hidden',
        )}
      >
        <p className="text-xs font-medium text-muted-foreground">
          {isPreviewPending ? 'Updating preview…' : 'Preview'}
        </p>
        <RemovedTagsNote tags={preview.removedTags ?? []} />
        {preview.error ? (
          <p className="text-sm text-destructive">
            Preview error: {preview.error}
          </p>
        ) : preview.content ? (
          <div className="prose prose-sm max-w-none dark:prose-invert">
            {preview.content}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Nothing to preview yet.
          </p>
        )}
      </section>
    </div>
  );
}
