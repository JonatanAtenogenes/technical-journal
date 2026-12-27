'use client';

import {
  useState,
  useEffect,
  useRef,
  useTransition,
  type ReactNode,
} from 'react';
import { useTheme } from 'next-themes';
import CodeMirror, { EditorView } from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { githubLight, githubDark } from '@uiw/codemirror-theme-github';
import { renderMdxPreview } from '@/app/admin/(protected)/projects/preview-actions';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { LocaleContent } from './form-values';

type BodyStepProps = {
  en: LocaleContent;
  setEn: (value: LocaleContent) => void;
  es: LocaleContent;
  setEs: (value: LocaleContent) => void;
  // Undefined until the project is saved once.
  projectId?: string;
};

// Step 3: the MDX body, on its own so CodeMirror only mounts once the
// earlier steps are filled in.
export function BodyStep({ en, setEn, es, setEs, projectId }: BodyStepProps) {
  return (
    <Tabs defaultValue="en">
      <TabsList>
        <TabsTrigger value="en">English</TabsTrigger>
        <TabsTrigger value="es">Español</TabsTrigger>
      </TabsList>
      <TabsContent value="en">
        <LocaleBodyField
          value={en}
          onChange={setEn}
          projectId={projectId}
          locale="en"
        />
      </TabsContent>
      <TabsContent value="es">
        <LocaleBodyField
          value={es}
          onChange={setEs}
          projectId={projectId}
          locale="es"
        />
      </TabsContent>
    </Tabs>
  );
}

// MDX editor + live preview. The editor follows the app's theme
// (next-themes), and the preview is debounced and compiled server-side
// through the exact same remark/rehype pipeline as the public site — see
// preview-actions.ts for what's included and what's approximated.
function LocaleBodyField({
  value,
  onChange,
  projectId,
  locale,
}: {
  value: LocaleContent;
  onChange: (v: LocaleContent) => void;
  // Undefined while creating a new project — <ProjectImage> tags will
  // render as "missing" placeholders until the project is saved once.
  projectId?: string;
  locale: 'en' | 'es';
}) {
  const { resolvedTheme } = useTheme();
  const editorTheme = resolvedTheme === 'dark' ? githubDark : githubLight;

  const [previewContent, setPreviewContent] = useState<ReactNode>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isPreviewPending, startPreviewTransition] = useTransition();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(() => {
      startPreviewTransition(async () => {
        const result = await renderMdxPreview(
          value.mdx_content,
          projectId,
          locale,
        );
        if ('error' in result && result.error) {
          setPreviewError(result.error);
          setPreviewContent(null);
        } else {
          setPreviewError(null);
          setPreviewContent(result.content ?? null);
        }
      });
    }, 600); // debounce: avoid compiling MDX on every keystroke

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value.mdx_content, projectId, locale]);

  const editor = (
    <div className="h-[60dvh] min-h-80 max-h-150 w-full min-w-0 rounded-md border overflow-hidden">
      <CodeMirror
        value={value.mdx_content}
        height="600px"
        theme={editorTheme}
        // Wrap long lines instead of letting them extend the editor's
        // intrinsic width — without this, a single long line of MDX can
        // push the whole page into horizontal scroll (see min-w-0 note
        // in the admin layout for the other half of this fix).
        extensions={[markdown(), EditorView.lineWrapping]}
        onChange={(v) => onChange({ ...value, mdx_content: v })}
      />
    </div>
  );

  const preview = (
    <PreviewPane
      content={previewContent}
      error={previewError}
      className="h-125 overflow-y-auto rounded-md border p-4"
    />
  );

  return (
    <div className="space-y-2 pt-4">
      <div className="flex items-center justify-between">
        <Label>MDX content</Label>
        {isPreviewPending && (
          <span className="text-xs text-muted-foreground">
            Updating preview…
          </span>
        )}
      </div>

      {/* GitHub-style: Write/Preview tabs at every screen size, so each
          view gets the full available width instead of splitting it. */}

      <Tabs defaultValue="editor">
        <TabsList>
          <TabsTrigger value="editor">Editor</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>
        <TabsContent value="editor" className="pt-3">
          {editor}
        </TabsContent>
        <TabsContent value="preview" className="pt-3">
          {preview}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PreviewPane({
  content,
  error,
  className,
}: {
  content: ReactNode;
  error: string | null;
  className?: string;
}) {
  if (error) {
    return (
      <div className={cn('text-sm text-destructive', className)}>
        Preview error: {error}
      </div>
    );
  }

  if (!content) {
    return (
      <div className={cn('text-sm text-muted-foreground', className)}>
        Nothing to preview yet.
      </div>
    );
  }

  return (
    <div
      className={cn('prose prose-sm dark:prose-invert max-w-none', className)}
    >
      {content}
    </div>
  );
}
