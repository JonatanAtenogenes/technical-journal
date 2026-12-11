import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type StatusPageProps = {
  icon: LucideIcon;
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
};

// Shared layout for not-found and error pages: a subtle icon, an optional
// small label (e.g. "404"), a title, a short explanation and actions.
// Centered on every screen size; actions stack full-width on mobile and
// sit in a row from sm up.
export default function StatusPage({
  icon: Icon,
  eyebrow,
  title,
  description,
  children,
}: StatusPageProps) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-24">
      <div className="flex max-w-md flex-col items-center text-center">
        {/* Decorative only: the title already says what happened */}
        <div className="mb-6 flex size-14 items-center justify-center rounded-full border bg-muted/40">
          <Icon className="size-6 text-muted-foreground" aria-hidden="true" />
        </div>

        {eyebrow && (
          <p className="mb-2 font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {eyebrow}
          </p>
        )}

        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          {title}
        </h1>
        <p className="mt-3 text-muted-foreground">{description}</p>

        {children && (
          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            {children}
          </div>
        )}
      </div>
    </main>
  );
}
