import type { ReactNode } from 'react';

type FormFooterProps = {
  error: string | null;
  // Short text between the buttons: unsaved changes, saved.
  status: string | null;
  // Buttons on the left (leave, go back) and on the right (go on, save).
  start: ReactNode;
  end: ReactNode;
};

// Fixed to the bottom of the screen, so saving never depends on scrolling
// to the end of a long body. Errors go here too: next to the button that
// caused them, and always in view.
export function FormFooter({ error, status, start, end }: FormFooterProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background px-4 md:px-6">
      <div className="mx-auto max-w-6xl py-3">
        {error && (
          <p role="alert" className="pb-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-2">{start}</div>
          <p
            role="status"
            className="ml-auto text-right text-xs text-muted-foreground"
          >
            {status}
          </p>
          {end}
        </div>
      </div>
    </div>
  );
}
